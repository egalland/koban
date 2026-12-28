import * as T from "three";
import type { accessories } from "./accessories";
import type { PlayersHands } from "./pickup";
import type { Tool } from "../../lib/stagecraft";

// The shadow volumes are attached to grip frames, not to the carousel.
// A tall prop can be represented by its heel and the mass above it.
// x, y, z and radius, in the coordinates of the tool in his hand.
type Lobe = [number, number, number, number];
const shades: Record<Tool, Lobe[]> = {
  kabuto: [
    [0, 0.01, 0, 1.22],
    [0, 0.86, 0, 1.03],
  ],
  katana: [
    [0, -0.39, 0, 0.203],
    [0, 0.494, 0, 0.223],
    [0, 1.367, 0, 0.152],
  ],
  kunai: [
    [0, -0.287, 0, 0.182],
    [0, 0.214, 0, 0.18],
  ],
  tea: [
    [0, -0.104, 0, 0.301],
    [0, 0.109, 0, 0.382],
  ],
  oni: [
    [0, -0.679, 0, 0.423],
    [0, -0.036, 0, 0.659],
  ],
  drum: [
    [0, -0.236, 0, 0.15],
    [0, 0.649, 0, 0.476],
  ],
  clap: [
    [0.198, -0.095, 0, 0.268],
    [0.783, -0.107, 0, 0.248],
  ],
  fan: [
    [0, -0.112, 0, 0.156],
    [0, 0.669, 0, 0.202],
  ],
  lens: [
    [0, -0.228, 0, 0.159],
    [0, 0.744, 0, 0.36],
  ],
  scroll: [
    [0.08, 0.015, 0, 0.176],
    [0.623, 0.017, 0, 0.216],
    [1.22, 0.014, 0, 0.182],
  ],
};

