// The robot. One character for every scene: a cream body, a dark face with lit eyes, and a lamp on its antenna.
import { THREE, C, mat, box, cyl, ball, group, screen, mix, clamp } from "./world.js";

const TAU = Math.PI * 2;

export class Robot {
  constructor({ accent = C.coral } = {}) {
    const shell = mat("#fff3dd", { rough: 0.5 }), joint = mat(C.ink, { rough: 0.6 }), trim = mat(accent, { rough: 0.6 });
    this.root = group(); // stands on y = 0, looks along +z
    this.body = group();
    this.root.add(this.body);

    this.legs = [-1, 1].map((s) => {
      const leg = group(box(0.13, 0.16, 0.13, joint, 0, -0.14, 0, 0.04), box(0.17, 0.08, 0.22, trim, 0, -0.18, 0.03, 0.035));
      leg.position.set(s * 0.12, 0.18, 0);
      this.body.add(leg);
      return leg;
    });
    this.torso = group(box(0.44, 0.34, 0.34, shell, 0, 0, 0, 0.1), box(0.2, 0.13, 0.03, joint, 0, 0.11, 0.165, 0.03));
    this.chest = box(0.14, 0.07, 0.03, mat(C.aqua, { glow: 1.5, own: true }), 0, 0.14, 0.175, 0.025);
    this.torso.add(this.chest);
    this.torso.position.y = 0.18;
    this.body.add(this.torso);

    this.arms = [-1, 1].map((s) => {
      const arm = group(box(0.1, 0.27, 0.12, shell, s * 0.04, -0.24, 0, 0.045), ball(0.065, trim, s * 0.04, -0.26, 0));
      arm.position.set(s * 0.25, 0.27, 0);
      this.torso.add(arm);
      return arm;
    });

    this.head = group(box(0.64, 0.48, 0.5, shell, 0, 0, 0, 0.14));
    this.face = screen(192, 132, 2.1);
    const plate = box(0.52, 0.355, 0.04, joint, 0, 0.065, 0.24, 0.06);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.33), this.face.material);
    glass.position.set(0, 0.2425, 0.2625);
    this.head.add(plate, glass, box(0.05, 0.17, 0.17, trim, -0.33, 0.16, 0, 0.03), box(0.05, 0.17, 0.17, trim, 0.33, 0.16, 0, 0.03));
    this.antenna = group(cyl(0.014, 0.018, 0.17, joint), ball(0.055, mat(accent, { glow: 2.2, own: true }), 0, 0.2, 0));
    this.bulb = this.antenna.children[1];
    this.antenna.position.set(0, 0.47, 0);
    this.head.add(this.antenna);
    this.head.position.y = 0.36;
    this.torso.add(this.head);

    // hard hat, hidden until the robot has a job
    const yellow = mat("#ffd040", { rough: 0.4 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.31, 40, 20, 0, TAU, 0, Math.PI / 2), yellow);
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.034, 10, 28, Math.PI), yellow);
    ridge.rotation.y = Math.PI / 2;
    for (const m of [dome, ridge]) {
      m.scale.set(...(m === dome ? [1.04, 0.8, 0.9] : [0.9, 0.8, 1]));
      m.castShadow = m.receiveShadow = true;
    }
    const brim = cyl(0.375, 0.385, 0.04, yellow, 0, -0.02, 0, 40);
    brim.scale.z = 0.9;
    this.hat = group(dome, ridge, brim, box(0.42, 0.036, 0.2, yellow, 0, -0.018, 0.31, 0.017));
    this.head.add(this.hat);

    this.shine = new THREE.PointLight(C.lamp, 0.5, 1.6, 2);
    this.shine.position.set(0, 0.3, 0.6);
    this.head.add(this.shine);
    this.pose({});
  }

  /**
   * x, y, z: where it stands. turn: which way it looks (radians, 0 = towards +z).
   * squash: under 1 is flattened, over 1 is stretched. step: walking phase, 0..1 per two steps. lean: tips forward.
   * eyes: open, happy, shut, dizzy, sleepy, wow, load. look: [-1..1, -1..1] eye direction. blink: 0..1.
   * arms: [left, right] in radians, 0 hangs down, PI points up. hat: 0..1 on the head, null = none.
   */
  pose({ x = 0, y = 0, z = 0, turn = 0, size = 1, squash = 1, step = null, lean = 0, tilt = 0, eyes = "open", look = [0, 0], blink = 0, spin = 0, arms = [0.12, 0.12], hat = null, hatDrop = 0, bulb = 1, nod = 0, shake = 0 }) {
    this.root.visible = size > 0.01;
    this.root.position.set(x, y, z);
    this.root.rotation.y = turn;
    this.root.scale.setScalar(Math.max(size, 0.001));
    this.body.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    this.body.rotation.set(lean, 0, tilt);
    const swing = step === null ? 0 : Math.sin(step * TAU);
    this.legs.forEach((leg, i) => {
      const s = i ? -swing : swing;
      leg.rotation.x = s * 0.7;
      leg.position.y = 0.18 + Math.max(0, -s) * 0.05;
    });
    this.arms.forEach((arm, i) => {
      arm.rotation.z = (i ? 1 : -1) * arms[i];
      arm.rotation.x = (i ? swing : -swing) * 0.7;
    });
    this.head.rotation.set(nod, shake, 0);
    this.antenna.rotation.z = -tilt * 1.5 + shake * 0.4;
    this.antenna.rotation.x = -lean * 1.2;
    this.antenna.visible = hat === null || hatDrop > 0.25;
    this.hat.visible = hat !== null;
    this.hat.position.set(0, 0.455 + hatDrop, 0);
    this.bulb.material.emissiveIntensity = 0.4 + bulb * 2.2;
    this.shine.intensity = 0.5 * clamp(size);
    this.drawFace(eyes, look, blink, spin);
  }

  drawFace(eyes, look, blink, spin) {
    this.face.draw((g, w, h) => {
      g.fillStyle = "#07161b";
      g.fillRect(0, 0, w, h);
      const color = { dizzy: "#ff8a66", wow: "#ffe2a0", happy: "#8ff0dc", load: "#ffc46b" }[eyes] ?? "#8ff0dc";
      g.fillStyle = g.strokeStyle = color;
      g.lineCap = g.lineJoin = "round";
      g.lineWidth = 13;
      const cy = h * 0.5 + look[1] * 14;
      [-1, 1].forEach((s) => {
        const cx = w / 2 + s * 42 + look[0] * 16;
        g.beginPath();
        if (eyes === "happy") {
          g.arc(cx, cy + 12, 19, Math.PI * 1.08, Math.PI * 1.92);
          g.stroke();
        } else if (eyes === "dizzy") {
          for (const k of [-1, 1]) {
            g.moveTo(cx - 14, cy - 14 * k);
            g.lineTo(cx + 14, cy + 14 * k);
          }
          g.stroke();
        } else if (eyes === "shut" || eyes === "sleepy") {
          g.moveTo(cx - 17, cy + 6);
          g.quadraticCurveTo(cx, cy + (eyes === "sleepy" ? 18 : 6), cx + 17, cy + 6);
          g.stroke();
        } else if (eyes === "load") {
          g.arc(cx, cy, 18, spin * TAU, spin * TAU + 4.2);
          g.stroke();
        } else {
          const big = eyes === "wow" ? 1.25 : 1, eh = mix(52 * big, 8, blink), ew = 28 * big;
          g.roundRect(cx - ew / 2, cy - eh / 2, ew, eh, Math.min(ew, eh) / 2);
          g.fill();
        }
      });
    });
  }
}
