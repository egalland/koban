import * as T from "three";
import { geometry, clamp } from "./form";
import { front } from "./complexion";
import { paper } from "./brush";

// The iris remains spherical under a sliding upper lid. The outline retains
// its real thickness at the end of a blink, even on a very small screen.
export function eye(p: T.Object3D, side: number) {
  const N = 32;
  const pts: number[] = [],
    tri: number[] = [],
    uv: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 2 - 1;
    const x = (0.362 + t * 0.202) * side,
      y = 0.051 + 0.033 * t + 0.008 * side;
    const z = front(x, y) + 0.015 + 0.072 * (1 - t * t);
    for (let j = 0; j <= 8; j++) {
      pts.push(x, y, z);
      uv.push(t, (j - 4) * 0.25);
      const k = i * 9 + j;
      if (i && j) tri.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  }
  const uniforms = {
    aperture: { value: 0.95 },
    side: { value: side },
    gaze: { value: new T.Vector2(0.03, 0) },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
    uniform float aperture,side;
    varying vec2 rel;
    varying vec2 lid;
    void main(){
       float u=uv.x, v=uv.y;
       float h=pow(max(0.,1.-u*u),.69);
       float line=.013*h-.003;
       float upper=.013+.005*(1.+u);
       float lower=.008;
       float base=mix(.004,line,1.-aperture);
       float width=aperture*h*(.051-.014*u);
       float y=base+(v>.0?1.12:.85)*width*v;
       float rim=pow(abs(v),4.);
       y+=rim*sign(v)*(v>.0?upper:lower)*sqrt(h);
       vec3 pos=position;
       pos.y+=y;
       pos.z+=.018*h*(1.-v*v)+.012*rim*h;
       rel=vec2(pos.x-.362*side,pos.y-.064-.008*side);
       lid=vec2(u,v);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:
      paper +
      `
    varying vec2 rel,lid;
    uniform vec2 gaze;
    uniform float aperture,side;
    void main(){
      vec2 xy=rel-gaze;
      float radius=length(xy),aa=min(.007,fwidth(radius)*.6);
      float u=lid.x,v=lid.y;
      vec3 ink=vec3(.09,.049,.043);
      vec3 base=mix(vec3(.58,.299,.156),vec3(.955,.823,.63),1.-pow(abs(u),2.6));
      base*=1.-.39*smoothstep(.15,.83,v);
      vec3 iris=mix(vec3(.435,.21,.057),vec3(.12,.06,.03),smoothstep(-.072,.026,xy.y));
      iris+=.05*sin(atan(xy.y,xy.x)*16.)*smoothstep(.032,.054,radius);
      iris=mix(iris,ink,smoothstep(.052,.062,radius));
      iris=mix(vec3(.066,.043,.039),iris,smoothstep(.037-aa,.037+aa,radius));
      iris=mix(iris,vec3(1.,.97,.835),1.-smoothstep(.007,.015,length(xy-vec2(-.023,.017))));
      iris=mix(iris,vec3(.97,.68,.39),1.-smoothstep(.002,.006,length(xy-vec2(.036,-.018))));
      base=mix(iris,base,smoothstep(.069-aa,.069+aa,radius));
      float a=clamp(1.13*aperture,0.,1.);
      float l=1.-smoothstep(.55,.95,abs(u));
      float hi=(.45+.303*a)*l+.28*(1.-l);
      float lo=(.58+.193*a)*l+.38*(1.-l);
      float edge=max(v-hi,-v-lo);
      float k=min(.19,.62*fwidth(v));
      base=mix(ink,base,smoothstep(-k,k,-edge)*smoothstep(.04,.32,a));
      gl_FragColor=vec4(base+grain()*.018,1.);
    }`,
  });
  const mesh = new T.Mesh(geometry(pts, tri, undefined, uv), shader);
  mesh.userData.live = true;
  p.add(mesh);
  return (openness: number, x: number, y: number) => {
    uniforms.gaze.value.set(x - side * 0.019, y);
    uniforms.aperture.value = openness;
  };
}

