// Palette Generator: a picture falls apart into pixels, and K-Means sorts them into five pots.
// The five colours are a real result, taken from the project's own palette_preview.html.
import { THREE, C, mat, box, cyl, ball, group, sign, patch, lampPost, bench, rng, mix, ramp, smooth, easeOut, backOut } from "./world.js";
import { project, bushes, lawn, table } from "./project.js";

const T = 6.5, SIDE = 14;

export default async function build({ content }) {
  const colors = (await table("palette.txt")).map((r) => r[0].trim());
  const { stage, scene, pose } = project({
    rows: content.projects.palette.title, width: [6.6, 8.2], at: [-3.9, -1.75], look: [0, 1.2, -0.2], accent: "#c80a35", near: "#4d6f80", rise: 1.12,
    far: ["#ffd3a6", "#ffb998", "#e2929a", "#9b80a2", "#58748e"], wall: "#2b2440", side: "#4b3f68", tints: [colors[4], colors[3], "#2c6fd0", "#ffe08a", "#5b3f7a"], wash: "#ffdcb0",
  });
  // the picture: a night by the sea, painted only with the five colours
  const random = rng(12), cell = 0.155, half = (SIDE * cell) / 2, art = { x: -6.15, y: 0.52, z: 0.95 };
  const paint = (c, r) => {
    const x = (c + 0.5) / SIDE - 0.62, y = (r + 0.5) / SIDE - 0.34, d = Math.hypot(x, y);
    if (d < 0.17) return 4;
    if (r > SIDE * 0.64) return Math.abs(c + 0.5 - SIDE * 0.62) < 1 + (r - SIDE * 0.64) * 0.35 && r % 2 === 0 ? 4 : r % 3 === 0 ? 2 : 1;
    if (d < 0.3 || r > SIDE * 0.56) return 3;
    return random() < 0.12 ? 2 : r < 3 ? 0 : 1;
  };
  const easel = group(box(half * 2 + 0.3, 0.14, 0.2, C.sand, 0, 0.36, 0.02, 0.04), box(half * 2 + 0.3, 0.14, 0.2, C.sand, 0, 0.52 + half * 2, 0.02, 0.04), box(0.14, half * 2 + 0.3, 0.2, C.sand, -half - 0.09, 0.36, 0.02, 0.04), box(0.14, half * 2 + 0.3, 0.2, C.sand, half + 0.09, 0.36, 0.02, 0.04), box(half * 2, half * 2, 0.05, "#e9dcc4", 0, 0.5, -0.05, 0.02));
  for (const s of [-1, 1]) {
    const leg = box(0.1, half * 2 + 0.9, 0.1, "#8a5f45", s * 0.75, 0, -0.18, 0.03);
    leg.rotation.x = 0.06;
    easel.add(leg);
  }
  easel.position.set(art.x, 0, art.z);
  scene.add(easel);
  // five pots
  const pots = colors.map((hex, i) => {
    const x = -0.5 + i * 1.62, m = mat(hex, { own: true, rough: 0.3 });
    m.emissive.set(hex);
    const g = group(cyl(0.56, 0.5, 0.95, "#e8ddc8", 0, 0, 0, 48), cyl(0.6, 0.6, 0.09, C.cream, 0, 0.88, 0, 48), cyl(0.5, 0.5, 0.03, C.ink, 0, 0.95, 0, 48), cyl(0.5, 0.5, 0.03, m, 0, 0.965, 0, 48), box(1.16, 0.36, 0.08, C.ink, 0, 0.3, 0.52, 0.05));
    g.position.set(x, 0, 1.55);
    const label = sign(hex, { left: -0.52, right: 0.52, y: 0.385, z: 0.565, size: 0.235, weight: "code", center: true });
    g.add(label);
    const l = new THREE.PointLight(hex, 0, 2.4, 2);
    l.position.set(0, 1.4, 0.2);
    g.add(l);
    scene.add(g);
    return { x, g, m, fill: g.children[3], l };
  });
  // the pixels
  const pixels = [];
  for (let r = 0; r < SIDE; r++)
    for (let c = 0; c < SIDE; c++) {
      const k = paint(c, r), x = art.x + (c + 0.5) * cell - half, y = art.y + (SIDE - r - 0.5) * cell - cell / 2 + 0.02;
      const m = box(cell * 0.94, cell * 0.94, 0.09, mat(colors[k], { rough: 0.45, glow: k === 0 ? 0 : 0.28 }), 0, 0, 0, 0.02);
      m.geometry = m.geometry; // shared
      scene.add(m);
      pixels.push({ m, k, x, y, wait: (c / SIDE) * -0.9 + 0.9 + random() * 0.5, arc: 1.0 + random() * 0.9, dx: (random() - 0.5) * 0.5, dz: (random() - 0.5) * 0.5, spin: 2 + random() * 5 });
    }
  bushes(scene, [[-7.6, -1.6, 1.1], [-5.2, -3.6, 1.2], [5.5, -2.0, 1.1], [7.6, -1.2, 1.1], [3.9, -4.6, 1.3], [8.4, -4.4, 1.5], [-6.4, -6.4, 1.4], [-7.9, 3.0, 0.9], [7.9, 2.9, 0.8]]);
  scene.add(lampPost(-3.9, 0.2, 1.3, 3), lampPost(1.9, 0.1, 1.3, 3), lampPost(6.9, 0.3, 1.3, 3), bench(4.0, -0.2), bench(-1.6, 0.1));
  scene.add(patch(8.2, 1.8, "#6f8f98", 2.75, 1.6, 0.012));
  lawn(scene, [[-8, 2.5, 8, 3.8], [2.2, -3.2, 8.2, 0.3], [-4.4, -0.2, -1.0, 0.9]], 31, 340);

  const GO = 1.0, FLY = 1.15;
  function update(t) {
    const fallen = pots.map(() => 0), total = pots.map(() => 0);
    const again = ramp(t, 5.55, 6.3);
    pixels.forEach((p) => {
      const k = ramp(t, GO + p.wait, GO + p.wait + FLY), pot = pots[p.k];
      total[p.k]++;
      if (k >= 1) fallen[p.k]++;
      if (again > 0) {
        // the next picture is hung up, row by row
        const s = backOut(ramp(again, (1 - (p.y - art.y) / (half * 2)) * 0.6, (1 - (p.y - art.y) / (half * 2)) * 0.6 + 0.35));
        p.m.visible = s > 0.02;
        p.m.position.set(p.x, p.y, art.z + 0.02);
        p.m.rotation.set(0, 0, 0);
        p.m.scale.setScalar(Math.max(0.01, s));
        return;
      }
      p.m.visible = k < 1;
      const e = smooth(k);
      p.m.position.set(mix(p.x, pot.x + p.dx, e), mix(p.y, 0.95, k * k) + Math.sin(Math.PI * k) * p.arc, mix(art.z + 0.02, 1.55 + p.dz, e));
      p.m.rotation.set(k * p.spin, k * p.spin * 0.7, 0);
      p.m.scale.setScalar(1);
    });
    const drain = smooth(ramp(t, 5.3, 6.1)), done = smooth(ramp(t, 3.75, 4.0)) * (1 - drain);
    pots.forEach((p, i) => {
      const f = (fallen[i] / total[i]) * (1 - drain);
      p.fill.scale.set(Math.sqrt(f) + 0.001, 1, Math.sqrt(f) + 0.001);
      p.fill.visible = f > 0.01;
      const hop = Math.sin(Math.PI * ramp(t, 3.8 + i * 0.09, 4.12 + i * 0.09));
      p.g.position.y = hop * 0.22;
      p.m.emissiveIntensity = (i === 0 ? 0.1 : 0.28) + done * 0.25;
      p.l.intensity = done * (i === 0 ? 0.3 : 2.2);
    });
    // the robot conducts
    const busy = ramp(t, 0.6, 0.9) * (1 - ramp(t, 3.5, 3.8)), cheer = Math.sin(Math.PI * ramp(t, 4.0, 5.2));
    pose({
      x: -3.0, z: 2.0, y: cheer > 0 ? Math.abs(Math.sin(ramp(t, 4.0, 5.2) * Math.PI * 3)) * 0.2 : 0, turn: mix(-0.35, 0.45, smooth(ramp(t, 1.0, 2.2)) * (1 - smooth(ramp(t, 5.3, 6.0)))),
      arms: [0.2 + busy * (1.3 + 0.8 * Math.sin(t * 7)) + cheer * 2.4, 0.2 + busy * (1.3 + 0.8 * Math.sin(t * 7 + 1.6)) + cheer * 2.4],
      eyes: t > 3.75 && t < 5.4 ? "happy" : t > 1.0 && t < 1.5 ? "wow" : "open", look: [mix(-0.4, 0.6, ramp(t, 1, 2)) * (1 - ramp(t, 5.4, 5.9)) - 0.4 * ramp(t, 5.4, 5.9), 0], blink: Math.exp(-(((t - 0.4) / 0.06) ** 2)),
      squash: 1 + 0.04 * busy * Math.sin(t * 14),
    });
  }
  return { stage, duration: T, update, still: 2.35 };
}
