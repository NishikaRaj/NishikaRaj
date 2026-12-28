// Nishika's NeuralQuest grid as a model, and the robot walking it. Used by the banner and by the NeuralQuest scene.
import { THREE, C, mat, box, cyl, ball, group, mix, clamp, smooth, ramp } from "./world.js";

export const quest = await (await fetch("data/neuralquest.json")).json();
const COLD = new THREE.Color(C.tile), HOT = new THREE.Color("#ffa63d");
const SNAPS = Object.keys(quest.rounds[0].values).map(Number);
quest.rounds.forEach((r) => (r.best = Math.max(...r.values[5000].flat(2))));

export class Maze {
  constructor({ x = 0, z = 0, height = 0.95 } = {}) {
    Object.assign(this, { x, z, height });
    this.root = group(box(5.7, height - 0.08, 5.7, C.slab, 0, 0, 0, 0.12));
    this.root.position.set(x, 0, z);
    this.tiles = [];
    const walls = new Set(quest.obstacles.map(String));
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 5; c++) {
        const [px, pz] = [c - 2, r - 2].map((v) => v * 1.06);
        if (walls.has(String([r, c]))) {
          const n = (r * 5 + c * 3) % 3;
          this.root.add(box(0.98, 0.42, 0.98, C.brick, px, height - 0.12, pz, 0.09));
          this.root.add(box([0.62, 0.8, 0.5][n], 0.3, [0.7, 0.5, 0.62][n], "#cf7f62", px + [0.08, -0.05, 0.14][n], height + 0.3, pz + [-0.1, 0.06, 0.1][n], 0.08));
          continue;
        }
        const m = mat(C.tile, { own: true, rough: 0.7 });
        m.emissive = new THREE.Color();
        const tile = box(0.98, 0.16, 0.98, m, px, height - 0.16, pz, 0.06);
        this.root.add(tile);
        this.tiles.push({ r, c, m, tile });
      }
    // what it has to fetch: a glowing core
    this.core = group(new THREE.Mesh(new THREE.OctahedronGeometry(0.17), mat("#7ff5e2", { glow: 3, own: true })));
    this.coreLight = new THREE.PointLight("#7ff5e2", 1.2, 2.2, 2);
    this.core.add(this.coreLight);
    // the way out
    const [ex, ez] = this.at(quest.exit), post = mat(C.cream, { rough: 0.6 });
    this.gate = group(box(0.1, 1.85, 0.1, post, 0, 0, -0.56, 0.03), box(0.1, 1.85, 0.1, post, 0, 0, 0.56, 0.03), box(0.16, 0.2, 1.32, C.coral, 0, 1.8, 0, 0.06));
    this.gate.position.set(ex - x + 0.6, height, ez - z);
    this.root.add(this.core, this.gate);
  }

  /** The middle of a cell on the ground plan: [x, z]. */
  at([r, c]) {
    return [this.x + (c - 2) * 1.06, this.z + (r - 2) * 1.06];
  }

  /** Lights each tile by how much the agent expects to earn from there, as learned by the given episode. */
  learn(round, episode, carrying = 0, strength = 1) {
    let k = SNAPS.findIndex((s) => s >= episode);
    if (k < 0) k = SNAPS.length - 1;
    const b = SNAPS[k], a = SNAPS[Math.max(0, k - 1)], f = a === b ? 1 : clamp((Math.log(episode) - Math.log(a)) / (Math.log(b) - Math.log(a)));
    const value = (n, r, c) => mix(round.values[n][0][r][c], round.values[n][1][r][c], carrying);
    for (const { r, c, m } of this.tiles) {
      const v = clamp(mix(value(a, r, c), value(b, r, c), f) / round.best) ** 1.6 * strength;
      m.color.copy(COLD).lerp(HOT, v * 0.85);
      m.emissive.copy(HOT).multiplyScalar(v * 0.55);
    }
  }

  /** The reward on its tile. drop: 1 is high above, 0 has landed. */
  showCore(cell, time, drop = 0, visible = true) {
    const [x, z] = this.at(cell);
    this.core.visible = visible;
    this.core.position.set(x - this.x, this.height + 0.42 + Math.sin(time) * 0.05 * (1 - drop) + drop * 4, z - this.z);
    this.core.rotation.y = time;
    this.core.scale.setScalar(1 + drop * 0.4);
    this.coreLight.intensity = visible ? 1.2 * (1 - drop) : 0;
  }
}

const turnOf = ([dr, dc]) => Math.atan2(dc, dr);
export function turnTo(a, b, k) {
  const d = ((((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return a + d * k;
}

/** Where the robot is during a list of recorded steps. u counts steps (2.5 = halfway through the third). */
export function walk(maze, steps, u, startTurn = 0) {
  const i = clamp(Math.floor(u), 0, steps.length - 1), f = clamp(u - i), s = steps[i];
  const from = maze.at(s.from), to = maze.at(s.to), bump = String(s.from) === String(s.to);
  const before = i ? turnOf(steps[i - 1].try) : startTurn;
  const p = { y: maze.height, turn: turnTo(before, turnOf(s.try), smooth(ramp(f, 0, 0.3))) };
  if (bump) {
    // tries a wall (or the edge): lunges, hits it, bounces back
    const hit = f < 0.42 ? smooth(ramp(f, 0.12, 0.42)) : 1 - smooth(ramp(f, 0.42, 0.85));
    p.x = from[0] + s.try[1] * hit * 0.24;
    p.z = from[1] + s.try[0] * hit * 0.24;
    p.squash = 1 - 0.24 * Math.exp(-(((f - 0.46) / 0.1) ** 2));
    p.lean = 0.25 * hit - 0.5 * Math.exp(-(((f - 0.6) / 0.13) ** 2));
    p.eyes = f > 0.42 ? "dizzy" : "open";
  } else {
    const k = smooth(ramp(f, 0.08, 0.92));
    p.x = mix(from[0], to[0], k);
    p.z = mix(from[1], to[1], k);
    p.y += Math.sin(Math.PI * k) * 0.2;
    p.squash = 1 + 0.12 * Math.sin(Math.PI * k) - 0.16 * Math.exp(-(((f - 0.97) / 0.07) ** 2)) - 0.1 * Math.exp(-((f / 0.07) ** 2));
    p.step = (i % 2) * 0.5 + k * 0.5;
    p.eyes = "open";
  }
  p.reward = steps.slice(0, i + (f > 0.6 ? 1 : 0)).reduce((a, b) => a + b.reward, 0);
  return p;
}
