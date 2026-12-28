// The frame every project banner starts from: camera, evening ground, the project's name as lit buildings, the robot.
import { THREE, C, Stage, mat, box, group, litWord, ground, grass, flowers, tree, lampPost, mix } from "./world.js";
import { Robot } from "./robot.js";

export const SIZE = 1.25;

export function project({ rows, width, at = [-7.3, -3.2], look = [0, 1.0, -0.35], span = 16, height = 640, angle = -12, near, far, wall, side, tints, wash = "#ffbe6a", accent, area = 11, exposure = 1.42, rise = 1.12 }) {
  const stage = new Stage({ width: 1692, height, look, span, angle, tilt: 31, blur: 0.03, area, exposure });
  const { scene } = stage;
  ground(scene, { near, far });
  // each further row stands one step higher, like seats in a stadium
  const [x, z] = at;
  rows.forEach((text, i) => {
    const back = rows.length - 1 - i, y = 0.24 + back * rise, word = litWord(text, { width: Array.isArray(width) ? width[i] : width, depth: 0.55, wall, side, tints });
    word.position.set(x, y, z - back * 0.75 - 0.55);
    const w = word.userData.width;
    scene.add(word, box(w + 0.7, y, 0.95, C.slab, x + w / 2, 0, z - back * 0.75 - 0.2, 0.07));
    for (let k = 0; k < 3; k++) {
      const light = new THREE.PointLight(wash, 2.4, 4, 2);
      light.position.set(x + (w * (k + 0.5)) / 3, y + 0.6, z - back * 0.75 + 0.95);
      scene.add(light);
    }
  });
  const robot = new Robot({ accent });
  scene.add(robot.root);
  const pose = (p) => robot.pose({ ...p, size: (p.size ?? 1) * SIZE });
  return { stage, scene, robot, pose };
}

/** Walking from a to b while k goes 0..1. */
export function stroll(a, b, k, steps = 4, y = 0) {
  const phase = k * steps * 0.5;
  return { x: mix(a[0], b[0], k), z: mix(a[1], b[1], k), y: y + Math.abs(Math.sin(phase * Math.PI * 2)) * 0.07, step: phase % 1, turn: Math.atan2(b[0] - a[0], b[1] - a[1]), lean: 0.12 };
}

export function bushes(scene, list) {
  for (const [x, z, s = 1] of list) scene.add(tree(x, z, s, (x * 7) % 2 > 0.6 ? C.leafLit : C.leaf));
}
export function lawn(scene, areas, seed = 3, amount = 260) {
  scene.add(grass(amount, areas, { seed }), flowers(Math.round(amount / 4), areas, { seed: seed + 1 }));
}
export const table = async (file) => (await (await fetch(`data/${file}`)).text()).trim().split("\n").map((l) => l.split(","));
