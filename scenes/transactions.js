// Transaction Intelligence: coins ride past a scanner and the robot flips the odd one out for review. The skyline behind
// is a year of real payments from the project's sample data; the lit towers hold payments its model flagged.
import { THREE, C, mat, box, cyl, ball, group, sign, patch, lampPost, bench, mix, ramp, smooth, easeOut } from "./world.js";
import { project, bushes, lawn, table } from "./project.js";

const T = 6;

export default async function build({ content }) {
  const { stage, scene, pose } = project({
    rows: content.projects.transactions.title, width: [9.0, 9.4], at: [-7.3, -1.55], look: [0, 1.15, -0.15], accent: "#3fae7c", near: "#3d7a6c", rise: 1.0,
    far: ["#ffd9ae", "#fcc59c", "#d8a596", "#94988f", "#528579"], wall: "#1f5a48", side: "#2c6f5a", tints: ["#d6ffe6", "#86e8b4", "#56cf95", "#fff3cf"], wash: "#8ff0c0",
  });
  // belt across the whole picture
  const z = 2.35, top = 0.62, GAP = 1.0, COINS = 17, x0 = -8.6;
  scene.add(box(19, 0.5, 1.0, C.slab, 0, 0, z, 0.08), box(19, 0.09, 0.07, "#3fae7c", 0, 0.5, z + 0.5, 0.03), box(19, 0.09, 0.07, "#3fae7c", 0, 0.5, z - 0.5, 0.03), box(19, 0.1, 0.9, C.ink, 0, 0.45, z, 0.04));
  const slats = Array.from({ length: 38 }, () => {
    const s = box(0.05, 0.025, 0.84, "#3b5a62", 0, 0.545, z, 0.01);
    scene.add(s);
    return s;
  });
  const gold = mat("#f2b843", { rough: 0.35, metal: 0.25 }), rim = mat("#ffd676", { rough: 0.35, metal: 0.25 }), hot = mat("#ff7558", { own: true, rough: 0.4 });
  hot.emissive.set("#ff5a3c");
  const coin = (r, body, edge) => group(cyl(r, r, 0.09, body, 0, 0, 0, 40), cyl(r * 0.72, r * 0.72, 0.02, edge, 0, 0.085, 0, 40));
  const coins = Array.from({ length: COINS }, (_, i) => {
    const odd = i % 6 === 3, c = odd ? coin(0.4, hot, mat("#ffc0a8", { rough: 0.4 })) : coin(0.19 + ((i % 6) * 5 % 4) * 0.025, gold, rim);
    scene.add(c);
    return { c, i, odd };
  });
  // the scanner
  const scanX = -1.7, arch = group(box(0.16, 1.7, 0.16, C.cream, 0, 0, -0.72, 0.05), box(0.16, 1.7, 0.16, C.cream, 0, 0, 0.72, 0.05), box(0.34, 0.3, 1.75, "#3fae7c", 0, 1.62, 0, 0.09));
  const lamp = mat("#7ff5d6", { own: true, glow: 2.5 }), eye = ball(0.12, lamp, 0, 2.0, 0);
  eye.castShadow = false;
  const beamMat = mat("#8ff5cf", { own: true, glow: 1.2 });
  Object.assign(beamMat, { transparent: true, opacity: 0.25 });
  const beam = box(0.05, 1.0, 1.2, beamMat, 0, top - 0.02, 0, 0.02);
  beam.castShadow = beam.receiveShadow = false;
  arch.add(eye, beam);
  arch.position.set(scanX, 0, z);
  const light = new THREE.PointLight("#7ff5d6", 2.2, 2.6, 2);
  light.position.set(scanX, 1.5, z);
  scene.add(arch, light);
  // the review bin, already holding a few
  const binX = 3.7, binZ = 0.75, glass = mat("#bfeee0", { own: true, rough: 0.1 });
  Object.assign(glass, { transparent: true, opacity: 0.22 });
  const wall = cyl(0.66, 0.6, 1.25, glass, 0, 0.12, 0, 48);
  wall.castShadow = false;
  const bin = group(cyl(0.72, 0.76, 0.16, C.slab, 0, 0, 0, 48), wall);
  for (let i = 0; i < 7; i++) {
    const c = coin(0.3, mat("#e8694d", { rough: 0.45 }), mat("#ffb59c", { rough: 0.45 }));
    c.position.set(Math.cos(i * 2.2) * 0.2, 0.18 + i * 0.085, Math.sin(i * 2.2) * 0.18);
    c.rotation.set(Math.sin(i * 3) * 0.16, 0, Math.cos(i * 5) * 0.16);
    bin.add(c);
  }
  bin.position.set(binX, 0, binZ);
  scene.add(bin, box(1.72, 0.46, 0.1, C.ink, binX + 1.75, 0.35, binZ + 0.3, 0.05), cyl(0.04, 0.04, 0.4, C.ink, binX + 1.3, 0, binZ + 0.3), cyl(0.04, 0.04, 0.4, C.ink, binX + 2.2, 0, binZ + 0.3));
  scene.add(sign(content.projects.transactions.bin, { left: binX + 1.0, right: binX + 2.5, y: 0.47, z: binZ + 0.36, size: 0.27, weight: 800, color: "#ff9d80", glow: 1.4, center: true }));
  // the skyline: one tower per six days of the year, as tall as its largest payment
  const rows = (await table("transactions.csv")).slice(1).map((r) => ({ day: (Date.parse(r[0]) - Date.parse("2026-01-01")) / 864e5, size: Math.max(+r[2] || 0, +r[3] || 0), debit: +r[2] || 0, flag: +r[4] }));
  const last = Math.max(...rows.map((r) => r.day)), COUNT = 60, towers = Array.from({ length: COUNT }, () => ({ h: 0, flag: 0 }));
  for (const r of rows) {
    const b = towers[Math.min(COUNT - 1, Math.floor((r.day / (last + 1)) * COUNT))];
    if (r.debit > b.h) Object.assign(b, { h: r.debit, flag: r.flag });
  }
  const tallest = Math.max(...towers.map((b) => b.h)), sx = 2.35, step = 5.6 / COUNT;
  scene.add(box(5.9, 0.3, 1.0, C.slab, sx + 2.8, 0, -2.2, 0.06));
  towers.forEach((b, i) => {
    const m = b.flag ? mat("#ff8a66", { glow: 0.65 }) : mat(["#3f8f74", "#4aa283", "#37806a"][i % 3]);
    scene.add(box(step * 0.78, 0.06 + Math.sqrt(b.h / tallest) * 1.85, 0.6, m, sx + step * (i + 0.5), 0.28, -2.2, 0.015));
  });

  bushes(scene, [[-8.0, 0.5, 1.0], [2.2, -0.6, 0.85], [7.9, 0.4, 1.0], [-5.6, 0.7, 0.7], [8.3, -3.9, 1.4], [4.6, -4.6, 1.3], [-6.6, -5.4, 1.4], [0.8, -5.0, 1.2]]);
  scene.add(lampPost(-3.6, 1.0, 1.3, 3), lampPost(2.2, 1.0, 1.3, 3), lampPost(6.9, 1.2, 1.3, 3), bench(-5.0, 0.95), bench(6.3, 0.1));
  lawn(scene, [[-8, 0.4, 8, 1.6], [-8, 3.1, 8, 4.0], [2.4, -1.4, 8, 0.6]], 21, 320);

  const KICK = 0.55, spot = 0.85; // where the robot stands, and the moment (in seconds) the odd coin reaches it
  // the belt moves six coin gaps per loop, so the pattern of six repeats without a seam
  const beltAt = (t) => (t / T) * 6 * GAP;
  const reach = (T / 6) * 3; // the odd coin meets the robot halfway through the loop
  const phase = spot - x0 - 3 * GAP - beltAt(reach);
  function update(t) {
    const run = beltAt(t);
    slats.forEach((s, i) => (s.position.x = -9.3 + ((i * 0.5 + run) % 19)));
    let alarm = 0;
    coins.forEach(({ c, i, odd }) => {
      const x = x0 + (((i - 6) * GAP + phase + run) % (COINS * GAP)), dt = (x - spot) / GAP; // seconds after passing the robot
      c.visible = true;
      c.rotation.set(0, 0, 0);
      c.position.set(x, top - 0.05, z);
      if (odd) {
        alarm = Math.max(alarm, Math.exp(-(((x - scanX) / 0.5) ** 2)), x > scanX && dt < 0 ? 0.7 : 0);
        if (dt > 0) {
          const k = ramp(dt, 0, 0.75);
          c.position.set(mix(spot, binX, k), top + Math.sin(Math.PI * k * 0.86) * 2.0 + k * 0.2, mix(z, binZ, k));
          c.rotation.set(k * Math.PI * 4, 0, 0.3);
          c.visible = k < 1;
        }
      }
    });
    hot.emissiveIntensity = 0.25 + 0.5 * alarm;
    const c = alarm > 0.3 ? "#ff6a4a" : "#7ff5d6";
    lamp.color.set(c);
    lamp.emissive.set(c);
    beamMat.color.set(c);
    beamMat.emissive.set(c);
    light.color.set(c);
    const d = t - reach, wind = smooth(ramp(d, -0.75, -0.2)) * (1 - ramp(d, -0.05, 0.05)), hit = Math.exp(-((d / 0.1) ** 2)), after = ramp(d, 0.05, 0.4) * (1 - smooth(ramp(d, 1.5, 1.9)));
    pose({
      x: spot, z: 1.32, y: Math.sin(Math.PI * ramp(d, -0.3, 0.05)) * 0.55 + after * Math.abs(Math.sin(ramp(d, 0.7, 1.4) * Math.PI * 2)) * 0.18,
      squash: 1 - 0.2 * hit + 0.1 * wind, turn: -0.45 * (1 - smooth(ramp(d, -0.6, -0.1))) * smooth(ramp(t, 0, 0.4)) + 0.55 * smooth(ramp(d, 0.05, 0.3)) * (1 - smooth(ramp(d, 1.6, 2.0))) - 0.45 * smooth(ramp(t, 5.4, 5.9)) * (1 - ramp(t, 5.9, 6)) ,
      eyes: d > -1.6 && d < 0 ? "wow" : d >= 0 && d < 1.9 ? "happy" : "open", look: [0.5 * Math.sin((t / T) * Math.PI * 2), 0.4],
      arms: [0.2 + 2.3 * wind + 1.9 * after * Math.abs(Math.sin(ramp(d, 0.7, 1.4) * Math.PI)), 0.2 + 2.3 * wind + 1.9 * after * Math.abs(Math.sin(ramp(d, 0.7, 1.4) * Math.PI))], blink: Math.exp(-(((t - 0.9) / 0.06) ** 2)), lean: 0.25 * hit,
    });
  }
  return { stage, duration: T, update, still: 3.35 };
}
