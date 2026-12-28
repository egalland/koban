import * as T from "three";
import { group, clamp, turn } from "./form";
import { shop, cord, brass, black, gold, fire, lacquer, blue, ink, milk, type Cue } from "./regalia";
const { disk, ball, hoop, strand } = shop;

export function handle(root: T.Group) {
  disk(root, black, -0.072, -0.013, 0, 0.063, 0.071, 0.963);
  for (const [y, r, h, c] of [
    [-0.477, 0.084, 0.064, brass],
    [-0.449, 0.081, 0.017, gold],
    [-0.409, 0.073, 0.028, gold],
    [0.158, 0.074, 0.026, gold],
    [0.274, 0.077, 0.089, brass],
    [0.288, 0.081, 0.027, gold],
    [0.342, 0.083, 0.061, lacquer],
    [0.382, 0.091, 0.026, gold],
  ] as const)
    disk(root, c, -0.072, y, 0, r, r, h);
  for (let i = 0; i < 11; i++) {
    const y = -0.359 + 0.047 * i;
    disk(root, i % 2 ? fire : lacquer, -0.072, y, 0, 0.069, 0.069, 0.032).rotation.z = i % 2 ? 0.28 : -0.28;
    if (i % 2 === 0) ball(root, gold, -0.074, y - 0.016, 0.069, 0.011, 0.021, 0.006, 9);
  }
  ball(root, brass, -0.072, -0.516, 0, 0.053, 0.041, 0.053, 14);
}

