// Speech Emotion Recognition: a real recording travels to the robot, which holds up the emotion it heard.
// The eight columns are as tall as the share of clips her final model gets right for that emotion.
import { THREE, C, mat, box, cyl, ball, group, screen, sign, patch, lampPost, bench, mix, clamp, ramp, smooth, easeOut, backOut } from "./world.js";
import { project, bushes, lawn, table } from "./project.js";
import { turnTo } from "./maze.js";

const T = 6;
const FACES = {
  angry: (g) => { brow(g, 1); eyes(g); mouth(g, -1); },
  calm: (g) => { arcs(g, 1); mouth(g, 0.6); },
  disgust: (g) => { brow(g, 0.5); eyes(g, 0.6); wavy(g); },
  fearful: (g) => { brow(g, -1); eyes(g, 1.25); open(g, 0.6); },
  happy: (g) => { arcs(g, -1); mouth(g, 1.3); },
  neutral: (g) => { eyes(g); line(g, 62, 134, 130, 134); },
  sad: (g) => { brow(g, -0.8); eyes(g, 0.9); mouth(g, -0.9); },
  surprised: (g) => { eyes(g, 1.4); open(g, 1.1); },
};
const line = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); };
const brow = (g, k) => { line(g, 38, 50 - k * 10, 76, 50 + k * 10); line(g, 154, 50 - k * 10, 116, 50 + k * 10); };
const eyes = (g, s = 1) => [60, 132].forEach((x) => { g.beginPath(); g.ellipse(x, 82, 11 * s, 14 * s, 0, 0, 7); g.fill(); });
const arcs = (g, k) => [60, 132].forEach((x) => { g.beginPath(); g.arc(x, 82 - k * 8, 17, k > 0 ? 0.35 : Math.PI + 0.35, k > 0 ? Math.PI - 0.35 : -0.35); g.stroke(); });
const mouth = (g, k) => { g.beginPath(); g.moveTo(62, 134 - k * 8); g.quadraticCurveTo(96, 134 + k * 26, 130, 134 - k * 8); g.stroke(); };
const open = (g, s) => { g.beginPath(); g.ellipse(96, 138, 14 * s, 18 * s, 0, 0, 7); g.fill(); };
const wavy = (g) => { g.beginPath(); g.moveTo(60, 136); g.bezierCurveTo(76, 118, 92, 154, 132, 128); g.stroke(); };
function portrait(name, back, ink, glow) {
  const s = screen(192, 192, glow);
  s.draw((g) => {
    g.fillStyle = back;
    g.fillRect(0, 0, 192, 192);
    g.fillStyle = g.strokeStyle = ink;
    g.lineWidth = 12;
    g.lineCap = "round";
    FACES[name](g);
  });
  return s.material;
}