// Wood, gold and lacquer share a single pass. The soft contact term
// falls away first. The cast shadow travels away from the key, growing
// broader and fainter as the distance to the blocker increases.
function finish(shadows: T.Vector4[], turn: T.Vector2, metal: boolean) {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      shadows: { value: shadows },
      yaw: { value: turn },
      metal: { value: metal ? 1 : 0 },
      bounce: { value: new T.Vector4(0.14, 0.14, 0.05, 0.35) },
    },
    vertexShader: `
    varying vec3 pos,n,tint;
    void main(){
      pos=position;n=normal;tint=color;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec3 pos,n,tint;
    uniform vec4 bounce;
    uniform vec2 yaw;
    uniform float metal;
    uniform vec4 shadows[${shadows.length}];
    vec2 rotateDeck(vec2 p){
      return mat2(yaw.x,-yaw.y,yaw.y,yaw.x)*p;
    }
    float shade(vec3 p){
      float occlusion=0.;
      for(int i=0;i<${shadows.length};i++){
        vec4 s=shadows[i];
        vec3 offset=s.xyz-p;
        float h=offset.y;
        float r=s.w;
        float lift=max(0.,h-r);
        vec2 d=offset.xz+vec2(.48,-.41)*h;
        float blur=.083+.39*lift;
        float core=max(.016,.86*r-blur*.43);
        float edge=1.09*r+blur;
        float projected=(1.-smoothstep(core*core,edge*edge,dot(d,d)))/(1.+lift*(.272+.227/r));
        float nearRadius=r*1.52+.079;
        float contact=(1.-smoothstep(.21*r*r,nearRadius*nearRadius,dot(offset.xz,offset.xz)))/(1.+8.*lift);
        float dark=max(.955*contact,.864*projected)*smoothstep(-r,.02,h);
        occlusion+=(1.-occlusion)*dark;
      }
      return 1.-occlusion*.956;
    }
    void main(){
      vec3 N=normalize(n);N.xz=rotateDeck(N.xz);
      vec3 P=pos;P.xz=rotateDeck(P.xz);
      vec3 key=normalize(vec3(-.48,1.,.41));
      vec3 eye=normalize(vec3(.12,.344,1.));
      vec3 reflection=reflect(-eye,N);
      float facing=max(0.,dot(N,key));
      float sheen=pow(max(0.,dot(reflection,key)),29.);
      float stripe=1.-smoothstep(.023,.16,abs(reflection.x+.23+.14*P.x));
      float amber=pow(max(0.,dot(reflection,normalize(vec3(-.7,.3,.49)))),5.);
      // Sanded cedar under translucent red urushi. Keep grain in the
      // coordinates of the wood while the room rotates in the varnish.
      float line=pos.z*29.+2.9*sin(pos.x*1.96+1.6*pos.z)+pos.y*47.;
      float grain=sin(line+sin(line*1.55))*.064+.051*cos(3.125*line);
      float brass=metal*(.831+.163*cos(line*.54));
      float rim=pow(1.-clamp(dot(N,eye),0.,1.),3.);
      vec3 color=tint*(.447+.936*facing+grain);
      color+=vec3(.195,.227,.28)*rim*(.155+.43*stripe);
      color+=mix(vec3(.117,.126,.159),vec3(.943,.692,.32),brass)*(.178*stripe+sheen);
      color+=vec3(1.,.397,.086)*(.51+1.7*brass)*bounce.x*(.091+amber);
      // The central helmet stand and the underside of the overhanging rail.
      float radius=length(pos.xz);
      // A low strip of warm window light crosses the top of the tray.
      // Keep that opening clear enough to read the moving hand shadow.
      float deck=smoothstep(.71,.95,N.y)*(1.-smoothstep(.15,.295,abs(pos.y)))*(1.-metal);
      float windowLight=1.-smoothstep(.035,.57,abs(P.x*.25+P.z*.16-.54));
      color+=deck*(.39+.61*windowLight)*vec3(.265,.051,.014)*(1.+2.6*grain);
      float pixel=length(fwidth(pos.xz));
      if(deck>.01 && pos.y<.03 && radius>1.57){
        float arcs=abs(fract(atan(pos.z,pos.x)*7.63944)-.5);
        float ray=(1.-smoothstep(.011,.028+min(.19,2.*pixel),arcs))*(1.-smoothstep(.062,.16,pixel));
        color+=vec3(.158,.077,.022)*ray*deck*smoothstep(1.63,2.2,radius);
      }
      float ambient=1.-.55*(1.-smoothstep(.96,1.64,radius))*(1.-smoothstep(.06,.61,P.y));
      ambient*=.78+.22*smoothstep(-.839,-.328,P.y);
      float light=P.y < -1.05?1.:shade(P);
      color*=ambient*mix(vec3(.93,.854,.886),vec3(.807,.8,.938),bounce.z*4.)*(.085+.915*light);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
  });
}

// Sample the final skeleton once, after IK. The resulting receivers include
// the rim, every individual shoe, the small saucer and the fixed coin shelf.
export function urushi(stage: ReturnType<typeof accessories>, hands: PlayersHands) {
  const {
    items,
    table: { base, wheel },
  } = stage;
  const casters: { node: T.Group; volumes: Lobe[] }[] = items.map(({ node, key }) => ({
    node,
    volumes: shades[key],
  }));
  for (const [node, r] of [
    [hands.wrist, 0.344],
    [hands.thumb, 0.163],
    [hands.finger, 0.162],
    [hands.grip, 0.23],
    [hands.palm, 0.337],
    [hands.thenar, 0.171],
    [hands.knuckle, 0.188],
    [hands.metal, 0.314],
  ] as const) {
    casters.push({ node, volumes: [[0, 0, 0, r]] });
  }
  const shadows = casters.flatMap(({ volumes }) => volumes.map(() => new T.Vector4()));
  const turn = new T.Vector2(1, 0);
  for (const root of [base, wheel]) {
    const yaw = root === wheel ? turn : new T.Vector2(1, 0);
    const gold = finish(shadows, yaw, true),
      wood = finish(shadows, yaw, false);
    for (const child of root.children) {
      if (!(child instanceof T.Mesh)) continue;
      child.material =
        child.material instanceof T.MeshPhongMaterial && child.material.shininess > 40 ? gold : wood;
    }
  }
  const inverse = new T.Matrix4(),
    local = new T.Matrix4(),
    pt = new T.Vector3();
  return () => {
    base.updateWorldMatrix(true, false);
    inverse.copy(base.matrixWorld).invert();
    turn.set(Math.cos(wheel.rotation.y), Math.sin(wheel.rotation.y));
    let i = 0;
    for (const { node, volumes } of casters) {
      node.updateWorldMatrix(true, false);
      local.multiplyMatrices(inverse, node.matrixWorld);
      const scale = local.getMaxScaleOnAxis();
      for (const [x, y, z, r] of volumes) {
        pt.set(x, y, z).applyMatrix4(local);
        shadows[i++].set(pt.x, pt.y, pt.z, r * scale);
      }
    }
  };
}