// Cross-sections of the smile from the lower lip to the moustache. The same
// articulation works for a crooked grin, a rounded vowel and closed lips.
export function mouth(p: T.Object3D) {
  const N = 36;
  const pts: number[] = [],
    tri: number[] = [],
    uv: number[] = [];
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= 10; j++) {
      pts.push(0, 0, 0);
      uv.push((i / N) * 2 - 1, j);
      const k = i * 11 + j;
      if (i && j) tri.push(k - 12, k - 1, k, k - 12, k, k - 11);
    }
  }
  const uniforms = { teeth: { value: 0 }, gleam: { value: 0.6 } };
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
    varying vec2 lip;
    void main(){lip=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
    fragmentShader:
      paper +
      `
   varying vec2 lip;
   uniform float teeth,gleam;
   void main(){
    float u=lip.x,v=lip.y;
    float mid=max(0.,1.-abs(u));
    vec3 dry=mix(vec3(.46,.196,.111),vec3(.91,.514,.264),mid);
    vec3 base=mix(vec3(.543,.291,.146),dry,smoothstep(.3,1.1,v));
    base+=vec3(.196,.18,.146)*smoothstep(1.03,1.7,v)*(1.-smoothstep(1.66,2.,v))*smoothstep(.51,.91,mid);
    base=mix(base,vec3(.306,.118,.074),smoothstep(1.9,2.77,v));
    vec3 gum=vec3(.103,.047,.049);
    float tongue=1.-smoothstep(4.05,4.84,v+.98*abs(u+.09));
    gum=mix(gum,vec3(.664,.237,.152),tongue*smoothstep(3.,3.83,v)*smoothstep(.17,.48,mid));
    float tooth=smoothstep(5.41,5.69,v-.76*abs(u))*(1.-smoothstep(6.76,7.36,v));
    gum=mix(gum,mix(vec3(.48,.262,.154),vec3(1.,.909,.731),mid*.83+.17),tooth*teeth*smoothstep(.12,.38,mid));
    base=mix(base,gum,smoothstep(2.84,3.11,v));
    base=mix(base,vec3(.18,.071,.049),smoothstep(7.71,8.35,v));
    base=mix(base,vec3(.478,.218,.14),smoothstep(8.82,10.,v));
    base=mix(vec3(.164,.066,.049),base,smoothstep(.02,.23,mid));
    gl_FragColor=vec4(base*gleam+grain()*.033,1.);
   }`,
  });
  const geo = geometry(pts, tri, undefined, uv);
  const attr = geo.getAttribute("position") as T.BufferAttribute;
  attr.setUsage(T.DynamicDrawUsage);
  const mesh = new T.Mesh(geo, mat);
  mesh.userData.live = true;
  mesh.frustumCulled = false;
  p.add(mesh);
  let last = [-1, -1, -1];
  function shape(height: number, width: number, mood: number) {
    if (Math.abs(height - last[0]) + Math.abs(width - last[1]) + Math.abs(mood - last[2]) < 0.001) return;
    last = [height, width, mood];
    const open = clamp((height - 0.235) / 0.99),
      wide = clamp((width - 0.68) * 2.2);
    uniforms.teeth.value = clamp(open * 4 + 0.81 * clamp((width - 1.1) * 15));
    uniforms.gleam.value = 0.92 + wide * 0.08;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1,
        e = Math.pow(Math.max(0.00002, 1 - t * t), 0.771);
      const x = t * (0.192 + width * 0.135 + wide * 0.04 + 0.013 * mood);
      const slope = 0.036 + 0.016 * wide + 0.019 * mood - 0.072 * clamp(-mood);
      const seam = -0.48 + slope * t * t + 0.021 * t - 0.006 * Math.sin(t * 5) - 0.008 * open;
      const gap = (0.001 + 0.17 * open + 0.005 * wide * clamp((height - 0.14) * 6)) * e;
      const top = seam + gap * 0.246;
      const floor = top - gap;
      const h = Math.sqrt(e);
      const rows = [
        floor - 0.064 * h,
        floor - 0.039 * h,
        floor - 0.022 * h,
        floor - 0.006 * h,
        floor + gap * 0.165,
        floor + gap * 0.45,
        floor + gap * 0.722,
        floor + gap * 0.923,
        top + 0.008 * h,
        top + 0.012 * h,
        top + 0.018 * h,
      ];
      const swell = [0.008, 0.014, 0.031, 0.028, 0.022, 0.021, 0.022, 0.022, 0.026, 0.018, 0.009];
      for (let j = 0; j <= 10; j++) {
        const y = rows[j];
        attr.setXYZ(11 * i + j, x, y, front(x, y) + 0.012 + swell[j] * h);
      }
    }
    attr.needsUpdate = true;
  }
  shape(0.315, 1.086, 0.72);
  return shape;
}