export default async function build({ content }) {
  const { stage, scene, robot, pose } = project({
    rows: content.projects.speech.title, width: [9.2, 6.7], at: [-7.3, -1.95], look: [-0.1, 1.1, -0.15], accent: C.coral, near: "#5a7480", rise: 1.05,
    far: ["#ffcbb0", "#ffb3a0", "#e8929a", "#a97f9c", "#657d92"], wall: "#8c3f45", side: "#9a5257", tints: ["#ffc7a8", "#ff8f73", "#ff7258", "#ffe3c4"], wash: "#ff9f86",
  });
  // the recording, 60 slices of a real voice clip
  const wave = (await table("waveform.csv")).slice(1).map((r) => Math.max(+r[1], +r[2])), N = 60, top = Math.max(...wave);
  const level = Array.from({ length: N }, (_, i) => Math.max(...wave.slice(Math.floor((i * wave.length) / N), Math.floor(((i + 1) * wave.length) / N))) / top);
  const x0 = -6.5, x1 = -1.05, z = 1.85, c0 = new THREE.Color("#ffd2a0"), c1 = new THREE.Color("#ff5f52");
  scene.add(box(x1 - x0 + 0.5, 0.16, 1.0, C.slab, (x0 + x1) / 2, 0, z, 0.07));
  const bars = level.map((v, i) => {
    const m = mat("#fff", { own: true, rough: 0.5 });
    m.color.copy(c0).lerp(c1, i / N);
    m.emissive.copy(m.color);
    const b = box(0.06, 1, 0.34, m, 0, 0, 0, 0.02);
    b.geometry = b.geometry.clone().translate(0, 0.5, 0);
    b.position.set(mix(x0, x1, (i + 0.5) / N), 0.15, z);
    scene.add(b);
    return { b, m, v };
  });
  // microphone
  const mic = group(cyl(0.3, 0.34, 0.08, C.ink), cyl(0.035, 0.035, 0.95, C.steel), ball(0.24, mat("#8c9aa3", { rough: 0.35, metal: 0.5 }), 0, 1.12, 0), cyl(0.245, 0.245, 0.07, C.coral, 0, 1.08, 0));
  mic.position.set(-7.15, 0, z);
  mic.scale.setScalar(1.15);
  scene.add(mic);
  // listening booth
  const booth = group(box(1.9, 0.14, 1.7, "#40566a", 0, 0, 0, 0.06), box(0.1, 2.3, 0.1, C.cream, -0.85, 0, -0.7, 0.03), box(0.1, 2.3, 0.1, C.cream, 0.85, 0, -0.7, 0.03), box(1.9, 0.14, 1.0, C.coral, 0, 2.3, -0.35, 0.06), box(1.62, 2.1, 0.05, "#35495c", 0, 0.14, -0.72, 0.02));
  for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) booth.add(box(0.26, 0.26, 0.06, (i + k) % 2 ? "#4b6277" : "#41576b", -0.62 + i * 0.31, 0.24 + k * 0.32, -0.68, 0.03));
  booth.position.set(0.4, 0, 1.55);
  const glow = new THREE.PointLight("#ffd0a0", 2.2, 2.8, 2);
  glow.position.set(0.4, 1.9, 1.9);
  scene.add(booth, glow);
  // eight emotions
  const rows = await table("confusion_matrix.csv"), names = rows[0].slice(1);
  const columns = names.map((name, i) => {
    const r = rows[i + 1].slice(1).map(Number), share = r[i] / r.reduce((a, b) => a + b, 0), h = share * 2.3;
    const x = 1.95 + i * 0.7, m = mat("#e39a80", { own: true, rough: 0.7 });
    const front = portrait(name, "#ffd9a8", "#4a2430", 0.75), block = box(0.6, 0.6, 0.6, m, 0, h, 0, 0.09);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), front);
    face.position.set(0, h + 0.3, 0.302);
    const g = group(box(0.6, h, 0.6, m, 0, 0, 0, 0.05), block, face);
    g.position.set(x, 0.14, 1.4);
    scene.add(g);
    return { g, m, front, name };
  });
  scene.add(box(5.8, 0.14, 1.2, C.slab, 1.95 + 3.5 * 0.7, 0, 1.4, 0.06));
  // the sign it holds up
  const placard = group(cyl(0.022, 0.022, 0.7, C.sand, 0, -0.1, 0), box(0.62, 0.62, 0.05, C.cream, 0, 0.55, 0, 0.05));
  const said = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), portrait("neutral", "#fff0d6", "#4a2430", 0.9));
  said.position.set(0, 0.86, 0.03);
  placard.add(said);
  scene.add(placard);

  bushes(scene, [[-8.1, -0.2, 1.0], [8.4, -0.6, 1.1], [3.6, -1.6, 1.1], [5.4, -2.6, 1.3], [7.3, -1.9, 1.0], [3.4, -4.4, 1.3], [7.6, -5.2, 1.5], [-3.5, -6.6, 1.4], [8.3, 3.1, 0.8]]);
  scene.add(lampPost(-5.2, 0.2, 1.3, 3), lampPost(-1.0, 0.2, 1.3, 3), lampPost(4.5, -0.6, 1.3, 3), bench(-3.2, 0.25), bench(6.2, -0.5));
  lawn(scene, [[-8, 2.6, 8, 3.7], [2.4, -3.4, 8.2, -0.6], [-7, -0.2, -1.4, 0.8]], 14, 320);

  function update(t) {
    const head = mix(-14, N + 14, ramp(t, 0.1, 2.5));
    bars.forEach(({ b, m, v }, i) => {
      const near = Math.exp(-(((i - head) / 11) ** 2)), live = 0.75 + 0.25 * Math.sin(i * 1.7 + (t / T) * Math.PI * 2 * 16);
      const h = 0.06 + v * 1.6 * near * live;
      b.scale.y = h;
      m.emissiveIntensity = 0.25 + near * 0.9;
    });
    const think = t > 1.5 && t < 3.0, up = backOut(ramp(t, 3.0, 3.35)) * (1 - smooth(ramp(t, 5.3, 5.6)));
    const pick = names.indexOf("neutral"), roll = Math.floor(ramp(t, 1.7, 3.0) * 13);
    columns.forEach(({ m, front, g }, i) => {
      const on = t >= 3.0 && t < 5.45 ? i === pick : think && t > 1.7 && (roll * 3) % 8 === i;
      m.emissive.set("#ff8a5c");
      m.emissiveIntensity = on ? 0.4 : 0;
      front.emissiveIntensity = on ? 1.25 : 0.75;
      g.position.y = 0.14 + (i === pick ? 0.22 * Math.sin(Math.PI * ramp(t, 3.0, 3.4)) : 0);
    });
    const nod = t < 1.5 ? 0.06 * Math.sin((t / 1.5) * Math.PI * 6) : 0;
    pose({
      x: 0.4, y: 0.14 + (up > 0 ? Math.sin(Math.PI * ramp(t, 3.0, 3.35)) * 0.2 : 0), z: 1.75,
      turn: t < 3.0 ? -0.35 : turnTo(-0.35, 0.1, smooth(ramp(t, 3.0, 3.3)) * (1 - smooth(ramp(t, 5.4, 5.8)))),
      eyes: think ? "load" : t >= 3.0 && t < 5.3 ? "happy" : "open", spin: ramp(t, 1.5, 3.0) * 4, nod, tilt: t < 1.5 ? 0.05 * Math.sin((t / 1.5) * Math.PI * 4) : 0,
      arms: [0.15 + 0.5 * up, 0.15 + 2.75 * up], blink: Math.exp(-(((t - 5.75) / 0.06) ** 2)),
    });
    placard.visible = up > 0.02;
    placard.position.set(0.92, 0.6 + up * 0.52, 2.0);
    placard.scale.setScalar(Math.max(0.001, up));
    placard.rotation.z = 0.06 * Math.sin((t - 3.0) * 6) * (1 - ramp(t, 3.4, 5.2));
  }
  return { stage, duration: T, update, still: 4.2 };
}
