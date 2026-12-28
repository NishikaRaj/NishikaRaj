// AgriFeed: the feed is scanned before the cow gets it. The robot takes out the mouldy patch, and dinner is served.
import { THREE, C, mat, box, cyl, ball, group, patch, lampPost, fence, rng, mix, ramp, smooth, easeOut } from "./world.js";
import { project, bushes, lawn } from "./project.js";

const T = 6.5;

function cow() {
  const hide = mat("#fbf1e0", { rough: 0.7 }), dark = mat("#4a3640", { rough: 0.7 }), pink = mat("#f0a79c", { rough: 0.6 });
  const g = group(box(1.5, 0.86, 0.8, hide, 0, 0.62, 0, 0.26));
  for (const [x, y, z, w, h, d] of [[0.28, 1.0, 0.18, 0.62, 0.42, 0.5], [-0.42, 0.85, 0.24, 0.42, 0.36, 0.38], [0.5, 0.78, -0.2, 0.4, 0.5, 0.46], [-0.15, 1.12, -0.16, 0.5, 0.4, 0.44]]) g.add(box(w, h, d, dark, x, y - h / 2 + 0.12, z, 0.16));
  for (const [x, z] of [[-0.5, 0.22], [0.5, 0.22], [-0.5, -0.22], [0.5, -0.22]]) g.add(box(0.2, 0.6, 0.2, hide, x, 0.1, z, 0.07), box(0.21, 0.13, 0.21, dark, x, 0, z, 0.05));
  g.add(ball(0.17, pink, 0.36, 0.6, 0));
  const tail = group(box(0.05, 0.6, 0.05, hide, 0, -0.6, 0, 0.02), ball(0.075, dark, 0, -0.62, 0));
  tail.position.set(0.76, 1.32, 0);
  // the head hangs on the neck, so it can go down to the trough. It looks along -x.
  const head = group(box(0.46, 0.5, 0.5, hide, -0.24, -0.16, 0, 0.17), box(0.26, 0.28, 0.44, pink, -0.48, -0.2, 0, 0.12), box(0.24, 0.3, 0.2, dark, -0.2, 0.05, 0.16, 0.09));
  for (const s of [-1, 1]) head.add(box(0.1, 0.13, 0.26, s > 0 ? dark : hide, -0.08, 0.12, s * 0.34, 0.05), cyl(0.012, 0.045, 0.17, C.sand, -0.13, 0.33, s * 0.15, 16), ball(0.036, dark, -0.45, 0.13, s * 0.17), ball(0.022, dark, -0.61, -0.04, s * 0.09));
  head.position.set(-0.72, 1.22, 0);
  g.add(tail, head);
  return { g, head, tail };
}

