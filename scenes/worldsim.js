// WorldSim: her real network, one reservoir and four junctions in a ring. Junction 3 springs a leak and the robot finds it.
import { THREE, C, mat, box, cyl, ball, group, screen, sign, patch, house, lampPost, bench, waterTank, aerial, vent, mix, ramp, smooth, easeOut } from "./world.js";
import { project, stroll, bushes, lawn } from "./project.js";
import { turnTo } from "./maze.js";

const T = 6.5;
const J = { R1: [-6.1, 1.0], J1: [-3.3, 1.0], J2: [-0.2, -0.95], J3: [-0.2, 2.75], J4: [3.4, 0.9] };
// pipes as in her src/simulation/build_network.py, bent along the streets
const PIPES = [[J.R1, J.J1], [J.J1, [-3.3, -0.95], J.J2], [J.J1, [-3.3, 2.75], J.J3], [J.J2, [3.4, -0.95], J.J4], [J.J3, [3.4, 2.75], J.J4]];

export default async function build({ content }) {
  const { stage, scene, pose } = project({
    rows: content.projects.worldsim.title, width: 10.6, at: [-7.35, -2.75], look: [0, 1.0, -0.1], accent: "#4aa8e0", near: "#3a7484",
    far: ["#ffd2b4", "#f9bbaa", "#cc9db2", "#8493b8", "#4c8298"], wall: "#23507c", side: "#3a6a94", tints: ["#d9f1ff", "#9bd8ff", "#6cc0f7", "#fff1cf"], wash: "#8fd0ff",
  });
  // streets with the pipes laid open in them
  const water = mat("#8af0ff", { glow: 2.2 }), pipe = mat("#2c5f7e", { rough: 0.45 });
  const drops = [];
  for (const path of PIPES)
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), across = a[1] === b[1];
      const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      scene.add(patch(across ? len + 0.8 : 0.8, across ? 0.8 : len + 0.8, "#2b5361", cx, cz, 0.02));
      const tube = cyl(0.17, 0.17, len, pipe, 0, 0, 0, 24);
      tube.position.set(cx, 0.13, cz);
      tube.rotation.set(across ? 0 : Math.PI / 2, 0, across ? Math.PI / 2 : 0);
      scene.add(tube);
      const n = Math.max(2, Math.round(len / 0.52));
      for (let k = 0; k < n; k++) {
        const d = box(across ? 0.24 : 0.09, 0.05, across ? 0.09 : 0.24, water, 0, 0, 0, 0.024);
        d.castShadow = false;
        scene.add(d);
        drops.push({ d, a, b, k, n });
      }
    }
  // junctions
  const lamps = {};
  for (const [name, [x, z]] of Object.entries(J)) {
    if (name === "R1") continue;
    const m = mat("#7ff5e2", { glow: 2.4, own: true });
    const cap = cyl(0.14, 0.14, 0.09, m, 0, 0.42, 0);
    cap.castShadow = false;
    const post = group(cyl(0.3, 0.32, 0.3, C.steel), cyl(0.2, 0.22, 0.12, C.ink, 0, 0.3, 0), cap);
    post.position.set(x, 0, z);
    scene.add(post, sign(name, { left: x + { J1: -1.0, J2: 0.32, J3: -1.05, J4: 0.36 }[name], right: x + 1.1, y: { J1: 0.4, J2: 0.4, J3: 0.36, J4: 0.33 }[name], z: z + { J1: -0.3, J2: 0.1, J3: 0.35, J4: -0.1 }[name], size: 0.27, weight: 800, color: "#d9f4ff", glow: 1.3 }));
    lamps[name] = m;
  }
  // the reservoir
  const tank = group(cyl(1.02, 1.08, 1.0, "#5a7f98", 0, 0, 0, 48), cyl(0.92, 0.92, 0.03, mat("#6fdcf5", { glow: 0.9, rough: 0.2 }), 0, 0.99, 0, 48), cyl(1.1, 1.1, 0.09, C.cream, 0, 0.93, 0, 48));
  tank.children[2].scale.set(1, 1, 1);
  tank.children[1].position.y = 1.04;
  tank.position.set(J.R1[0], 0, J.R1[1]);
  scene.add(tank);

  const place = (h, x, z) => (h.position.set(x, 0, z), scene.add(h), h);
  place(house(0.95, 1.2, 0.9, "#4f7fa0", { seed: 3, rows: 2 }), -2.3, 0.3).add(vent(0.2, 1.27, 0));
  place(house(0.9, 1.55, 0.85, "#6d6aa0", { seed: 9, rows: 3 }), -1.2, 0.35).add(aerial(0.1, 1.6, 0));
  place(house(1.0, 1.0, 0.9, "#b0705c", { seed: 6, rows: 2 }), 1.05, 0.3);
  place(house(0.95, 1.45, 0.9, "#3f7f8c", { seed: 4, rows: 3 }), 2.25, 0.25).add(waterTank(0, 1.5, 0, 0.75));
  place(house(1.1, 2.3, 1.0, "#52768f", { seed: 17, rows: 4 }), 4.85, -1.5).add(aerial(0.2, 2.36, 0, 0.7));
  place(house(1.0, 1.5, 0.95, "#7d6a9a", { seed: 13, rows: 3 }), 6.3, -1.1);
  place(house(1.15, 1.8, 1.0, "#4a7590", { seed: 25, rows: 3 }), 7.7, -1.9).add(waterTank(-0.1, 1.86, 0, 0.8));
  place(house(1.1, 1.1, 0.95, "#a86a62", { seed: 31, rows: 2 }), 5.2, 0.55);
  place(house(1.0, 1.4, 0.95, "#4f7fa0", { seed: 37, rows: 3 }), 7.9, 0.4);
  bushes(scene, [[-7.9, -0.7, 1.1], [-4.5, -0.6, 0.9], [-7.7, 3.2, 1.0], [6.6, 0.4, 0.8], [4.4, 3.6, 0.8], [8.3, 2.7, 1.1], [4.2, -3.6, 1.3], [6.6, -4.4, 1.5], [-5.4, -5.6, 1.4], [1.2, -5.9, 1.2]]);
  scene.add(lampPost(-4.6, 2.2, 1.2, 3), lampPost(1.4, -0.35, 1.2, 3), lampPost(4.3, 1.9, 1.2, 3), bench(-1.9, 1.55));
  lawn(scene, [[-2.7, 1.1, 2.8, 2.2], [-8, 2.2, -4, 3.9], [4.2, 1.4, 8.2, 3.9], [3.5, -5, 8, -3]], 4, 240);

  // the operator's board
  const board = screen(660, 330, 1.5), stand = group(box(2.1, 1.12, 0.12, C.ink, 0, 0.75, 0, 0.06), cyl(0.05, 0.05, 0.8, C.ink, -0.7, 0, 0), cyl(0.05, 0.05, 0.8, C.ink, 0.7, 0, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.99), board.material);
  face.position.set(0, 1.31, 0.065);
  stand.add(face);
  stand.position.set(6.3, 0, 2.2);
  scene.add(stand);

  // the leak
  const [lx, lz] = J.J3;
  const spray = Array.from({ length: 22 }, (_, i) => {
    const d = ball(0.05, mat("#b9f6ff", { glow: 1.1 }));
    d.castShadow = false;
    scene.add(d);
    const a = i * 2.4;
    return { d, a, r: 0.45 + ((i * 7) % 5) * 0.12, h: 0.8 + ((i * 3) % 4) * 0.16, off: (i * 0.618) % 1 };
  });
  const puddle = cyl(1, 1, 0.012, mat("#5fc6e0", { rough: 0.15 }), lx, 0.03, lz + 0.1, 48);
  puddle.castShadow = false;
  const rings = [0, 1].map(() => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 64), mat("#ff8a66", { glow: 2.4, own: true }));
    r.rotation.x = Math.PI / 2;
    r.material.transparent = true;
    r.position.set(lx, 0.09, lz);
    scene.add(r);
    return r;
  });
  scene.add(puddle);

  const HOME = [2.55, 1.75], WORK = [0.8, 1.95];
  function update(t) {
    drops.forEach(({ d, a, b, k, n }) => {
      const f = (k + ((t / T) * 9) % 1) / n;
      d.position.set(mix(a[0], b[0], f), 0.305, mix(a[1], b[1], f));
    });
    const flow = smooth(ramp(t, 0.7, 1.0)) * (1 - smooth(ramp(t, 3.7, 4.0))), found = t > 2.75 && t < 4.0, leaking = t > 0.8 && t < 3.95;
    spray.forEach(({ d, a, r, h, off }) => {
      const k = ((t / T) * 10 + off) % 1;
      d.visible = flow > 0.02;
      d.position.set(lx + Math.cos(a) * r * k, 0.42 + 4 * h * flow * k * (1 - k), lz + Math.sin(a) * r * k * 0.8);
      d.scale.setScalar(flow * (1.1 - k * 0.5));
    });
    const wet = smooth(ramp(t, 0.9, 2.6)) * (1 - smooth(ramp(t, 4.2, 6.0)));
    puddle.visible = wet > 0.01;
    puddle.scale.set(0.95 * wet + 0.001, 1, 0.62 * wet + 0.001);
    lamps.J3.color.set(leaking ? "#ff6a4a" : "#7ff5e2");
    lamps.J3.emissive.set(leaking ? "#ff6a4a" : "#7ff5e2");
    lamps.J3.emissiveIntensity = leaking ? 2.2 + 1.8 * Math.sin(t * 12) : 2.4;
    rings.forEach((r, i) => {
      const k = ramp(t, 2.75 + i * 0.35, 3.65 + i * 0.35);
      r.visible = k > 0 && k < 1;
      r.scale.setScalar(0.3 + easeOut(k) * 1.5);
      r.material.opacity = 1 - k;
    });
    let p;
    if (t < 1.1) p = { x: HOME[0], z: HOME[1], turn: -0.1 - 0.7 * smooth(ramp(t, 0.85, 1.1)), eyes: t > 0.9 ? "wow" : "open", blink: Math.exp(-(((t - 0.4) / 0.06) ** 2)) };
    else if (t < 2.7) p = { ...stroll(HOME, WORK, ramp(t, 1.1, 2.7), 6), eyes: "open" };
    else if (t < 3.5) p = { x: WORK[0], z: WORK[1], turn: -0.75, eyes: "wow", arms: [0.2 + 1.5 * smooth(ramp(t, 2.75, 3.0)), 0.2], lean: 0.1, look: [0.1, 0.5] };
    else if (t < 4.0) {
      const k = ramp(t, 3.5, 4.0);
      p = { x: WORK[0] - 0.2 * Math.sin(Math.PI * k), y: Math.sin(Math.PI * k) * 0.45, z: WORK[1], turn: -0.75, eyes: "shut", arms: [2.4 * (1 - k), 2.4 * (1 - k)], squash: 1 + 0.12 * Math.sin(Math.PI * k) };
    } else if (t < 4.75) p = { x: WORK[0], z: WORK[1], turn: turnTo(-0.75, 0, smooth(ramp(t, 4.0, 4.25))), eyes: "happy", arms: [0.2, 0.2 + 2.6 * Math.sin(Math.PI * ramp(t, 4.05, 4.75))], squash: 1 - 0.16 * Math.exp(-(((t - 4.02) / 0.07) ** 2)) };
    else if (t < 6.25) p = { ...stroll(WORK, HOME, ramp(t, 4.75, 6.25), 6), eyes: "happy" };
    else p = { x: HOME[0], z: HOME[1], turn: turnTo(Math.PI / 2 + 0.1, -0.1, smooth(ramp(t, 6.25, 6.5))), eyes: "open" };
    pose({ hat: 1, ...p });
    board.draw((g, w, h) => {
      g.fillStyle = "#08161c";
      g.fillRect(0, 0, w, h);
      g.textBaseline = "middle";
      g.font = "500 58px Unbounded";
      g.fillStyle = "#8fb9c6";
      g.fillText(found ? "LEAK AT" : leaking ? "PRESSURE" : "NETWORK", 40, 100);
      g.font = "800 96px Unbounded";
      g.fillStyle = leaking ? "#ff8a66" : "#7ff5d6";
      g.fillText(found ? "J3" : leaking ? "LOW" : "OK", 40, 218);
    });
  }
  return { stage, duration: T, update, still: 3.2 };
}
