// The banner. Three robots in turn learn the way through the maze, each with the reward somewhere else, then get a hard
// hat and ride off to work. Each round lasts 9 seconds, and the next robot starts while the last one is still riding.
import { THREE, C, Stage, mat, box, cyl, ball, group, screen, litWord, sign, ground, patch, tree, lampPost, house, grass, flowers, fence, bench, waterTank, aerial, vent, windowRobot, mix, ramp, smooth, easeOut, backOut } from "./world.js";
import { Robot } from "./robot.js";
import { Maze, quest, walk, turnTo } from "./maze.js";

const ROUND = 9, T = ROUND * quest.rounds.length;
// moments inside a round, in seconds
const DROP = [-0.5, 0], REWARD = [0.1, 0.5], TRY = [0.6, 2.5], TRAIN = [2.5, 4.0], RUN = [4.1, 7.0], HOP = [7.3, 7.65], RIDE = [7.65, 10.25], IN = [10.25, 10.7];
const FORGET = [7.7, 8.5], VAN_LEAVES = [1.9, 3.2], VAN_COMES = [10.5, 14];
const SIZE = 1.32;

export default async function build({ content, narrow }) {
  const stage = new Stage(
    narrow
      ? { width: 960, height: 500, look: [-0.25, 1.2, -0.7], span: 16.9, angle: -12, tilt: 31, blur: 0.02, area: 12, exposure: 1.42 }
      : { width: 1692, height: 793, look: [0.2, 1.15, -0.75], span: 17.7, angle: -12, tilt: 31, blur: 0.035, area: 12, exposure: 1.42 }
  );
  const { scene } = stage;
  ground(scene);

  // ------------------------------------------------------------ road and paths
  const ROAD = 5.0;
  scene.add(patch(40, 1.25, "#35626a", 0, ROAD), patch(40, 0.12, C.path, 0, ROAD - 0.72, 0.03), patch(9.2, 1.0, C.path, 2.9, 1.05, 0.01));
  for (let i = -10; i < 11; i++) if (i !== 1 && i !== 2) scene.add(patch(0.7, 0.09, "#c9c39a", i * 1.7, ROAD, 0.02));
  for (let i = 0; i < 6; i++) scene.add(patch(0.17, 1.05, "#d9d3b4", 1.9 + i * 0.32, ROAD, 0.02));

  // ------------------------------------------------------------ the name, as a row of lit buildings
  const name = litWord(content.name, { width: 15.4 });
  name.position.set(-7.55, 0.28, -4.9);
  scene.add(name, box(16.2, 0.3, 1.7, C.slab, 0.1, 0, -4.55, 0.08));
  for (let i = 0; i < 6; i++) {
    const wash = new THREE.PointLight("#ffbe6a", 4, 5, 2);
    wash.position.set(-6.6 + i * 2.7, 1.3, -3.2);
    scene.add(wash);
  }

  // ------------------------------------------------------------ maze and belt, with the line written on their fronts
  const H = 0.95, maze = new Maze({ x: -5, z: 0.2, height: H });
  scene.add(maze.root);
  const [exitX, beltZ] = maze.at(quest.exit);
  const x0 = -2.05, x1 = 5.75, beltLen = x1 - x0, mid = (x0 + x1) / 2;
  const belt = group(box(beltLen, 0.7, 1.0, C.slab, mid, 0, beltZ, 0.08), box(beltLen, 0.1, 0.08, C.amber, mid, H - 0.12, beltZ + 0.5, 0.03), box(beltLen, 0.1, 0.08, C.amber, mid, H - 0.12, beltZ - 0.5, 0.03));
  belt.add(box(beltLen - 0.05, 0.22, 0.9, C.ink, mid, H - 0.29, beltZ, 0.1));
  const GAP = 0.39, RIDDEN = 18 * GAP, ribs = [];
  for (let i = 0; i < Math.floor(beltLen / GAP); i++) {
    const rib = box(0.07, 0.03, 0.82, C.steel, 0, H - 0.085, beltZ, 0.012);
    ribs.push(rib);
    belt.add(rib);
  }
  scene.add(belt, sign(content.line[0], { left: -7.55, right: -2.4, y: 0.32, z: 0.2 + 2.86 }), sign(content.line[1], { left: -1.85, right: 5.6, y: 0.22, z: beltZ + 0.51 }));

  // ------------------------------------------------------------ score board: real episode numbers and rewards
  const board = screen(1080, 375, 1.5);
  const stand = group(box(3.25, 1.24, 0.14, C.ink, 0, 1.0, 0, 0.07), cyl(0.05, 0.05, 1.1, C.ink, -1.05, 0, 0), cyl(0.05, 0.05, 1.1, C.ink, 1.05, 0, 0));
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 1.083), board.material);
  pane.position.set(0, 1.62, 0.075);
  stand.add(pane);
  stand.position.set(-0.08, 0, -0.9);
  scene.add(stand);
  const drawBoard = (title, reward) =>
    board.draw((g, w, h) => {
      g.scale(1.5, 1.5);
      w /= 1.5;
      g.fillStyle = "#08161c";
      g.fillRect(0, 0, w, h);
      g.textBaseline = "middle";
      g.font = "500 54px Unbounded";
      g.fillStyle = "#8fb9b6";
      g.textAlign = "left";
      g.fillText(title[0], 34, 76);
      g.fillText("REWARD", 34, 176);
      g.textAlign = "right";
      g.font = "800 68px Unbounded";
      g.fillStyle = "#ffd58a";
      g.fillText(title[1], w - 34, 76);
      g.fillStyle = reward < 0 ? "#ff8a66" : "#7ff5d6";
      g.fillText(reward < 0 ? `\u2212${-reward}` : `${reward}`, w - 34, 176);
      g.setTransform(1, 0, 0, 1, 0, 0);
    });

  // ------------------------------------------------------------ hat machine over the belt
  const gateX = 1.95, arch = group(box(0.28, 3.4, 0.28, C.cream, 0, 0, -0.95, 0.08), box(0.5, 0.28, 1.6, C.coral, 0, 3.24, -0.36, 0.1), cyl(0.36, 0.52, 0.22, C.ink, 0, 3.04, 0.05), box(0.7, 0.14, 0.7, C.slab, 0, 0, -0.95, 0.05));
  arch.position.set(gateX, 0, beltZ);
  const archLight = new THREE.PointLight(C.lamp, 3, 3, 2);
  archLight.position.set(gateX, 2.95, beltZ);
  scene.add(arch, archLight);

  // ------------------------------------------------------------ the town
  const place = (h, x, z) => {
    h.position.set(x, 0, z);
    scene.add(h);
    return h;
  };
  place(house(1.15, 1.25, 1.1, "#4a7590", { seed: 3, rows: 2 }), 2.75, -0.7).add(vent(0.25, 1.32, -0.2), aerial(-0.35, 1.3, -0.3, 0.55));
  place(house(1.0, 1.75, 1.0, "#6d6390", { seed: 8, rows: 3 }), 4.15, -1.5).add(waterTank(0.1, 1.8, -0.1, 0.95));
  place(house(1.25, 1.15, 1.1, "#b0705c", { seed: 5, rows: 2 }), 5.45, -0.5).add(vent(-0.3, 1.22, 0.1), vent(0.15, 1.22, -0.25, 0.2));
  place(house(1.05, 2.5, 1.0, "#3f7f8c", { seed: 21, rows: 5 }), 7.3, -1.5).add(aerial(0.2, 2.55, 0, 0.8));
  place(house(1.1, 1.6, 1.1, "#7d6a9a", { seed: 13, rows: 3 }), 8.75, -0.6);
  place(house(1.2, 1.5, 1.1, "#52768f", { seed: 17, rows: 3 }), 9.6, -4.6).add(waterTank(-0.2, 1.55, 0, 0.9));
  place(house(1.2, 1.0, 1.1, "#8d6a7c", { seed: 29, rows: 2 }), 10.4, -2.6);
  // the workshop, where finished models start work
  const shop = group(box(2.1, 2.85, 2.0, "#4b7089", 0, 0, 0, 0.06), box(2.25, 0.14, 2.15, C.slab, 0, 2.85, 0, 0.05), box(0.36, 0.6, 0.36, C.brick, 0.55, 2.95, -0.4, 0.05), vent(-0.5, 2.98, 0.3, 0.4), vent(0.1, 2.98, 0.55, 0.26));
  const door = box(0.06, 1.66, 1.12, mat("#ffcf7d", { glow: 1.7, own: true }), -1.045, H - 0.02, 0, 0.02);
  door.castShadow = false;
  shop.add(door, box(0.12, 0.12, 1.36, C.amber, -1.06, H + 1.66, 0, 0.04), box(2.0, 0.42, 0.06, C.ink, 0, 2.28, 1.0, 0.03));
  shop.add(sign("PRODUCTION", { left: -0.9, right: 0.9, y: 2.4, z: 1.035, size: 0.24, weight: 800, color: "#ffd58a", glow: 1.7, center: true }));
  const shopWindows = [-0.5, 0.5].map((x) => {
    const w = box(0.66, 0.8, 0.05, mat(C.amber, { glow: 1.6, own: true }), x, 1.2, 1.0, 0.03);
    w.castShadow = false;
    shop.add(w, box(0.03, 0.8, 0.03, "#3c5a6e", x + 0.33, 1.2, 1.03, 0.01), box(0.78, 0.06, 0.14, C.sand, x, 1.12, 1.05, 0.02));
    return w;
  });
  shop.add(windowRobot(-0.58, 1.44, 1.035, 1.15), windowRobot(0.42, 1.44, 1.035, 1.15));
  shop.position.set(6.85, 0, beltZ);
  scene.add(shop);
  const doorLight = new THREE.PointLight(C.lamp, 3, 3.4, 2);
  doorLight.position.set(5.4, 2.0, beltZ);
  scene.add(doorLight);

  // ------------------------------------------------------------ green, benches, lamps
  for (const [x, z, s] of [[-8.6, -1.6, 1.3], [-8.7, 1.9, 1.05], [1.6, -2.2, 1.1], [3.35, 0.3, 0.75], [7.2, 0.35, 0.9], [-1.4, -2.3, 1.2], [9.3, 3.3, 1.2], [8.6, -3.6, 1.2], [-9.4, -4.6, 1.5], [6.2, -6.6, 1.3], [-3.5, -7.4, 1.4], [1.9, -7.2, 1.2], [-8.3, 3.6, 0.8], [5.5, -2.9, 1.1], [3.1, -2.7, 0.9], [-6.4, -7.9, 1.2], [-0.4, -8.2, 1.0], [8.4, -7.6, 1.5]]) scene.add(tree(x, z, s, (x * 7) % 2 > 0.6 ? C.leafLit : C.leaf));
  scene.add(lampPost(-8.0, 3.2, 1.3, 4), lampPost(1.05, 0.45, 1.3, 4), lampPost(4.6, 0.75, 1.3, 4), lampPost(8.3, 3.5, 1.3, 4));
  scene.add(bench(0.1, 0.35), bench(4.0, 0.42), bench(3.6, 3.55), fence(-1.9, 3.75, 1.6, 3.75), fence(-9.4, 3.95, -7.6, 3.95), fence(0.6, -2.9, 3.6, -2.9));
  const lawns = [[-1.9, 3.0, 5.6, 4.1], [-1.9, -3.3, 1.7, -1.3], [-1.9, -0.6, 1.4, 0.5], [2.0, -3.4, 8.0, -2.3], [-9.6, -3.4, -8.1, 3.6], [5.9, 3.4, 9.6, 4.1], [-7, -9, 9, -6]];
  scene.add(grass(420, lawns, { seed: 5 }), flowers(110, lawns.slice(0, 6), { seed: 9 }));
  for (const [x, z, s] of [[-1.55, 3.4, 1], [2.3, 3.35, 0.8], [5.2, 3.6, 0.9], [0.3, -2.1, 0.9]]) {
    const bush = group(ball(0.2 * s, C.leaf, 0, 0.13, 0), ball(0.15 * s, C.leafLit, 0.17, 0.1, 0.06), ball(0.13 * s, C.leaf, -0.16, 0.09, 0.05));
    bush.position.set(x, 0, z);
    scene.add(bush);
  }

  // ------------------------------------------------------------ the van that takes finished models to their job
  const van = group(box(1.15, 0.62, 0.72, C.cream, -0.12, 0.16, 0, 0.1), box(0.5, 0.42, 0.7, C.coral, 0.66, 0.16, 0, 0.1), box(0.24, 0.2, 0.6, mat("#1c3b47", { rough: 0.3 }), 0.68, 0.55, 0, 0.08), box(1.2, 0.09, 0.74, C.coral, -0.12, 0.26, 0, 0.03));
  for (const [x, z] of [[-0.42, 0.33], [0.56, 0.33], [-0.42, -0.33], [0.56, -0.33]]) {
    const w = cyl(0.15, 0.15, 0.1, C.ink, 0, 0, 0, 24);
    w.position.set(x, 0.15, z);
    w.rotation.x = Math.PI / 2;
    van.add(w);
  }
  for (const z of [-0.22, 0.22]) {
    const b = ball(0.055, mat("#fff0c4", { glow: 6 }), 0.92, 0.34, z);
    b.castShadow = false;
    van.add(b);
  }
  const beam = new THREE.PointLight("#ffe2a6", 3, 3, 2);
  beam.position.set(1.4, 0.35, 0);
  van.add(beam);
  van.scale.setScalar(1.15);
  scene.add(van);

  // ------------------------------------------------------------ actors
  const robots = quest.rounds.map(() => new Robot());
  scene.add(...robots.map((r) => r.root));
  const cloud = (n, r, color) =>
    Array.from({ length: n }, () => {
      const p = ball(r, mat(color, { own: true }));
      p.material.transparent = true;
      p.castShadow = false;
      scene.add(p);
      return p;
    });
  const puffs = cloud(7, 0.12, "#cfe0dc"), smoke = cloud(4, 0.16, "#9db7b8");
  const puff = (x, y, z, k) =>
    k > 0 &&
    k < 1 &&
    puffs.forEach((p, i) => {
      const a = (i / puffs.length) * Math.PI * 2;
      p.visible = true;
      p.position.set(x + Math.cos(a) * 0.6 * easeOut(k), y + 0.08 + k * 0.12, z + Math.sin(a) * 0.6 * easeOut(k));
      p.scale.setScalar(0.4 + k);
      p.material.opacity = (1 - k) * 0.7;
    });
  const [sx, sz] = maze.at(quest.start), [ex, ez] = maze.at(quest.exit);
  const peak = (x, at, wide) => Math.exp(-(((x - at) / wide) ** 2));

  /** One robot at s seconds into its round. */
  function act(round, s) {
    if (s < DROP[0] || s > IN[1]) return { size: 0 };
    const { attempt, trained } = round, start = { x: sx, y: H, z: sz };
    if (s < REWARD[1] + 0.1) {
      const k = ramp(s, ...DROP), up = (1 - ramp(s, 0, 0.35)) * 1.8;
      const watching = s > REWARD[0] ? [0.5, -0.5] : [0, 0];
      return { ...start, y: H + (1 - k * k) * 4.2, squash: 1 + (k < 1 ? 0.25 * k : 0) - 0.34 * peak(s, 0.03, 0.07), eyes: s < 0.12 ? "wow" : "open", look: watching, arms: [0.15 + up, 0.15 + up] };
    }
    if (s < TRY[1]) return walk(maze, attempt.steps, ramp(s, ...TRY) * attempt.steps.length);
    if (s < TRAIN[1]) {
      const k = ramp(s, ...TRAIN), end = walk(maze, attempt.steps, attempt.steps.length - 1e-6);
      if (k < 0.08) return { ...end, eyes: "dizzy", size: 1 - easeOut(k / 0.08) };
      const spin = ramp(k, 0.12, 0.95);
      return { ...start, y: H + Math.abs(Math.sin(spin * Math.PI * 4)) * 0.1, size: backOut(ramp(k, 0.08, 0.2)), eyes: "load", spin: spin * 4, arms: [0.3, 0.3], bulb: 0.6 + 0.6 * Math.sin(spin * 25) };
    }
    if (s < RUN[0]) return { ...start, eyes: "wow" };
    if (s < RUN[1]) {
      const n = trained.steps.length, u = ramp(s, ...RUN) * n, p = walk(maze, trained.steps, Math.min(u, n - 1e-6));
      return u > round.found ? { ...p, eyes: "happy" } : p;
    }
    if (s < HOP[1]) {
      const cheer = ramp(s, RUN[1], HOP[0]), hop = ramp(s, ...HOP), wave = 0.2 + 2.6 * Math.sin(Math.PI * cheer);
      return { x: mix(ex, x0 + 0.45, smooth(hop)), y: H + Math.sin(Math.PI * cheer) * 0.3 + Math.sin(Math.PI * hop) * 0.14, z: ez, turn: turnTo(0, Math.PI / 2, smooth(ramp(cheer, 0.3, 1))), eyes: "happy", arms: [wave, wave], squash: 1 + 0.12 * Math.sin(Math.PI * cheer) + 0.1 * Math.sin(Math.PI * hop) };
    }
    const k = ramp(s, ...RIDE), under = (gateX - x0 - 0.45) / RIDDEN, fall = ramp(k, under - 0.035, under + 0.055), on = k > under - 0.035, go = ramp(s, ...IN);
    const wave = smooth(ramp(k, under + 0.12, under + 0.18)) * (1 - smooth(ramp(k, 0.86, 0.94))), watching = on && fall < 1;
    return {
      x: x0 + 0.45 + RIDDEN * k + smooth(go) * 0.45, y: H - 0.05 + Math.sin(Math.PI * go) * 0.12, z: beltZ,
      turn: turnTo(Math.PI / 2, -0.1, smooth(ramp(k, 0.02, 0.12)) * (1 - smooth(ramp(k, 0.88, 0.98)))),
      squash: 1 - 0.2 * peak(k, under + 0.065, 0.028), eyes: watching ? "wow" : "happy", look: watching ? [0, -0.8] : [0, 0],
      hat: on ? 1 : null, hatDrop: (1 - fall * fall) * 0.45, arms: [0.15, 0.15 + wave * (2.5 + 0.35 * Math.sin(s * 16))],
      size: go >= 0.98 ? 0 : 1 - smooth(ramp(go, 0.35, 1)) * 0.75, step: go > 0 ? go : null,
    };
  }
  quest.rounds.forEach((r) => (r.found = r.trained.steps.findIndex((s) => s.reward === 10) + 0.7));

  function update(t) {
    const calm = Math.floor(t * 10 + 1e-6) / 10; // smoke and sparkle move at 10 pictures a second, which saves a lot of file
    const n = Math.floor(t / ROUND) % quest.rounds.length, s = t - n * ROUND, round = quest.rounds[n];
    puffs.forEach((p) => (p.visible = false));

    // the robots: this round's, and the previous one still riding to work
    let riding = 0, arrive = 0;
    robots.forEach((robot, i) => {
      const local = ((t - i * ROUND + 1 + T) % T) - 1, pose = act(quest.rounds[i], local);
      const blink = Math.exp(-((((calm % 2.9) - 1.4) / 0.08) ** 2));
      robot.pose({ blink: (pose.eyes ?? "open") === "open" ? blink : 0, ...pose, size: (pose.size ?? 1) * SIZE });
      if (local > RIDE[0] && local < RIDE[1]) riding = ramp(local, ...RIDE);
      arrive += peak(local, IN[1] - 0.15, 0.35);
      puff(sx, H, sz, ramp(local, 0, 0.35));
      if (local > TRAIN[0] && local < TRAIN[1]) puff(...["x", "y", "z"].map((a) => walk(maze, quest.rounds[i].attempt.steps, quest.rounds[i].attempt.steps.length - 1e-6)[a]), ramp(local, TRAIN[0], TRAIN[0] + 0.35));
    });
    ribs.forEach((rib, i) => (rib.position.x = x0 + 0.08 + ((i * GAP + riding * RIDDEN) % (ribs.length * GAP))));

    // the board and the floor
    let title = ["EPISODE", String(round.attempt.episode)], reward = 0, episode = round.attempt.episode, strength = 1, carrying = 0, found = false;
    if (s >= TRY[0] && s < TRY[1]) reward = walk(maze, round.attempt.steps, ramp(s, ...TRY) * round.attempt.steps.length).reward;
    else if (s >= TRAIN[0] && s < TRAIN[1]) {
      const first = round.attempt.episode, k = smooth(ramp(Math.floor(ramp(s, ...TRAIN) * 24) / 24, 0.08, 0.92));
      episode = Math.round(first * (5000 / first) ** k);
      title = ["EPISODE", episode.toLocaleString("en-US")];
      reward = round.rewards[episode - 1];
    } else if (s >= TRAIN[1]) {
      episode = 5000;
      title = ["TRAINED", ""];
      const u = ramp(s, ...RUN) * round.trained.steps.length;
      found = u > round.found;
      carrying = smooth(ramp(u, round.found, round.found + 0.6));
      reward = s < RUN[0] ? 0 : s >= RUN[1] ? round.trained.reward : walk(maze, round.trained.steps, Math.min(u, round.trained.steps.length - 1e-6)).reward;
      strength = 1 - smooth(ramp(s, ...FORGET));
    }
    maze.learn(round, episode, carrying, strength * (episode < 100 ? smooth(ramp(s, 0.2, 0.7)) : 1));
    maze.showCore(round.objective, (calm / T) * Math.PI * 2 * 12, 1 - easeOut(ramp(s, ...REWARD)), !found && s > REWARD[0]);
    drawBoard(title, reward);

    // the van, the workshop, the chimney
    const vx = t > VAN_LEAVES[0] && t < 7 ? mix(6.6, 13.5, ramp(t, ...VAN_LEAVES) ** 2) : t >= 7 && t < VAN_COMES[1] ? mix(-13, 6.6, easeOut(ramp(t, ...VAN_COMES))) : 6.6;
    van.position.set(vx, Math.abs(Math.sin(vx * 5)) * 0.012, 4.75);
    van.visible = Math.abs(vx) < 12.9;
    beam.intensity = van.visible ? 3 : 0;
    arrive = Math.min(1, arrive);
    door.material.emissiveIntensity = 1.5 + arrive * 1.6;
    shopWindows.forEach((w) => (w.material.emissiveIntensity = 1.2 + arrive * 1.2));
    smoke.forEach((p, i) => {
      const k = ((calm / T) * 8 + i / 4) % 1;
      p.position.set(7.4 + k * 0.5 + Math.sin(k * 5 + i) * 0.05, 3.6 + k * 1.2, beltZ - 0.4);
      p.scale.setScalar(0.5 + k * 1.2);
      p.material.opacity = Math.sin(Math.PI * k) * 0.35;
    });
  }
  return { stage, duration: T, update, still: 9.75 };
}
