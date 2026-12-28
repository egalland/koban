import * as T from "three";
import { group, dispose } from "./form";
import { inscription, paintBanner } from "./edict";
import { titlePose, type Call } from "../../lib/opening";
import type { Box } from "../../lib/placement";
import { series } from "./brush";

// The top plane, gilded bevels and lacquered sides are real extrusions.
// Light travels in object space so the glint follows the faces through
// their pitching movement, including on an orthographic board.
function forge(parent: T.Object3D, final: boolean) {
  const { outlines, span } = inscription(final);
  const shapes = outlines.map(({ form, hole }) => {
    const face = new T.Shape(form.map(([x, y]) => new T.Vector2(x, y)));
    if (hole) face.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y))));
    return face;
  });
  const letters = new T.ExtrudeGeometry(shapes, {
    steps: 1,
    depth: 14,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 2.08,
    bevelThickness: 2.86,
  });
  letters.translate(0, 0, -12);
  const metal = new T.ShaderMaterial({
    transparent: true,
    uniforms: { span: { value: span }, shine: { value: 0 }, fade: { value: 1 } },
    vertexShader: `
      varying vec3 p;
      varying vec3 n;
      void main(){
        p = position;
        n = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader: `
      varying vec3 p;
      varying vec3 n;
      uniform float shine, span, fade;
      void main(){
        vec3 N=normalize(n);
        float y=clamp(.5 + p.y*.01,0.,1.);
        float d=abs(p.x/span - p.y*.00032 - shine);
        float flash=exp(-1850.*d*d)+.27*exp(-190.*d*d);
        float top=clamp(dot(N,normalize(vec3(-.55,.88,.12)))*.65+.48,0.,1.);
        vec3 hue=mix(vec3(.085,.008,.001),vec3(.69,.093,.003),top);
        if(N.z > .05) {
          hue=mix(vec3(.235,.034,.002),vec3(1.,.616,.103),top);
          hue=mix(hue,vec3(1.,1.,.76),smoothstep(.72,.99,top));
        }
        if(N.z > .985){
          hue=mix(vec3(1.,.33,.012),vec3(1.,.815,.24),smoothstep(-.05,.55,y));
          hue=mix(hue,vec3(1.,.951,.686),smoothstep(.5,.548,y-.07*p.x/span));
          hue=mix(hue,vec3(1.,1.,.967),smoothstep(.54,.91,y));
          hue+=.019*sin(p.y*8.3+sin(p.x*.1));
        }
        hue+=vec3(.75,.73,.68)*flash*(.38+.62*N.z);
        gl_FragColor=vec4(hue,fade);
        #include <colorspace_fragment>
      }
    `,
  });
  const word = new T.Mesh(letters, metal);
  parent.add(word);
  word.renderOrder = 83;
  const paper = new T.CanvasTexture(paintBanner(final));
  paper.colorSpace = T.SRGBColorSpace;
  paper.anisotropy = 4;
  const ribbon = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: paper,
      transparent: true,
      depthWrite: false,
    }),
  );
  parent.add(ribbon);
  ribbon.renderOrder = 82;
  const spark = embers(parent);
  return (boxes: Box[], call: Call) => {
    const { x, y, w, h, angle, pitch, gleam } = titlePose(boxes, call);
    parent.position.set(x, -y, 870);
    parent.rotation.z = angle;
    ribbon.position.z = -105;
    ribbon.scale.set(w, h, 1);
    ribbon.material.opacity = call.fade;
    word.scale.set((0.794 * w) / span, (1.47 * h) / 256, (1.47 * h) / 256);
    word.rotation.x = -pitch;
    word.position.y = 0.0078 * h;
    metal.uniforms.shine.value = gleam;
    metal.uniforms.fade.value = call.fade;
    spark(w, h, call);
  };
}

function embers(parent: T.Object3D) {
  const r = series(3912);
  const flakes = Array.from({ length: 44 }, () => ({
    side: r() < 0.5 ? -1 : 1,
    dt: r() * 0.52,
    x: r(),
    y: r(),
    tilt: r() * 6,
    r: r(),
  }));
  const flecks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      color: 0xffe697,
      blending: T.AdditiveBlending,
    }),
    flakes.length,
  );
  flecks.frustumCulled = false;
  flecks.renderOrder = 84;
  parent.add(flecks);
  const tmp = new T.Object3D();
  return (w: number, h: number, call: Call) => {
    flecks.visible = !call.quiet;
    if (call.quiet) return;
    flecks.material.opacity = call.fade;
    flakes.forEach((f, i) => {
      const t = Math.max(0, Math.min(1, (call.age - f.dt) * 0.86));
      const size = Math.sin(t * Math.PI) * h * (0.013 + 0.033 * f.r);
      tmp.rotation.z = f.tilt + t * (0.9 + f.x * 1.67);
      tmp.position.set(
        w * f.side * (0.287 + f.x * 0.092 + t * 0.115),
        h * (f.y - 0.5) * (0.41 + 0.611 * t),
        73,
      );
      tmp.scale.set(size, 0.41 * size, 1);
      tmp.updateMatrix();
      flecks.setMatrixAt(i, tmp.matrix);
    });
    flecks.instanceMatrix.needsUpdate = true;
  };
}

export function calligraphy(scene: T.Scene) {
  const root = group(scene);
  let title: ReturnType<typeof forge> | undefined,
    final = false;
  root.visible = false;
  const prepare = (last: boolean) => {
    if (title && last === final) return;
    if (title) {
      dispose(root);
      root.clear();
    }
    final = last;
    title = forge(root, final);
  };
  return {
    prepare,
    render(boxes: Box[], call?: Call) {
      root.visible = !!call;
      if (!call) return;
      prepare(call.final);
      title!(boxes, call);
    },
  };
}
