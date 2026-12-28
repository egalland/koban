import * as T from "three";
import { grainMap, reflection, sweep } from "../../lib/lighting";
import type { Box, Frame } from "../../lib/placement";
let grainBytes: Uint8Array<ArrayBuffer> | undefined;
export const brushed = () => {
  const wood = new T.DataTexture((grainBytes ??= grainMap()), 256, 256, T.RGBAFormat);
  wood.wrapS = wood.wrapT = T.RepeatWrapping;
  wood.magFilter = T.LinearFilter;
  wood.minFilter = T.LinearMipMapLinearFilter;
  wood.generateMipmaps = true;
  wood.needsUpdate = true;
  return wood;
};

const vert = `
varying vec2 tile;
varying vec3 along,across,normalV,world;
varying float shade;
void main(){
 mat4 local=modelMatrix;
 shade=1.;
 #ifdef USE_INSTANCING
   local*=instanceMatrix;
 #endif
 #ifdef USE_INSTANCING_COLOR
   shade=instanceColor.r;
 #endif
 vec4 p=local*vec4(position,1.);
 tile=uv;
 world=p.xyz;
 along=normalize(local[0].xyz);
 across=normalize(local[1].xyz);
 normalV=normalize(local[2].xyz);
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
// GGX microfacets and Schlick Fresnel, in linear RGB. The reflected
// paper screens are analytic area lights in the space of the board.
const frag = `
uniform sampler2D inkMap, patina;
uniform vec2 pixel;
uniform vec4 stage;
uniform vec4 action;
varying vec2 tile;
varying vec3 along,across,normalV,world;
varying float shade;
const float PI=3.14159265;
vec3 F(vec3 f,float cosine){
 return f+(1.-f)*pow(1.-clamp(cosine,0.,1.),5.);
}
vec3 direct(vec3 n,vec3 v,vec3 light,vec3 colour,vec3 base,float metal,float rough,vec3 f0){
 vec3 l=normalize(light);
 vec3 h=normalize(l+v);
 float nl=max(dot(n,l),0.);
 float nv=max(dot(n,v),.001);
 float nh=max(dot(n,h),.001);
 float a=rough*rough;
 float a2=a*a;
 float d=nh*nh*(a2-1.)+1.;
 float D=a2/(PI*d*d+.0001);
 float k=(rough+1.)*(rough+1.)*.125;
 float vis=.25/(mix(nv,1.,k)*mix(nl,1.,k));
 vec3 spec=F(f0,dot(v,h));
 return colour*nl*((1.-spec)*(1.-metal)*base/PI+spec*D*vis);
}
float raised(vec2 uv) {
 vec3 c=texture2D(inkMap,uv).rgb;
 return dot(c,vec3(.62,.35,.03));
}
float ribbon(float x,float softness){
 return exp(-x*x/softness);
}
void main(){
 vec3 photo=texture2D(inkMap,tile).rgb;
 vec2 delta=max(pixel,.64*fwidth(tile));
 float dx=raised(tile-vec2(delta.x,0.))-raised(tile+vec2(delta.x,0.));
 float dy=raised(tile-vec2(0.,delta.y))-raised(tile+vec2(0.,delta.y));
 vec2 grad=vec2(dx,dy);
 vec2 p=vec2(world.x,-world.y)/stage.xy;
 vec4 grain;
 vec3 base;
 float metal,rough,swell;
 vec2 local;
 float x=p.x+(p.y-.45)*.19;
 float wide=stage.z;
 #ifdef BULLION
   grain=texture2D(patina,tile*1.28);
   float lift=smoothstep(.22,.91,photo.g);
   base=mix(vec3(.64,.214,.031),vec3(1.,.648,.168),lift)*(.72+photo.r*.32);
   base=mix(base,photo*vec3(1.,.96,.795),.735);
   metal=.83;
   rough=.305+.127*grain.a-.064*lift;
   local=(tile-.5)*vec2(2.42,2.117);
   swell=.74;
   grad=grad*.718+local*.131;
 #else
   grain=texture2D(patina,tile*vec2(6.85,4.46));
   local=fract(tile*2.);
   #ifdef TRAY
     local=tile;
     grain=texture2D(patina,tile*vec2(6.32,1.37));
     metal=.059;
     rough=.25+grain.a*.119;
     swell=.13;
     base=vec3(.037,.005,.009)*(.74+.54*grain.b);
     grad=vec2(0.);
   #else
     float gild=smoothstep(.043,.29,photo.r-.31*photo.b);
     metal=.071+gild*.714;
     rough=.24+grain.a*.178+.035*gild;
     swell=.28+.64*gild;
     grad=grad*.535;
     vec3 lacquer=mix(vec3(.0006,.001,.006),vec3(.005,.011,.036),.22+.35*grain.b);
     base=mix(lacquer+photo*.21,mix(photo,vec3(.93,.476,.077),.155),gild);
     base*=.88+.20*grain.b;
   #endif
   grad+=(local-.5)*.032;
 #endif
 grad+=(grain.rg-.5)*vec2(.124,.167)*(.54+metal*.57);
 vec3 n=normalize(normalV+along*grad.x+across*grad.y);
 #ifdef DOUBLE_SIDED
   if(!gl_FrontFacing)n=-n;
 #endif
 vec3 v=normalize(vec3((.46-p.x)*.18,-.22,1.));
 vec3 f0=mix(vec3(.022),base,metal);
 vec3 R=reflect(-v,n);
 float drift=stage.w;
 vec3 key=vec3(-.48+(wide-p.x)*.44,.76,1.);
 vec3 col=direct(n,v,key,vec3(3.21,2.76,2.34),base,metal,rough,f0);
 col+=direct(n,v,vec3(.81,-.32,.82),vec3(1.38,1.52,1.86),base,metal,rough,f0);
 // Amber shōji and a long cool rim, reflected in the black varnish.
 float a=x+.33*R.x+.073*R.y-.142*(wide-.48);
 float w=.004+.064*rough*rough;
 float bars=.79+.21*smoothstep(-.9,-.35,sin(a*144.));
 float light=bars*(.6*ribbon(a-.172,w*1.6)+.82*ribbon(a-.886,w)+.23*ribbon(a-.51,w*.19));
 float silk=ribbon(p.y-.38+.47*R.y-.105*x,.033);
 vec3 env=vec3(.036,.054,.096)+vec3(1.,.65,.28)*light+vec3(.23,.341,.68)*silk;
 vec3 edge=F(f0,max(dot(n,v),0.));
 col+=env*edge*(1.-rough*.43);
 col+=base*(.105+metal*(.535+.042*grain.b));
 // Reflected strip of light follows the hand. Door tint is independent
 // of the answer until a verdict is present in the public view.
 float pearl=ribbon(drift-x-.098*R.x-.048*R.y,.00113);
 float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
 #ifdef BULLION
   float glint=ribbon(dot(local,vec2(.72,.42))+.42+grad.x*1.4-(wide-.5)*.57,.022);
   col+=vec3(1.,.819,.31)*(.215*glint+.48*pearl+.24*fres);
   col*=shade*vec3(.935,.921,.76);
 #else
   float edgeFade=smoothstep(0.,.068,min(min(local.x,1.-local.x),min(local.y,1.-local.y)));
   col*=(.502+.498*edgeFade)*mix(.485,.806,metal);
   // Slim reflection of the lattice, broken by the grain. Use the same
   // pattern on all doors. A stack slightly shades its own gold engraving.
   float mirror=local.x+.18*(local.y-.5)+.252*R.x+.18*R.y-.24*(wide-.53);
   #ifdef TRAY
     mirror=fract((mirror-.14*(local.y-.5))*1.835);
   #endif
   float panes=.42+.58*smoothstep(-.75,-.53,sin(102.*mirror));
   float slats=panes*(ribbon(mirror-.104,.0023)+.51*ribbon(mirror-.864,.0043));
   #ifdef TRAY
     col+=vec3(.028,.017,.022)*slats*edgeFade;
   #else
     col+=vec3(.033,.048,.077)*slats*(.94-metal)*edgeFade;
   #endif
   col*=1.-action.w*metal*.431;
   col+=vec3(.89,.581,.181)*(.125*pearl*swell+.056*fres);
   col*=1.-.72*action.x;
   col+=vec3(.098,.041,.013)*action.y*(.19+swell);
   col+=vec3(.298,.873,.434)*action.z*(.08+.36*swell);
 #endif
 gl_FragColor=vec4(clamp(col/(1.+max(col-.65,0.)*.83),0.,1.),1.);
 #include <colorspace_fragment>
}`;
export function varnish() {
  const grain = brushed(),
    stage = new T.Vector4(1, 1, 0.42, -0.22);
  const make = (image: T.Texture, kind: "door" | "tray" | "coin") => {
    const pixel = kind === "door" ? new T.Vector2(1 / 1774, 1 / 887) : new T.Vector2(1 / 256, 1 / 384);
    const mat = new T.ShaderMaterial({
      uniforms: {
        inkMap: { value: image },
        patina: { value: grain },
        pixel: { value: pixel },
        stage: { value: stage },
        action: { value: new T.Vector4() },
      },
      defines: kind === "coin" ? { BULLION: 1 } : kind === "tray" ? { TRAY: 1 } : {},
      vertexShader: vert,
      fragmentShader: frag,
      side: kind === "coin" ? T.DoubleSide : T.FrontSide,
    });
    return mat;
  };
  return {
    make,
    grain,
    resize: (w: number, h: number) => {
      stage.x = w;
      stage.y = h;
    },
    light: (cursor: number, t: number) => {
      stage.z = cursor;
      stage.w = sweep(t);
    },
    close: () => grain.dispose(),
  };
}
export type Varnish = ReturnType<typeof varnish>;

// The secondary draw uses the same face and tilt as each lifted coin.
// Fade the image towards the far edge and soften it with the local grain.
export function mirroredCoins(s: T.Scene, texture: T.Texture, geometry: T.BufferGeometry, grain: T.Texture) {
  const clips = new T.InstancedBufferAttribute(new Float32Array(50 * 4), 4);
  clips.setUsage(T.DynamicDrawUsage);
  const mesh = geometry.clone();
  mesh.setAttribute("inset", clips);
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { copper: { value: texture }, surface: { value: grain } },
    vertexShader: `
    attribute vec4 inset;
    varying vec4 limits;
    varying vec2 mark,screen;
    varying float energy;
    void main(){
      vec4 v=instanceMatrix*vec4(position,1.);
      screen=vec2(v.x,-v.y);mark=uv;limits=inset;energy=instanceColor.r;
      gl_Position=projectionMatrix*viewMatrix*v;
    }`,
    fragmentShader: `
    uniform sampler2D copper,surface;
    varying vec4 limits;
    varying vec2 mark,screen;
    varying float energy;
    void main(){
     vec2 dist=min(screen-limits.xy,limits.zw-screen);
     if(min(dist.x,dist.y)<0.)discard;
     vec4 wood=texture2D(surface,screen/vec2(167.,55.));
     vec2 p=mark+(wood.rg-.5)*.042;
     vec3 glint=texture2D(copper,p,1.3).rgb;
     float f=1.-smoothstep(.76,1.,length((mark-.5)*vec2(2.396,2.127)));
     gl_FragColor=vec4(glint*vec3(1.,.76,.46),energy*f*(.54+.71*wood.b)*(.48+.92*mark.y));
     #include <colorspace_fragment>
    }`,
  });
  const planes = new T.InstancedMesh(mesh, mat, 50);
  planes.frustumCulled = false;
  planes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  planes.setColorAt(0, new T.Color(1, 1, 1));
  planes.renderOrder = 1;
  s.add(planes);
  const dummy = new T.Object3D(),
    color = new T.Color();
  return (frame: Frame, doors: Box[], tray?: Box) => {
    let count = 0;
    for (const k of frame.coins) {
      const mirror = reflection(k, doors, frame.doors, tray);
      if (!mirror) continue;
      dummy.position.set(mirror.x, -mirror.y, 9.21);
      dummy.rotation.set(-k.tilt, -k.face, -k.angle);
      dummy.scale.set(k.w, k.w * (0.893 + 0.1 * k.float), 0.1);
      dummy.updateMatrix();
      planes.setMatrixAt(count, dummy.matrix);
      planes.setColorAt(count, color.setScalar(mirror.opacity));
      clips.setXYZW(count, mirror.left, mirror.top, mirror.right, mirror.bottom);
      count++;
    }
    planes.count = count;
    planes.visible = count > 0;
    if (count) {
      planes.instanceMatrix.needsUpdate = clips.needsUpdate = true;
      planes.instanceColor!.needsUpdate = true;
    }
  };
}
