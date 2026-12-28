import * as T from "three";
import { bloomSize } from "../../lib/lighting";

// The ink shaders and the standard materials already meet in the display's
// premultiplied sRGB framebuffer. Preserve that input (including the loupe)
// and composite the highlights without re-rendering the actor or the UI.
const vertexShader = `
varying vec2 tile;
void main(){
 tile=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`;
const fragment = `
varying vec2 tile;
uniform sampler2D plate;
uniform vec2 texel;
uniform vec4 cue;
`;
const lights = `
vec3 pick(vec2 p) {
 vec4 c=texture2D(plate,p);
 float value=dot(c.rgb,vec3(.45,.44,.11));
 // A warm knee keeps the white hair sharply drawn, even at full exposure.
 float warm=smoothstep(.096,.346,c.r-c.b);
 float hot=smoothstep(.65,.97,value);
 return c.rgb*c.a*(hot*(.06+.79*warm)+.39*warm*smoothstep(.76,.994,c.r));
}
void main() {
 vec2 d=.243*texel;
 vec3 mask=pick(tile+d)+pick(tile-d)+pick(tile+vec2(-d.x,d.y))+pick(tile+vec2(d.x,-d.y));
 gl_FragColor=vec4(mask*.25,1.);
}`;
const soften = `
uniform vec2 axis;
void main(){
 vec2 d=axis*texel;
 // Linear filtering pairs adjacent taps on each side of the centre.
 vec3 c=texture2D(plate,tile).rgb*.1633;
 c+=.2756*(texture2D(plate,tile+d*1.41).rgb+texture2D(plate,tile-d*1.41).rgb);
 c+=.1141*(texture2D(plate,tile+d*3.364).rgb+texture2D(plate,tile-d*3.364).rgb);
 c+=.02865*(texture2D(plate,tile+d*5.31).rgb+texture2D(plate,tile-d*5.31).rgb);
 gl_FragColor=vec4(c,1.);
}`;
const print = `
uniform sampler2D halo;
uniform float titleCard;
void main(){
 vec4 raw=texture2D(plate,tile);
 vec3 c=clamp(raw.rgb/max(.001,raw.a),0.,1.);
 float l=dot(c,vec3(.23,.66,.11));
 float dark=1.-smoothstep(.085,.565,l);
 float light=smoothstep(.54,.928,l);
 float dusk=cue.x;
 vec2 v=(tile-.5)*2.;
 float vignette=smoothstep(.473,1.81,dot(v,v));
 // Cool ink in the blacks, warm light on metal and skin. Keep a little
 // density in the highlights so the sumi contours remain visible.
 c=mix(c,c*c*(3.-2.*c),.156);
 c+=(.67+.78*dusk)*dark*vec3(.008,.028,.074);
 c+=light*vec3(.029,.011,-.024);
 c=mix(vec3(l),c,1.032+.023*cue.w);
 c*=1.-(.10+.11*dusk)*vignette*(1.-.84*titleCard);
 c*=vec3(1.-.044*dusk,1.-.071*dusk,1.+.022*dusk);
 vec3 glow=texture2D(halo,tile).rgb*vec3(1.,.823,.532)*(.54+.11*cue.y-.17*titleCard);
 vec3 colour=c+glow*max(vec3(0.),1.-.81*c);
 float spill=glow.r*.43*(1.-raw.a);
 // The portrait floats above a real paper background in the lobby.
 gl_FragColor=vec4(clamp(colour,0.,1.)*raw.a+spill*vec3(1.,.726,.259),raw.a+spill);
}`;
export function projector(r: T.WebGLRenderer, cue: T.Vector4, portrait: boolean) {
  const small = () =>
    new T.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
  const a = small(),
    b = small();
  const camera = new T.Camera(),
    texel = new T.Vector2();
  let plate: T.FramebufferTexture | undefined;
  const pass = (code: string, read: T.Texture | null, axis?: T.Vector2) =>
    new T.ShaderMaterial({
      uniforms: {
        plate: { value: read },
        cue: { value: cue },
        texel: { value: texel },
        axis: { value: axis },
        halo: { value: a.texture },
        titleCard: { value: portrait ? 1 : 0 },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader,
      fragmentShader: fragment + code,
    });
  const pick = pass(lights, null);
  const horizontal = pass(soften, a.texture, new T.Vector2(1.34, 0));
  const vertical = pass(soften, b.texture, new T.Vector2(0, 1.34));
  const compose = pass(print, null);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), pick);
  quad.frustumCulled = false;
  const draw = (mat: T.ShaderMaterial, to: T.WebGLRenderTarget | null) => {
    quad.material = mat;
    r.setRenderTarget(to);
    r.render(quad, camera);
  };
  return {
    resize() {
      const w = r.domElement.width,
        h = r.domElement.height;
      if (plate && plate.image.width === w && plate.image.height === h) return;
      plate?.dispose();
      plate = new T.FramebufferTexture(w, h);
      plate.magFilter = plate.minFilter = T.LinearFilter;
      pick.uniforms.plate.value = compose.uniforms.plate.value = plate;
      const [width, height] = bloomSize(w, h);
      texel.set(1 / width, 1 / height);
      a.setSize(width, height);
      b.setSize(width, height);
    },
    expose() {
      if (!plate) return;
      r.copyFramebufferToTexture(plate);
      draw(pick, a);
      draw(horizontal, b);
      draw(vertical, a);
      draw(compose, null);
    },
    close() {
      plate?.dispose();
      a.dispose();
      b.dispose();
      quad.geometry.dispose();
      for (const m of [pick, horizontal, vertical, compose]) m.dispose();
    },
  };
}
