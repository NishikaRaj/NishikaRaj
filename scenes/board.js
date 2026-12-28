// The picture behind the daily status board. scripts/status_board.py writes the text into the three dark panels, so this
// scene also reports where they are in the finished picture.
import { THREE, C, Stage, mat, box, cyl, group, ground, lampPost, waterTank } from "./world.js";
import { Robot } from "./robot.js";
import { bushes, lawn } from "./project.js";

export default async function build() {
  const stage = new Stage({ width: 1692, height: 520, look: [0, 1.72, 0], span: 16.2, angle: 0, tilt: 14, blur: 0.02, area: 10, exposure: 1.42 });
  const { scene, camera } = stage;
  ground(scene, { near: "#3d6f78", far: ["#ffcfa8", "#fbb79b", "#d8958f", "#9d859b", "#557f90"] });
  const W = 4.2, H = 2.3, y = 0.85, glass = mat("#0a1b22", { rough: 0.35 });
  const spots = [-1, 0, 1].map((i) => {
    const x = -1.05 + i * (W + 0.22);
    scene.add(box(W, H, 0.16, C.ink, x, y, 0, 0.1), box(W - 0.2, H - 0.2, 0.03, glass, x, y + 0.1, 0.075, 0.06));
    const corner = (sx, sy) => new THREE.Vector3(x + (sx * (W - 0.2)) / 2, y + H / 2 + (sy * (H - 0.2)) / 2, 0.09).project(camera);
    const a = corner(-1, 1), b = corner(1, -1), px = (v) => Math.round((v * 0.5 + 0.5) * stage.width), py = (v) => Math.round((0.5 - v * 0.5) * stage.height);
    return [px(a.x), py(a.y), px(b.x), py(b.y)];
  });
  const total = 3 * W + 0.44;
  scene.add(box(total + 0.3, 0.14, 0.26, C.amber, -1.05, y + H, 0, 0.05), box(total + 0.3, 0.16, 0.3, C.slab, -1.05, y - 0.15, 0, 0.05));
  for (const x of [-6.6, -3.2, 1.1, 4.5]) scene.add(box(0.2, 0.9, 0.2, C.slab, x, 0, 0, 0.05));
  for (let i = 0; i < 7; i++) {
    const x = -7.1 + i * 2.02;
    const cap = cyl(0.05, 0.15, 0.13, C.coral, x, y + H + 0.38, 0.42);
    const arm = box(0.04, 0.04, 0.5, C.ink, x, y + H + 0.48, 0.2, 0.01);
    const light = new THREE.PointLight(C.lamp, 1.1, 2.2, 2);
    light.position.set(x, y + H + 0.3, 0.5);
    scene.add(cap, arm, light);
  }
  bushes(scene, [[-8.0, -0.6, 1.2], [7.9, -0.9, 1.5], [6.4, -2.4, 1.2], [-5.5, -3.4, 1.5], [2.5, -3.8, 1.6], [7.8, 1.0, 0.7]]);
  scene.add(lampPost(7.3, -0.1, 1.9, 4));
  lawn(scene, [[-8.4, 0.3, 8.4, 2.4]], 51, 300);
  const robot = new Robot({ accent: C.coral }), clip = group(box(0.34, 0.44, 0.04, C.sand, 0, 0, 0, 0.03), box(0.27, 0.34, 0.02, C.cream, 0, 0.03, 0.025, 0.015), box(0.14, 0.06, 0.05, C.steel, 0, 0.4, 0.01, 0.015));
  robot.pose({ x: 6.25, z: 0.85, size: 1.6, turn: -0.4, eyes: "happy", arms: [0.9, 0.35], hat: 1 });
  clip.position.set(5.52, 0.62, 1.2);
  clip.rotation.set(-0.35, -0.2, 0.12);
  clip.scale.setScalar(1.3);
  scene.add(robot.root, clip);
  return { stage, duration: 0, update() {}, still: 0, spots };
}
