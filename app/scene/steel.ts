import * as T from "three";
import { paper } from "./brush";

// The lamp vector is bound by the stage. Along and across the sword we use
// physical coordinates, so the polish and temper line stay on the bevels.
const reflections = `
  uniform vec4 bounce;
  varying vec3 viewN;
  varying vec2 mark;
  ${paper}
  float band(float d, float halfWidth, float blur) {
    return 1. - smoothstep(halfWidth, halfWidth + blur, abs(d));
  }
`;

export function polishedSteel(kunai: boolean) {
  const sweep = new T.Vector2();
  const metal = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      bounce: { value: new T.Vector4() },
      sweep: { value: sweep },
      knife: { value: kunai },
    },
    vertexShader: `
      varying vec3 viewN, tone;
      varying vec2 mark;
      void main(){
        mark = uv;
        tone = pow(color, vec3(.4545));
        viewN = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      ${reflections}
      uniform vec2 sweep;
      uniform bool knife;
      varying vec3 tone;
      void main(){
        float t = mark.x, x = mark.y;
        vec3 n = normalize(viewN);
        vec3 r = reflect(vec3(0.,0.,-1.),n);
        float across = min(.38, fwidth(x) * .46);
        float along = min(.06, fwidth(t) * .51);
        // A cool reflected window split by its mullion, then a warm lantern.
        // Both move with the normal, including while he inspects the blade.
        float window = t + .12*x + .45*r.x - .31*r.y;
        float sky = band(window-.61,.063,.071) - .8*band(window-.635,.008,.012+along);
        float lamp = band(t-.43+.61*r.y-.39*r.x,.012,.17);
        vec3 c = tone*(.8+.15*abs(n.z)-.23*bounce.z);
        c += vec3(.35,.68,1.)*sky*(.23+.46*bounce.y);
        c += vec3(1.,.61,.2)*lamp*(.19+.45*bounce.x);
        if(!knife){
          // Mist at the edge, a wavy hamon and the short change of
          // grinding direction (yokote) before the point.
          float hamon = x + .355 - .114*sin(t*74.) - .035*cos(t*121.);
          c = mix(c,vec3(.84,.92,.975),.47*(1.-smoothstep(-.23,.04,hamon)));
          c += vec3(.26,.26,.23)*band(hamon,.024,.066+across);
          c *= 1. - .26*band(hamon-.14,.03,.046+across*.42);
          c = mix(c,vec3(.76,.88,.93),.48*smoothstep(.893,.917,t+.014*x));
          c += vec3(.32,.33,.32)*band(t-.904+.014*x,.004,.006+along);
          c += vec3(.25,.32,.38)*band(x-.557,.013,.046+across);
        }else{
          c += vec3(.42,.52,.56)*band(x,.022,.049+across);
        }
        float edge = knife ? abs(x) : -x;
        c = mix(c,vec3(.98,.99,.96),.87*band(edge-.865,.051,.035+across*.5));
        c += .045*grain();
        // A double streak follows the draw. Keep a dark separation between
        // the two bands even when the bevel spans only a few pixels.
        float d = t - sweep.x + (x+.52)*(knife ? .071 : .033);
        float flash = band(d,.029,.045+along) + .71*band(d+.112,.009,.012+along);
        c += sweep.y*(vec3(.28,.29,.26)*band(d,.05,.195) + vec3(1.,.95,.76)*flash);
        gl_FragColor = vec4(clamp(c,0.,1.),1.);
      }`,
  });
  // A short optical highlight just above the cutting edge. Retain the
  // depth test so a hand or the mouth of the saya can pass in front.
  const shine = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sweep: { value: sweep } },
    vertexShader: `
      varying vec2 st;
      void main(){
        st = uv*2.-1.;
        float scale = length(modelViewMatrix[0].xyz);
        vec4 p = modelViewMatrix[3];
        p.xy += position.xy*scale;
        p.z += .074*scale;
        gl_Position = projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform vec2 sweep;
      varying vec2 st;
      void main(){
        vec2 v = abs(mat2(.966,.259,-.259,.966)*st);
        float r = length(v);
        float rays = exp(-24.*min(v.x,v.y)) * (1.-smoothstep(.0,1.,r));
        float a = 1.55*rays + .56*exp(-5.*r);
        gl_FragColor = vec4(mix(vec3(1.,1.,.96),vec3(1.,.73,.27),smoothstep(.1,.64,r)),
                            sweep.y * min(1.,a));
      }`,
  });
  const size = kunai ? 0.387 : 0.666;
  const spark = new T.Mesh(new T.PlaneGeometry(size, size), shine);
  spark.userData.live = true;
  spark.visible = false;
  return { metal, spark, sweep };
}

// Deep blue urushi. The gold ripples are attached to the wood while the
// narrow red and blue reflections roll over it with the moving scabbard.
export function sayaLacquer() {
  return new T.ShaderMaterial({
    uniforms: { bounce: { value: new T.Vector4() } },
    vertexShader: `
      varying vec3 viewN;
      varying vec2 mark;
      void main(){
        viewN = normalMatrix * normal;
        mark = vec2(position.y, normal.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      ${reflections}
      void main(){
        vec3 n = normalize(viewN);
        float t = mark.x;
        float tilt = .72*n.x+.62*n.y+.09*sin(t*2.7);
        vec3 c = vec3(.045,.054,.103) + vec3(.17,.032,.006)*smoothstep(.08,.75,-tilt);
        c += vec3(.25,.4,.54)*band(tilt-.36,.024,.161)*(.82+bounce.y);
        c += vec3(1.,.55,.18)*band(tilt+.45,.027,.087)*(.56+bounce.x);
        float arcs = t*6.4+.68*mark.y*mark.y;
        float ribs = band(fract(arcs)-.5,.04,.114);
        float enamel = 1.-smoothstep(.28,.86,fwidth(arcs));
        c += vec3(.64,.38,.097)*enamel*ribs;
        c += .053*grain();
        gl_FragColor = vec4(clamp(c,0.,1.),1.);
      }`,
  });
}
