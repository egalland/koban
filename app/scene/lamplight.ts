import * as T from "three";
import { lightCue, easeLight } from "../../lib/lighting";
import { clamp, geometry } from "./form";
import { series } from "./brush";

// cue = dusk, lantern exposure, suspense, public verdict.
// The air and the paper share the same moving light positions.
export function footlights(portrait: boolean) {
  const bounce = new T.Vector4(0, 0, 0, 0),
    cue = new T.Vector4(),
    wind = new T.Vector4(),
    lamps = new T.Vector4();
  let state = "",
    goal = lightCue("welcome");
  const tick = (
    phase: string,
    mood: number,
    t: number,
    d: number,
    quiet: boolean,
    width: number,
    center: number,
    pan: number,
  ) => {
    const label = phase + ":" + mood;
    const still = quiet || !state;
    if (label !== state) {
      goal = lightCue(phase, mood);
      state = label;
    }
    cue.set(
      easeLight(cue.x, goal.night, d, still),
      easeLight(cue.y, goal.lamps, d, still),
      easeLight(cue.z, goal.suspense, d, still),
      easeLight(cue.w, goal.victory, d, still),
    );
    wind.set(quiet ? 0 : t, width, center, quiet ? 0 : pan);
    const proximity = portrait ? 1 : clamp(4.5 / (0.45 + Math.abs(lamps.x - center)), 0.25, 1);
    const angle = portrait ? 0.38 : clamp(1.11 / (0.1 + Math.abs(lamps.x - center)), 0.097, 0.53);
    bounce.set(
      (0.289 + 0.024 * Math.sin(wind.x * 3.13)) * cue.y * proximity,
      0.108 + cue.x * 0.182,
      cue.x * 0.126,
      angle,
    );
  };
  // Soft impressions on the distant screen follow the actual head
  // and turntable through the tracking shot, independent of the pointer.
  const face = new T.Vector3(),
    stand = new T.Vector3();
  const cast = (head: T.Group, table: T.Group) => {
    head.updateWorldMatrix(true, false);
    table.updateWorldMatrix(true, false);
    const a = head.matrixWorld,
      b = table.matrixWorld;
    face.set(a.elements[12], a.elements[13], a.getMaxScaleOnAxis());
    stand.set(b.elements[12], b.elements[13], b.getMaxScaleOnAxis());
  };
  const shared = {
    face: { value: face },
    stand: { value: stand },
    cue: { value: cue },
    wind: { value: wind },
    lamps: { value: lamps },
    portrait: { value: portrait ? 1 : 0 },
  };
  return { cue, wind, lamps, tick, bounce, shared, cast };
}
export type Footlights = ReturnType<typeof footlights>;