// A convex piece of glass focuses the actual animated eye. Copy only the
// small patch behind the lens, after drawing the opaque objects. This
// avoids a second render of the whole actor for physical transmission.
function optics(lens: T.Group) {
  const origin = new T.Vector2(),
    centre = new T.Vector2(),
    size = new T.Vector2();
  const projected = new T.Vector3(),
    edge = new T.Vector3();
  let patch: T.FramebufferTexture | undefined;
  const uniforms = {
    screen: { value: null as T.FramebufferTexture | null },
    centre: { value: centre },
    origin: { value: origin },
    width: { value: 1 },
    power: { value: 0 },
    time: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    varying vec3 normalView;
    void main(){
      normalView=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform sampler2D screen;
    uniform vec2 centre,origin;
    uniform float width,power,time;
    varying vec3 normalView;
    void main(){
      vec3 n=normalize(normalView);
      float rim=1.-pow(max(n.z,0.),1.8);
      float zoom=mix(.872,.454,power)+.108*rim;
      vec2 uv=(centre+(gl_FragCoord.xy-centre)*zoom-origin)/width;
      vec4 live=texture2D(screen,clamp(uv,vec2(.003),vec2(.997)));
      float alpha=max(.001,live.a);
      vec3 color=live.rgb/alpha;
      float shine=smoothstep(.83,.988,dot(n,normalize(vec3(-.69,.62,.48))));
      float streak=.48+.34*sin(3.517*time);
      shine+=.11*(1.-smoothstep(.0,.055,abs(n.x-.68*n.y-streak)));
      float sparkle=distance(n.xy,vec2(-.221+.079*sin(time*4.),.207));
      shine+=.78*(1.-smoothstep(.019,.052,sparkle));
      float reflection=.048+.37*rim;
      vec3 glaze=mix(vec3(.32,.68,.74),vec3(.94,1.,.945),clamp(shine+.34*n.y,.0,1.));
      gl_FragColor=vec4(mix(color,glaze,reflection)+vec3(shine*.41),min(1.,alpha+reflection+shine*.62));
    }`,
  });
  const glass = ball(lens, mat, 0, 0, 0.012, 0.327, 0.327, 0.115, 48);
  glass.userData.live = true;
  glass.renderOrder = 2;
  mat.addEventListener("dispose", () => {
    patch?.dispose();
    patch = undefined;
  });
  glass.onBeforeRender = (renderer, _scene, camera) => {
    renderer.getDrawingBufferSize(size);
    projected.setFromMatrixPosition(glass.matrixWorld).project(camera);
    edge.set(1, 0, 0).applyMatrix4(glass.matrixWorld).project(camera);
    const diameter = Math.hypot((projected.x - edge.x) * size.x, (projected.y - edge.y) * size.y);
    const pixels = Math.max(1, Math.min(size.x, size.y, T.MathUtils.ceilPowerOfTwo(diameter * 1.35 + 6)));
    if (!patch || patch.image.width !== pixels) {
      patch?.dispose();
      patch = new T.FramebufferTexture(pixels, pixels);
      patch.minFilter = patch.magFilter = T.LinearFilter;
      uniforms.screen.value = patch;
      uniforms.width.value = pixels;
    }
    centre.set(((projected.x + 1) * size.x) / 2, ((projected.y + 1) * size.y) / 2);
    origin.set(
      Math.floor(clamp(centre.x - pixels / 2, 0, size.x - pixels)),
      Math.floor(clamp(centre.y - pixels / 2, 0, size.y - pixels)),
    );
    renderer.copyFramebufferToTexture(patch, origin);
  };
  return (age: number, play: number) => {
    uniforms.time.value = age;
    uniforms.power.value = play;
  };
}

export function loupe(root: T.Group) {
  handle(root);
  const lens = group(root, -0.072, 0.717, 0);
  hoop(lens, ink, 0, 0, 0, 0.371, 0.072, 60);
  hoop(lens, brass, 0, 0, 0.015, 0.379, 0.062, 60);
  hoop(lens, black, 0, 0, 0.055, 0.381, 0.036, 60);
  hoop(lens, gold, 0, 0, 0.075, 0.409, 0.012, 70);
  hoop(lens, gold, 0, 0, 0.077, 0.347, 0.014, 70);
  hoop(lens, blue, 0, 0, 0.043, 0.33, 0.017, 70);
  for (let i = 0; i < 48; i++) {
    const a = (turn * i) / 48,
      main = i % 6 === 0;
    const x = 0.38 * Math.sin(a),
      y = 0.38 * Math.cos(a);
    if (main) {
      ball(lens, gold, x, y, 0.095, 0.036, 0.036, 0.016, 13);
      ball(lens, i % 12 === 0 ? lacquer : "~#197676", x, y, 0.11, 0.022, 0.024, 0.014, 13);
      ball(lens, milk, x - 0.008, y + 0.008, 0.12, 0.007, 0.007, 0.004, 9);
    } else {
      ball(lens, i % 2 ? gold : brass, x, y, 0.09, 0.007, i % 2 ? 0.016 : 0.024, 0.008, 8).rotation.z = -a;
    }
  }
  const motion = optics(lens);
  const shimmer = group(lens);
  strand(
    shimmer,
    milk,
    [
      [-0.229, 0.093, 0.104],
      [-0.198, 0.174, 0.102],
      [-0.116, 0.233, 0.108],
      [-0.053, 0.255, 0.089],
    ],
    [0.003, 0.022, 0.018, 0.001],
  );
  ball(shimmer, milk, -0.242, 0.046, 0.104, 0.017, 0.024, 0.008);
  strand(
    shimmer,
    "=#a8ece4",
    [
      [0.152, -0.202, 0.103],
      [0.209, -0.163, 0.098],
      [0.258, -0.076, 0.086],
    ],
    [0.002, 0.013, 0.002],
  );
  const tassel = cord(root, -0.072, -0.503, 0, 0.46);
  return (age: number, s: Cue) => {
    lens.rotation.y = 0.183 * Math.sin(age * 3.17) * (1 - s.play);
    shimmer.rotation.z = 0.25 * Math.sin(3.7 * age);
    tassel.rotation.z = 0.16 + 0.55 * s.play + 0.26 * Math.sin(age * 5.2);
    motion(age, s.play);
  };
}
