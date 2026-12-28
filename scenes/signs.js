// The three contact signs. Still pictures; play.html?scene=signs&pick=email shows one of them.
import { THREE, C, Stage, mat, box, cyl, group, ground, letters, logo, sign, lampPost, tree, grass, flowers } from "./world.js";
import { Robot } from "./robot.js";

export default async function build({ content, pick }) {
  const stage = new Stage({ width: 832, height: 330, look: [0.05, 0.86, 0], span: 6.1, angle: -9, tilt: 20, blur: 0.012, area: 6, exposure: 1.45 });
  const { scene } = stage;
  const look = {
    email: { near: "#3f7f78", accent: C.coral, plate: "#a2523f", pose: { eyes: "open", arms: [0.2, 2.5], turn: 0.1 } },
    linkedin: { near: "#3a6d8a", accent: "#4aa8e0", plate: "#2f628c", pose: { eyes: "happy", arms: [0.3, 0.3], turn: -0.25, tilt: 0.05 } },
    portfolio: { near: "#6a6a86", accent: "#8f7bd6", plate: "#5d4f8c", pose: { eyes: "wow", arms: [2.3, 2.3], turn: -0.1, hat: 1 } },
  }[pick];
  ground(scene, { near: look.near });
  const plate = mat(look.plate, { rough: 0.7 });
  scene.add(box(4.0, 1.12, 0.2, plate, -0.72, 0.55, 0, 0.12), box(4.2, 0.1, 0.24, C.cream, -0.72, 1.64, 0, 0.04), box(4.2, 0.1, 0.24, C.cream, -0.72, 0.48, 0, 0.04), box(0.16, 0.62, 0.16, "#7b5a48", -2.1, 0, 0, 0.04), box(0.16, 0.62, 0.16, "#7b5a48", 0.7, 0, 0, 0.04));
  const lit = mat("#ffe1a6", { glow: 1.25, rough: 0.6 });
  let icon;
  if (pick === "linkedin") {
    icon = letters("in", 0.5, 0.1, lit, 800, 0.012);
    icon.position.set(-2.56, 0.9, 0.12);
  } else if (pick === "email") {
    const flap = (s) => {
      const b = box(0.46, 0.06, 0.05, plate, 0, 0, 0, 0.02);
      b.position.set(s * 0.17, 0.33, 0.12);
      b.rotation.z = s * 0.62;
      return b;
    };
    icon = group(box(0.8, 0.56, 0.1, lit, 0, 0, 0, 0.06), flap(-1), flap(1));
    icon.children[1].rotation.z = -0.62;
    icon.position.set(-2.18, 0.82, 0.14);
  } else {
    icon = group(box(0.8, 0.62, 0.1, lit, 0, 0, 0, 0.06), box(0.68, 0.36, 0.05, plate, 0, 0.06, 0.05, 0.03), box(0.2, 0.18, 0.05, lit, -0.18, 0.12, 0.08, 0.02), box(0.28, 0.05, 0.05, lit, 0.12, 0.25, 0.08, 0.02), box(0.28, 0.05, 0.05, lit, 0.12, 0.14, 0.08, 0.02));
    icon.position.set(-2.18, 0.79, 0.14);
  }
  const word = sign(content.signs[pick], { left: -1.55, right: 1.12, y: 0.94, z: 0.115, size: 0.46, weight: 800, color: "#ffe1a6", glow: 1.25 });
  const wash = new THREE.PointLight("#ffcf86", 2.4, 3, 2);
  wash.position.set(-0.8, 1.5, 1.3);
  scene.add(icon, word, wash, lampPost(-3.15, -0.35, 1.5, 3), tree(3.1, -1.1, 1.1), tree(-3.5, -1.9, 1.3, C.leafLit), tree(0.9, -2.4, 1.0));
  const robot = new Robot({ accent: look.accent });
  robot.pose({ x: 1.98, z: 0.3, size: 1.12, ...look.pose });
  scene.add(robot.root, grass(120, [[-3.4, -0.5, 3.4, 1.1]], { seed: 6 }), flowers(26, [[-3.4, 0.1, 3.4, 1.0]], { seed: pick.length }));
  return { stage, duration: 0, update() {}, still: 0 };
}
