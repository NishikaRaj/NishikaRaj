// The end of the page and the start of the story: a robot comes home from work, charges, and is lifted out at the top.
// In the banner the next one drops in from above.
import { THREE, C, Stage, mat, box, cyl, ball, group, ground, patch, sign, house, lampPost, bench, fence, mix, ramp, smooth, easeOut } from "./world.js";
import { Robot } from "./robot.js";
import { bushes, lawn, stroll } from "./project.js";
import { turnTo } from "./maze.js";

const T = 8;

export default async function build({ content }) {
  const stage = new Stage({ width: 1692, height: 560, look: [0, 1.15, -0.1], span: 16, angle: -12, tilt: 27, blur: 0.03, area: 11, exposure: 1.42 });
  const { scene } = stage;
  ground(scene);
  // the wall with the last line of the page
  scene.add(box(10.4, 1.5, 0.5, C.slab, -2.4, 0, -0.6, 0.1), box(10.6, 0.1, 0.62, C.amber, -2.4, 1.48, -0.6, 0.04));
  scene.add(sign(content.footer, { left: -7.2, right: 2.4, y: 0.5, z: -0.33, size: 0.72, weight: 500 }));
  for (let i = 0; i < 4; i++) {
    const l = new THREE.PointLight("#ffbe6a", 2, 3, 2);
    l.position.set(-6.4 + i * 2.7, 1.2, 0.8);
    scene.add(l);
  }
  // the charging dock
  const dx = 4.55, dz = 0.35, bar = [];
  const glass = mat("#a9f0e4", { own: true, rough: 0.1 });
  Object.assign(glass, { transparent: true, opacity: 0.13 });
  const tube = cyl(0.85, 0.85, 7, glass, dx, 0.25, dz, 48);
  tube.castShadow = tube.receiveShadow = false;
  const pad = mat("#7ff5e2", { own: true, glow: 1 }), ring = cyl(0.72, 0.72, 0.03, pad, dx, 0.27, dz, 48);
  ring.castShadow = false;
  scene.add(cyl(1.05, 1.15, 0.28, C.slab, dx, 0, dz, 48), ring, tube, box(0.5, 1.7, 0.5, C.cream, dx + 1.45, 0, dz - 0.1, 0.1), box(0.36, 1.12, 0.06, C.ink, dx + 1.45, 0.4, dz + 0.15, 0.04));
  for (let i = 0; i < 5; i++) {
    const m = mat("#7ff5a8", { own: true, glow: 1 }), b = box(0.26, 0.16, 0.04, m, dx + 1.45, 0.47 + i * 0.2, dz + 0.18, 0.03);
    b.castShadow = false;
    bar.push(m);
    scene.add(b);
  }
  const glow = new THREE.PointLight("#7ff5e2", 2, 4, 2);
  glow.position.set(dx, 0.9, dz + 0.2);
  scene.add(glow);
  // the way home
  scene.add(patch(6, 1.0, C.path, 7.2, 1.75, 0.012), patch(1.1, 1.6, C.path, dx, 1.5, 0.014));
  const place = (h, x, z) => (h.position.set(x, 0, z), scene.add(h));
  place(house(1.1, 1.7, 1.0, "#6d6390", { seed: 8, rows: 3 }), 3.6, -2.6);
  place(house(1.0, 1.2, 1.0, "#b0705c", { seed: 5, rows: 2 }), 5.1, -2.9);
  place(house(1.1, 2.0, 1.0, "#3f7f8c", { seed: 21, rows: 4 }), 6.8, -2.3);
  bushes(scene, [[-8.0, -0.4, 1.2], [8.0, -0.6, 1.1], [-6.0, -3.2, 1.4], [-2.4, -3.6, 1.2], [1.2, -3.4, 1.3], [7.9, 3.1, 0.8], [-7.9, 2.6, 0.9]]);
  scene.add(lampPost(-7.75, 0.6, 1.4, 3), lampPost(2.95, 0.7, 1.4, 3), bench(-5.2, 0.75), bench(0.6, 0.75), fence(-6.5, 2.3, -2.2, 2.3), fence(-1.4, 2.3, 2.9, 2.3));
  lawn(scene, [[-8, 0.2, 3.2, 3.1], [5.6, 2.4, 8.2, 3.2], [-8, -4, 8, -1.8]], 61, 360);
  const robot = new Robot();
  scene.add(robot.root);

  function update(t) {
    const GATE = [dx, 2.0], EDGE = [9.8, 1.75];
    let p, charge = 0, lift = 0;
    if (t < 2.4) p = { ...stroll(EDGE, GATE, ramp(t, 0, 2.4), 9), eyes: "open", hat: 1 };
    else if (t < 3.1) {
      const k = smooth(ramp(t, 2.4, 3.1));
      p = { x: dx, z: mix(GATE[1], dz, k), y: 0.28 * smooth(ramp(k, 0.4, 0.8)) + Math.abs(Math.sin(k * Math.PI * 2)) * 0.05, step: k % 1, turn: turnTo(-Math.PI / 2, -Math.PI, smooth(ramp(t, 2.4, 2.6))), eyes: "open", hat: 1 };
    } else if (t < 6.4) {
      charge = ramp(t, 3.5, 6.0);
      p = { x: dx, z: dz, y: 0.28, turn: turnTo(-Math.PI, 0, smooth(ramp(t, 3.1, 3.45))), eyes: t < 3.55 ? "open" : t < 5.9 ? "sleepy" : "happy", nod: 0.12 * smooth(ramp(t, 3.5, 3.8)) * (1 - ramp(t, 5.8, 5.95)), squash: 1 + 0.025 * Math.sin(t * 5), hat: 1, arms: t > 5.95 ? [0.2 + 2.2 * Math.sin(Math.PI * ramp(t, 5.95, 6.5)), 0.2 + 2.2 * Math.sin(Math.PI * ramp(t, 5.95, 6.5))] : [0.12, 0.12] };
    } else {
      lift = ramp(t, 6.4, 7.4);
      charge = 1 - smooth(ramp(t, 7.0, 7.6));
      p = { x: dx, z: dz, y: 0.28 + lift ** 2.2 * 6.5, turn: lift * Math.PI * 2, eyes: "wow", arms: [0.4 + lift * 2, 0.4 + lift * 2], squash: 1 + 0.2 * lift, hat: 1, size: lift < 1 ? 1 : 0 };
    }
    robot.pose({ ...p, size: (p.size ?? 1) * 1.28 });
    bar.forEach((m, i) => {
      const on = ramp(charge * 5, i, i + 0.7);
      m.color.set("#20424a").lerp(new THREE.Color("#7ff5a8"), on);
      m.emissive.copy(m.color);
      m.emissiveIntensity = 0.15 + on * 1.7;
    });
    const beam = Math.max(charge * 0.6, Math.sin(Math.PI * lift));
    pad.emissiveIntensity = 0.5 + beam * 2.4;
    glow.intensity = 0.8 + beam * 3;
    glass.opacity = 0.1 + 0.16 * Math.sin(Math.PI * lift);
  }
  return { stage, duration: T, update, still: 5.1 };
}