const pulse = `
uniform vec4 wind,cue,lamps;
float candle(float side){
 float t=wind.x;
 return cue.y*(.992+.021*sin(t*4.4+side)+.042*sin(2.063*t+side*2.7)+.012*sin(t*9.39+side*1.1));
}
`;
export function silk(glow: Footlights, side: number) {
  return new T.ShaderMaterial({
    uniforms: { ...glow.shared, side: { value: side } },
    vertexShader: `
     varying vec3 local;
     void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
    fragmentShader:
      pulse +
      `
     varying vec3 local;
     uniform float side;
     void main(){
       float y=local.y+1.041;
       float arc=atan(local.x,local.z);
       float hot=exp(-4.65*y*y-.81*arc*arc);
       float thread=.92+.08*sin(191.*y+13.*sin(4.*arc));
       float ribs=.93+.07*cos(y*43.18);
       float lit=candle(side);
       vec3 wax=mix(vec3(.417,.006,.003),vec3(1.19,.084,.007),smoothstep(.085,.565,hot));
       wax+=vec3(.72,.639,.109)*hot*hot;
       vec3 c=wax*thread*ribs*lit;
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`,
  });
}
// Integrate the shafts along the orthographic view rays between the eaves
// and the folded screen. The gaps between rafters occlude strips of light.
// Each sample drifts through a different layer of suspended haze.
export function byobu(pigment: T.Texture, glow: Footlights) {
  return new T.ShaderMaterial({
    uniforms: { ...glow.shared, pigment: { value: pigment } },
    vertexColors: true,
    vertexShader: `
     varying vec2 mark;
     varying float fold;
     varying vec3 point;
     void main(){
       mark=uv;fold=color.r;
       vec4 v=modelMatrix*vec4(position,1.);point=vec3(v.xy,position.z);
       gl_Position=projectionMatrix*viewMatrix*v;
     }`,
    fragmentShader:
      pulse +
      `
     uniform sampler2D pigment;
     uniform vec3 face, stand;
     varying vec2 mark;
     varying float fold;
     varying vec3 point;
     float gap(float x,float edge,float w){
       return 1.-smoothstep(w-edge,w+edge,abs(x));
     }
     float shaft(vec3 p){
       float height=2.48-p.y;
       float source=abs(p.x)-wind.y*.5+1.328+wind.w*.092;
       float base=source+.583*height-.13*p.z;
       float feather=.029+.045*height-.016*p.z;
       float mask=gap(base,feather,.18)+.43*gap(base-.48,feather,.076)+.45*gap(base+.52,feather,.135);
       float window=base+wind.y*.228;
       mask+=.61*gap(window,feather,.185)+.418*gap(window+.48,feather,.077)+.242*gap(window-.566,feather,.209);
       float h=sin(1.34*p.x+.432*wind.x+p.z*1.84)*cos(3.*p.y+.48*p.x-.491*wind.x);
       float haze=.81+.19*h+.10*sin(p.y*8.01+.72*wind.x-p.z*.47+sin(p.x*3.13));
       return haze*mask;
     }
     void main(){
       float dusk=cue.x;
       vec2 behind=(point.xy-face.xy-vec2(.31,-.34))/max(.48,face.z);
       vec2 torso=(behind+vec2(.13,2.184))*vec2(.348,.61);
       vec2 scalp=behind*vec2(.685,.63);
       vec2 rack=(point.xy-stand.xy-vec2(.18,.59))*vec2(.324,.424)/max(.26,stand.z);
       float figure=max(exp(-dot(torso,torso)),exp(-dot(scalp,scalp)));
       float fall=max(figure,.96*exp(-dot(rack,rack)));
       // Lose a little detail where the fine contours of his hair and
       // the blade must remain legible against the printed waves.
       vec3 ink=texture2D(pigment,mark,.235+1.65*fall).rgb;
       float height=.5+.225*point.y;
       float lum=dot(ink,vec3(.288,.612,.10));
       float sky=smoothstep(.15,.80,lum);
       float sun=smoothstep(.17,.61,ink.r-ink.g*1.41);
       vec3 indigo=vec3(.002,.021,.081)+ink*vec3(.308,.411,.735);
       vec3 bronze=ink*vec3(1.486,.836,.32);
       vec3 deep=mix(indigo,bronze,.54*sky+.36*sun);
       vec3 paint=mix(ink*vec3(1.031,.936,.826),deep,.235+.728*dusk);
       float nightshade=(1.-.624*dusk)*(.535+.465*height);
       paint=mix(paint,paint*vec3(.39,.669,.93)+vec3(.001,.012,.081),.161*dusk+.75*cue.z);
       float distanceToEdge=wind.y*.5-abs(point.x);
       float eaves=smoothstep(.04,.77,distanceToEdge)*(1.-smoothstep(1.45,1.98,point.y));
       // Blue hours in the upper sky, pale gold in the sea mist.
       float twilight=smoothstep(.51,1.04,height)*(.156+.624*dusk)*(1.-sun);
       paint=mix(paint,paint*vec3(.236,.476,.811)+vec3(.005,.031,.087),twilight);
       paint*=fold*nightshade*mix(.32,1.,eaves);
       paint+=vec3(.167,.074,.026)*sky*(1.-dusk*.68)*exp(-9.*(height-.58)*(height-.58));
       paint+=vec3(.449,.023,.003)*sun;
       // Ember spill from the two paper lamps on the gilded paper.
       vec2 dl=point.xy-lamps.xy,dr=point.xy-lamps.zw;
       float light=(candle(-1.)*exp(-dot(dl,dl)*.384)+candle(1.)*exp(-dot(dr,dr)*.384));
       paint+=vec3(1.,.314,.066)*light*(.117+.59*lum);
       float volume=0.;
       for(int i=0;i<5;i++){
         float z=mix(point.z,-.21,(float(i)+.5)*.2);
         volume+=shaft(vec3(point.xy,z))*.2;
       }
       volume*=smoothstep(-.12,.98,height)*(.71+.41*cue.y);
       vec3 beam=mix(vec3(1.,.716,.356),vec3(.55,.75,1.),cue.z*.5)*volume*(.467+.133*max(cue.w,0.));
       paint+=beam*(1.-paint*.41);
       paint+=vec3(.78,.165,.016)*light*light*.27;
       paint=mix(paint,paint*vec3(.17,.254,.41)+vec3(.005,.015,.039),smoothstep(.016,.874,fall));
       float ledge=smoothstep(-1.6,-.93,point.y);
       paint*=.54+.46*ledge;
       gl_FragColor=vec4(paint,1.);
       #include <colorspace_fragment>
     }`,
  });
}

// Folded lobes with a raised central vein, all leaves drawn together.
function maple() {
  const pts: number[] = [],
    tri: number[] = [],
    tints: number[] = [];
  const vertex = (x: number, y: number, z: number, shade: number) => {
    pts.push(x, y - 0.054, z);
    tints.push(shade, shade, shade);
    return pts.length / 3 - 1;
  };
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.661,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const length = [0.254, 0.223, 0.181, 0.122][Math.abs(i)];
    const place = (x: number, y: number, z: number, shade: number) =>
      vertex((x * c + y * s) * length, (y * c - x * s) * length, z, shade);
    const root = place(0, 0, 0, 0.411);
    const mid = place(0.014, 0.48, 0.048, 1.19);
    const tip = place(0, 1, 0.056 + 0.024 * Math.cos(i), 1.31);
    for (const edge of [-1, 1]) {
      const a = place(edge * 0.122, 0.289, 0.01, 0.58);
      const b = place(edge * 0.178, 0.612, 0.018, 0.86);
      const d = place(edge * 0.093, 0.573, 0.028, 0.75);
      const e = place(edge * 0.117, 0.739, 0.038, 0.99);
      tri.push(root, mid, a, a, mid, b, b, mid, d, d, mid, e, e, mid, tip);
    }
  }
  const l = vertex(-0.006, 0, 0, 0.65),
    r = vertex(0.008, 0, 0, 0.89);
  const f = vertex(0.012, -0.066, 0.023, 0.55),
    g = vertex(0.029, -0.124, 0.043, 0.57);
  tri.push(l, r, f, r, f, g);
  return geometry(pts, tri, tints);
}
export function autumn(root: T.Object3D, glow: Footlights, portrait: boolean) {
  const count = portrait ? 9 : 15;
  const leaves = new T.InstancedMesh(
    maple(),
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    count,
  );
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const m = new T.Object3D();
  for (let i = 0; i < count; i++) {
    leaves.setColorAt(i, new T.Color([0xcf330e, 0xe27912, 0xffbb39, 0xad260f][i % 4]));
  }
  const motes = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: portrait ? T.NormalBlending : T.AdditiveBlending,
      uniforms: glow.shared,
      vertexShader: `
    varying vec2 tile;
    varying float energy;
    uniform vec4 cue,wind;
    uniform float portrait;
    void main(){
       vec4 seed=instanceMatrix[3];
       float t=wind.x;
       float u=fract(seed.y+t*(.012+seed.z*.031));
       float y=4.51*u-2.29;
       float x=(seed.x-.5)*wind.y+.19*sin(seed.z*6.28+.924*t+2.*u)-wind.w*.112;
       float hot=.5+.5*sin(6.28*seed.x+1.71*t+seed.z*3.13);
       float size=(.023+.085*pow(seed.z,2.))*(.8+.41*hot);
       vec3 v=vec3(x,y,-1.05+seed.z*.65)+position*size;
       tile=uv-.5;
       float gate=mix(1.,smoothstep(wind.z-2.53,wind.z-1.11,x),portrait);
       energy=gate*(.235+.78*hot*hot)*(.61+cue.y*.38)*smoothstep(0.,.11,min(u,1.-u));
       gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
      fragmentShader: `
    varying vec2 tile;
    varying float energy;
    void main(){
       float d=dot(tile,tile);
       float value=exp(-41.*d)+.27*exp(-16.*d);
       gl_FragColor=vec4(1.,.736,.256,value*energy);
    }`,
    }),
    portrait ? 76 : 155,
  );
  const random = series(9004);
  for (let i = 0; i < motes.count; i++) {
    motes.setMatrixAt(i, new T.Matrix4().makeTranslation(random(), random(), random()));
  }
  leaves.frustumCulled = motes.frustumCulled = false;
  root.add(leaves, motes);
  return (quiet: boolean, wide: boolean) => {
    motes.visible = leaves.visible = !quiet;
    if (quiet) return;
    const { x: t, y: width, z: actor, w: px } = glow.wind;
    for (let i = 0; i < count; i++) {
      const u = (t * (0.049 + (i % 4) * 0.009) + i * 0.384) % 1;
      const x = portrait
        ? actor + (((i * 0.359) % 1) - 0.5) * 7 + 0.47 * Math.sin(t * 0.611 + i) + u * 0.8
        : (((i * 0.394) % 1) - 0.5) * width + 0.635 * Math.sin(t * 0.774 + i) + u * 1.15 - px * 0.23;
      m.position.set(x, 2.57 - u * 5.22 + 0.157 * Math.cos(i + t * 2.07), i % 3 ? -0.976 : -0.53);
      m.rotation.set(
        0.925 * Math.sin(i + t * 1.11),
        t * 1.112 + i * 0.619,
        t * 0.773 + i * 2.282 + 0.61 * Math.sin(t * 1.9 + i),
      );
      const gate = portrait && wide ? clamp((x - 0.12) * 2.6) : 1;
      m.scale.setScalar((i % 3 ? 0.467 : 0.762) * gate);
      m.updateMatrix();
      leaves.setMatrixAt(i, m.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
  };
}