export default async function build({ content }) {
  const { stage, scene, pose } = project({
    rows: content.projects.agrifeed.title, width: 9.4, at: [-7.2, -2.55], look: [0, 1.0, -0.1], accent: "#7bb242", near: "#5a8f4e",
    far: ["#ffe0a4", "#ffcf93", "#dfb288", "#a9a57e", "#6f9660"], wall: "#476b26", side: "#5b7f36", tints: ["#f3ffc4", "#cdec7a", "#a9d64f", "#fff4c8"], wash: "#d6f08a",
  });
  // barn and silo
  const barn = group(box(2.6, 1.6, 2.0, "#b5563f", 0, 0, 0, 0.05));
  const roof = new THREE.Shape([[-1.48, 0], [1.48, 0], [0.95, 0.72], [0, 1.08], [-0.95, 0.72]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, { depth: 2.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), mat("#5c3a44"));
  cap.position.set(0, 1.58, -1.1);
  cap.castShadow = cap.receiveShadow = true;
  const warm = mat("#ffcf7d", { glow: 1.5 });
  barn.add(cap, box(0.95, 1.1, 0.05, warm, 0, 0.02, 1.0, 0.02), box(1.12, 0.09, 0.09, C.cream, 0, 1.12, 1.02, 0.02), box(0.09, 1.16, 0.09, C.cream, -0.53, 0, 1.02, 0.02), box(0.09, 1.16, 0.09, C.cream, 0.53, 0, 1.02, 0.02), box(0.4, 0.4, 0.08, warm, 0, 1.86, 1.12, 0.03), box(0.5, 0.06, 0.1, C.cream, 0, 1.82, 1.14, 0.02));
  barn.position.set(4.7, 0, -1.7);
  barn.scale.setScalar(0.84);
  const silo = group(cyl(0.62, 0.62, 2.7, "#9fb0ad", 0, 0, 0, 40), new THREE.Mesh(new THREE.SphereGeometry(0.63, 40, 16, 0, 7, 0, Math.PI / 2), mat("#6d8792")));
  silo.children[1].position.y = 2.7;
  silo.children[1].castShadow = true;
  for (let i = 1; i < 5; i++) silo.add(cyl(0.64, 0.64, 0.04, "#7f9290", 0, i * 0.54, 0, 40));
  silo.position.set(6.75, 0, -1.9);
  silo.scale.setScalar(0.8);
  const doorLight = new THREE.PointLight(C.lamp, 3, 3.4, 2);
  doorLight.position.set(4.7, 0.9, -0.3);
  scene.add(barn, silo, doorLight);
  // trough with feed
  const tx = 0.35, tz = 1.75, L = 3.5;
  scene.add(box(L, 0.4, 0.95, "#8a5f45", tx, 0.16, tz, 0.06), box(L - 0.16, 0.06, 0.78, "#5a3d30", tx, 0.52, tz, 0.02));
  for (const s of [-1, 1]) scene.add(box(0.14, 0.3, 0.8, C.ink, tx + s * (L / 2 - 0.35), 0, tz, 0.04));
  const random = rng(6), feed = new THREE.InstancedMesh(box(0.2, 0.05, 0.05, C.leaf, 0, 0, 0, 0.02).geometry, new THREE.MeshStandardMaterial({ roughness: 0.85 }), 620), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 620; i++) {
    const u = random() * 2 - 1, v = random() * 2 - 1;
    o.position.set(tx + u * (L / 2 - 0.2), 0.54 + 0.2 * (1 - v * v) * random(), tz + v * 0.36);
    o.rotation.set(random() - 0.5, random() * 3.2, random() - 0.5);
    o.updateMatrix();
    feed.setMatrixAt(i, o.matrix);
    feed.setColorAt(i, c.set(["#8fae45", "#a9c25a", "#c6b45a", "#74963c", "#d3c274"][Math.floor(random() * 5)]));
  }
  feed.castShadow = feed.receiveShadow = true;
  feed.frustumCulled = false;
  scene.add(feed);
  // the bad patch and the frame around it
  const mould = group();
  for (let i = 0; i < 16; i++) mould.add(ball(0.07 + random() * 0.06, ["#5f6f78", "#4b5a66", "#7b8a8f"][i % 3], (random() - 0.5) * 0.42, (random() - 0.5) * 0.1, (random() - 0.5) * 0.36));
  const bx = -0.35, by = 0.78;
  scene.add(mould);
  const mark = mat("#ff7558", { glow: 2.2, own: true }), frame = group();
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) frame.add(box(0.2, 0.035, 0.035, mark, sx * 0.31, 0, sz * 0.39, 0.012), box(0.035, 0.035, 0.2, mark, sx * 0.39, 0, sz * 0.31, 0.012));
  frame.children.forEach((m) => (m.castShadow = false));
  scene.add(frame);
  // the scanner on its rail
  const lamp = mat("#aef56a", { own: true, glow: 2.4 }), ray = mat("#c8ff8f", { own: true, glow: 0.9 });
  Object.assign(ray, { transparent: true, opacity: 0.25 });
  const curtain = box(0.05, 1.05, 0.9, ray, 0, 0.6, 0, 0.02), bar = box(0.12, 0.07, 0.8, lamp, 0, 1.6, 0, 0.03);
  curtain.castShadow = bar.castShadow = curtain.receiveShadow = false;
  const scanner = group(box(0.3, 0.26, 1.2, C.cream, 0, 1.66, 0, 0.09), bar, curtain), scanLight = new THREE.PointLight("#c8ff8f", 1.6, 2, 2);
  scanLight.position.y = 1.4;
  scanner.add(scanLight);
  scanner.position.z = tz;
  scene.add(scanner, box(L + 0.5, 0.08, 0.08, C.steel, tx, 1.92, tz - 0.42, 0.03));
  for (const s of [-1, 1]) scene.add(box(0.1, 2.0, 0.1, C.steel, tx + s * (L / 2 + 0.2), 0, tz - 0.42, 0.03));

  const bessie = cow();
  bessie.g.position.set(3.75, 0, 1.75);
  bessie.g.scale.setScalar(1.12);
  scene.add(bessie.g);
  const calf = cow();
  calf.g.position.set(6.6, 0, 1.0);
  calf.g.rotation.y = -0.5;
  calf.g.scale.setScalar(0.8);
  scene.add(calf.g);

  const bale = (x, z, turn = 0, y = 0) => {
    const b = group(box(0.85, 0.45, 0.5, "#d9b45c", 0, 0, 0, 0.09), box(0.04, 0.46, 0.51, "#a8583c", -0.2, 0, 0, 0.02), box(0.04, 0.46, 0.51, "#a8583c", 0.2, 0, 0, 0.02));
    b.position.set(x, y, z);
    b.rotation.y = turn;
    scene.add(b);
  };
  bale(2.7, -0.75, 0.2); bale(1.85, -0.9, -0.1); bale(2.3, -0.85, 0.05, 0.45); bale(-6.7, 1.2, 0.3);
  bushes(scene, [[-7.9, -0.8, 1.2], [-4.9, 0.2, 0.8], [8.2, 0.0, 1.1], [2.9, -3.6, 1.2], [8.4, -4.6, 1.5], [-6.0, -5.4, 1.5], [0.2, -5.6, 1.3], [-7.6, 3.1, 0.8]]);
  scene.add(lampPost(-3.6, 0.3, 1.3, 3), lampPost(5.6, 0.1, 1.3, 3), fence(-7.6, 0.3, -4.3, 0.3), fence(-4.0, 3.75, -0.2, 3.75), fence(0.9, 3.75, 8.4, 3.75));
  lawn(scene, [[-8, 0.6, -2.2, 3.6], [-2, 2.7, 8.2, 3.7], [2.4, -0.4, 8.2, 0.9], [-1.4, -0.6, 2, 0.9]], 17, 520);

  const HOME = -2.55, HAND = [bx - 0.15, 0.72];
  function update(t) {
    // two passes: the first finds the patch, the second is clear
    const sweep = t < 2 ? smooth(ramp(t, 0.2, 1.8)) : t < 4 ? 1 : 1 - smooth(ramp(t, 4.0, 5.2)), sx = tx + mix(-(L / 2 - 0.2), L / 2 - 0.75, sweep);
    scanner.position.x = sx;
    const on = (t > 0.15 && t < 1.85) || (t > 3.95 && t < 5.25);
    ray.opacity = on ? 0.28 : 0;
    curtain.visible = on;
    scanLight.intensity = on ? 1.6 : 0.3;
    lamp.emissiveIntensity = on ? 2.6 : 0.8;
    const seen = ramp(t, 0.95, 1.15) * (1 - ramp(t, 2.95, 3.1)), blink = 0.75 + 0.25 * Math.sin(t * 14);
    frame.visible = seen > 0;
    frame.position.set(bx, by + 0.14, tz);
    frame.scale.setScalar(1 + (1 - easeOut(ramp(t, 0.95, 1.25))) * 0.8);
    mark.emissiveIntensity = 2.4 * blink;
    // the robot walks up, lifts the patch out and throws it over its shoulder
    const take = smooth(ramp(t, 2.75, 3.15)), toss = ramp(t, 3.25, 3.85), back = ramp(t, 6.0, 6.45);
    mould.visible = toss < 1 || back > 0;
    if (back > 0) {
      mould.position.set(bx, by - 0.02 - 0.3 * (1 - back), tz);
      mould.scale.setScalar(Math.max(0.01, back));
    } else {
      const lift = [mix(bx, HAND[0], take), by - 0.02 + take * 1.25, mix(tz, 1.05, take)];
      mould.position.set(mix(lift[0], -4.6, toss), lift[1] + Math.sin(Math.PI * toss) * 1.3 - toss * toss * 1.7, mix(lift[2], 0.2, toss));
      mould.rotation.set(toss * 6, 0, toss * 5);
      mould.scale.setScalar(1 - 0.25 * take);
    }
    const near = t < 2.75 ? smooth(ramp(t, 1.5, 2.6)) : 1 - smooth(ramp(t, 5.2, 6.3)), x = mix(HOME, HAND[0], near), moving = (t > 1.5 && t < 2.6) || (t > 5.2 && t < 6.3), leaving = t > 5.2;
    pose({
      x, z: HAND[1], y: moving ? Math.abs(Math.sin(near * Math.PI * 3)) * 0.07 : t > 4.2 && t < 5.1 ? Math.abs(Math.sin(ramp(t, 4.2, 5.1) * Math.PI * 2)) * 0.2 : 0,
      step: moving ? (near * 1.5) % 1 : null, turn: moving ? (leaving ? -1.15 : 1.15) : t < 1.5 ? 0.6 : t < 4.0 ? mix(0.15, -0.7, toss) : t < 5.2 ? 0.1 : 0.6,
      eyes: t > 1.0 && t < 2.7 ? "wow" : t > 3.3 && t < 5.6 ? "happy" : "open", look: t > 2.5 && t < 3.3 ? [0, 0.9] : [0.5, 0.2],
      arms: [0.2 + take * (1 - ramp(t, 3.8, 4.0)) * 2.3 + (t > 4.2 && t < 5.1 ? 2.3 * Math.sin(Math.PI * ramp(t, 4.2, 5.1)) : 0), 0.2 + take * (1 - ramp(t, 3.8, 4.0)) * 2.3 + (t > 4.2 && t < 5.1 ? 2.3 * Math.sin(Math.PI * ramp(t, 4.2, 5.1)) : 0)],
      blink: Math.exp(-(((t - 0.5) / 0.06) ** 2)),
    });
    // the cow waits for the all clear, then eats
    const down = smooth(ramp(t, 4.3, 4.75)) * (1 - smooth(ramp(t, 6.0, 6.4)));
    bessie.head.rotation.z = 0.12 + down * 0.75 + down * 0.07 * Math.sin(t * 14) + 0.05 * Math.sin((t / T) * Math.PI * 4) * (1 - down);
    bessie.head.position.y = 1.22 - down * 0.2;
    bessie.tail.rotation.x = 0.45 * Math.sin((t / T) * Math.PI * 2 * 4);
    calf.tail.rotation.x = 0.4 * Math.sin((t / T) * Math.PI * 2 * 3 + 1);
    calf.head.rotation.z = 0.1 + 0.08 * Math.sin((t / T) * Math.PI * 2);
  }
  return { stage, duration: T, update, still: 2.7 };
}
