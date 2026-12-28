// The toolbox: a cabinet with one lit compartment per tool. The robot walks along the top and the light follows it.
import { THREE, C, Stage, mat, box, group, ground, litWord, logo, sign, lampPost, mix, smooth } from "./world.js";
import { Robot } from "./robot.js";
import { bushes, lawn } from "./project.js";

const T = 9.6;

export default async function build({ content }) {
  const stage = new Stage({ width: 1692, height: 700, look: [0, 2.12, 0], span: 16.2, angle: -9, tilt: 17, blur: 0.025, area: 11, exposure: 1.42 });
  const { scene } = stage;
  ground(scene, { near: "#3d6f78", far: ["#ffcfa8", "#fbb79b", "#d8958f", "#9d859b", "#557f90"] });
  const { tools, title } = content.toolbox, COLS = Math.ceil(tools.length / 2), W = 1.72, H = 1.56, D = 0.95, x0 = (-COLS * W) / 2, y0 = 0.3;
  const wood = "#5d4a5e", shelf = "#7a5f6e";
  scene.add(box(COLS * W + 0.3, H * 2 + 0.3, 0.12, "#2c3a4c", 0, y0 - 0.1, -D + 0.02, 0.03), box(COLS * W + 0.5, 0.3, D + 0.35, C.slab, 0, 0, -D / 2 + 0.05, 0.06));
  for (let r = 0; r <= 2; r++) scene.add(box(COLS * W + 0.3, 0.12, D, shelf, 0, y0 + r * H - 0.02, -D / 2, 0.03));
  for (let c = 0; c <= COLS; c++) scene.add(box(0.1, H * 2, D - 0.03, wood, x0 + c * W, y0 + 0.02, -D / 2, 0.03));
  const top = y0 + 2 * H + 0.1;

  const items = await Promise.all(
    tools.map(async ([icon, name, color], i) => {
      const row = i < COLS ? 0 : 1, c = i % COLS, x = x0 + (c + 0.5) * W, y = y0 + (1 - row) * H + 0.1;
      const m = mat(color, { own: true, rough: 0.5 });
      m.emissive.set(color);
      const mark = await logo(icon, 0.82, 0.16, m);
      const g = group(mark);
      g.position.set(x, y + 0.42, -D / 2 - 0.02);
      const label = sign(name, { left: x - W / 2 + 0.12, right: x + W / 2 - 0.12, y: y + 0.1, z: -0.1, size: 0.17, center: true });
      label.material = label.material.clone();
      const back = mat("#ffb95e", { own: true, rough: 0.9 }), wall = box(W - 0.12, H - 0.16, 0.03, back, x, y + 0.02, -D + 0.1, 0.02);
      scene.add(g, label, wall);
      return { g, m, label, back, x, y, row, c };
    })
  );
  const lamp = new THREE.PointLight("#ffcf86", 5, 2.6, 2);
  const word = litWord(title, { width: 6.2, depth: 0.5 });
  word.position.set(x0 + 0.1, top - 0.02, -D + 0.12);
  scene.add(lamp, word);
  for (let k = 0; k < 3; k++) {
    const l = new THREE.PointLight("#ffbe6a", 1.6, 3, 2);
    l.position.set(x0 + 1.2 + k * 2, top + 0.6, 0.2);
    scene.add(l);
  }
  bushes(scene, [[-8.0, -0.4, 1.3], [8.0, -0.6, 1.4], [-7.7, 1.2, 0.7], [7.7, 1.0, 0.8], [-9.0, -4, 1.8], [9.2, -4.5, 1.8]]);
  scene.add(lampPost(-7.45, 0.7, 1.7, 3), lampPost(7.45, 0.6, 1.7, 3));
  lawn(scene, [[-8.4, 0.35, 8.4, 1.6]], 41, 260);
  const robot = new Robot({ accent: C.coral });
  scene.add(robot.root);

  function update(t) {
    // along the upper row, then back along the lower one
    const n = tools.length, f = (t / T) * n, i = Math.floor(f) % n, k = smooth(Math.min(1, (f - Math.floor(f)) / 0.4));
    const wrap = (j) => ((j % n) + n) % n;
    const at = (j) => (wrap(j) < COLS ? wrap(j) : n - 1 - wrap(j)); // column of the j-th stop
    const slot = (j) => (wrap(j) < COLS ? wrap(j) : COLS + at(j)); // and which tool is in it
    const now = items[Math.min(n - 1, slot(i))], before = items[Math.min(n - 1, slot(i - 1))];
    items.forEach((it) => {
      const on = it === now ? k : it === before ? 1 - k : 0;
      it.m.emissiveIntensity = 0.22 + on * 0.4;
      it.back.color.set("#6d8ba3").lerp(new THREE.Color("#e79a4e"), on * 0.8);
      it.back.emissive.set("#4b6a86").lerp(new THREE.Color("#ffb95e"), on);
      it.back.emissiveIntensity = 0.16 + on * 0.26;
      it.g.position.z = -D / 2 - 0.02 + on * 0.22;
      it.g.scale.setScalar(1 + on * 0.12);
      it.label.material.emissiveIntensity = 0.6 + on * 0.9;
    });
    lamp.position.set(mix(before.x, now.x, k), mix(before.y, now.y, k) + 1.0, 0.15);
    const cx = (j) => x0 + (at(j) + 0.5) * W, walkZone = (x) => 0.3 + ((x - x0) / (COLS * W)) * (COLS * W - 7.0) + x0 + 6.5;
    const x = mix(walkZone(cx(i - 1)), walkZone(cx(i)), k), dir = Math.sign(cx(i) - cx(i - 1)), moving = k < 1 && dir !== 0;
    robot.pose({
      x, y: top + (moving ? Math.abs(Math.sin(k * Math.PI)) * 0.08 : 0), z: -0.38, size: 1.15, step: moving ? (i % 2) * 0.5 + k * 0.5 : null,
      turn: moving ? dir * 1.0 : dir * 0.25, eyes: k === 1 && i % 4 === 2 ? "happy" : "open", look: [-0.5, 0.9], nod: 0.18, arms: [0.2, 0.2],
    });
  }
  return { stage, duration: T, update, still: 0.45 };
}
