// NeuralQuest: the maze up close. The bars behind it are her recorded rewards for the first 150 episodes.
import { THREE, C, mat, box, group, sign, patch, lampPost, fence, mix, ramp, smooth, easeOut, backOut } from "./world.js";
import { project, bushes, lawn } from "./project.js";
import { Maze, quest, walk, turnTo } from "./maze.js";

const T = 7, BARS = 50, PER = 3;
const TRY = [0.2, 2.1], TRAIN = [2.1, 3.5], RUN = [3.6, 5.6];

export default async function build({ content }) {
  const { stage, scene, pose } = project({
    rows: content.projects.neuralquest.title, width: 12.6, at: [-6.5, -3.7], look: [0.05, 0.95, -0.02], span: 16.4, accent: C.coral, near: "#4a7f73",
    far: ["#ffd0a0", "#ffbd8c", "#e9a184", "#ab8c88", "#5f8a86"], wall: "#8a4f2c", side: "#96603f", tints: ["#ffe2a0", "#ffc457", "#ffab35", "#fff0cd"],
  });
  const H = 0.6, maze = new Maze({ x: -4.3, z: 0.55, height: H }), round = quest.rounds[0];
  scene.add(maze.root);
  const found = round.trained.steps.findIndex((s) => s.reward === 10) + 0.7;

  // the reward curve
  const left = -0.55, right = 7.35, z = 1.2, pitch = (right - left - 0.4) / BARS;
  scene.add(box(right - left, 0.55, 1.5, C.slab, (left + right) / 2, 0, z, 0.08));
  scene.add(sign(content.projects.neuralquest.chart, { left: left + 0.25, right: right - 0.25, y: 0.17, z: z + 0.76, size: 0.27 }));
  const low = new THREE.Color("#c9553f"), high = new THREE.Color("#ffc04d");
  const bars = Array.from({ length: BARS }, (_, i) => {
    const mean = round.rewards.slice(i * PER, i * PER + PER).reduce((a, b) => a + b, 0) / PER, f = (mean + 50) / 104;
    const m = mat("#fff", { own: true, rough: 0.6 });
    m.color.copy(low).lerp(high, f);
    m.emissive.copy(m.color);
    m.emissiveIntensity = 0.35 + 0.35 * f;
    const b = box(pitch * 0.74, 1, 0.9, m, 0, 0, 0, 0.02);
    b.geometry = b.geometry.clone().translate(0, 0.5, 0);
    b.position.set(left + 0.2 + pitch * (i + 0.5), 0.52, z);
    scene.add(b);
    return { b, h: 0.05 + f * 1.75 };
  });
  bushes(scene, [[-7.9, -1.9, 1.1], [-8.0, 1.6, 0.9], [7.9, -1.0, 1.2], [8.1, 3.0, 0.9], [7.2, -4.4, 1.4], [-7.2, -6, 1.3], [0.4, -1.5, 0.8], [3.3, -1.7, 0.9], [6.3, -1.6, 0.8]]);
  scene.add(lampPost(-0.95, 2.7, 1.2, 3), lampPost(1.8, -1.2, 1.2, 3), lampPost(5.2, -1.2, 1.2, 3), fence(-0.4, 2.95, 3.2, 2.95), fence(4.2, 2.95, 7.6, 2.95));
  lawn(scene, [[-0.8, 2.2, 7.8, 3.6], [-0.8, -2.4, 7.8, 0.2], [-8.4, -2.6, -7.3, 3.4]], 8, 300);

  const [sx, sz] = maze.at(quest.start), start = { x: sx, y: H, z: sz };
  const end = walk(maze, round.attempt.steps, round.attempt.steps.length - 1e-6);
  function update(t) {
    const grown = ramp(t, 0.2, 3.5) * BARS, sink = smooth(ramp(t, 6.25, 6.95));
    bars.forEach(({ b, h }, i) => {
      const k = easeOut(ramp(grown, i * 0.98, i * 0.98 + 1.6)) * (1 - sink);
      b.visible = k > 0.01;
      b.scale.y = Math.max(0.001, h * k);
    });
    let p, episode = round.attempt.episode, carrying = 0, strength = 1, got = false;
    if (t < TRY[0]) p = start;
    else if (t < TRY[1]) p = walk(maze, round.attempt.steps, ramp(t, ...TRY) * round.attempt.steps.length);
    else if (t < TRAIN[1]) {
      const k = ramp(t, ...TRAIN), spin = ramp(k, 0.12, 0.95);
      episode = Math.round(5 * 1000 ** smooth(ramp(k, 0.08, 0.92)));
      p = k < 0.08 ? { ...end, eyes: "dizzy", size: 1 - easeOut(k / 0.08) } : { ...start, y: H + Math.abs(Math.sin(spin * Math.PI * 4)) * 0.1, size: backOut(ramp(k, 0.08, 0.2)), eyes: "load", spin: spin * 4, arms: [0.3, 0.3] };
    } else {
      episode = 5000;
      const n = round.trained.steps.length, u = ramp(t, ...RUN) * n;
      p = walk(maze, round.trained.steps, Math.min(u, n - 1e-6));
      got = u > found;
      carrying = smooth(ramp(u, found, found + 0.6));
      if (got) p.eyes = "happy";
      if (t > RUN[1]) {
        const k = ramp(t, RUN[1], 6.25), wave = 0.2 + 2.6 * Math.sin(Math.PI * k), out = ramp(t, 6.25, 6.45), back = ramp(t, 6.55, 6.9);
        const [ex, ez] = maze.at(quest.exit);
        p = back > 0 ? { ...start, size: backOut(back) } : { x: ex, y: H + Math.abs(Math.sin(Math.PI * 2 * k)) * 0.25, z: ez, turn: turnTo(0, 0.2, k), eyes: "happy", arms: [wave, wave], size: 1 - easeOut(out) };
      }
      strength = 1 - smooth(ramp(t, 6.1, 6.8));
      if (t > 6.85) episode = round.attempt.episode;
    }
    maze.learn(round, episode, episode === 5000 ? carrying : 0, t > 6.85 ? 1 : strength);
    maze.showCore(round.objective, (t / T) * Math.PI * 4, 0, !got || t > 6.6);
    pose({ ...p });
  }
  return { stage, duration: T, update, still: 5.9 };
}
