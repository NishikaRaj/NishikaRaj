// The shared look: colours, materials, lights, camera and the renderer that turns a scene into finished frames.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { TTFLoader } from "three/addons/loaders/TTFLoader.js";
import { Font } from "three/addons/loaders/FontLoader.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";

export { THREE };

export const C = {
  ground: "#3f7f78",
  groundDark: "#1f4f55",
  path: "#7fa796",
  tile: "#5b9a93",
  slab: "#1c4350",
  navy: "#1a2b45",
  plum: "#4a3352",
  brick: "#b5674f",
  coral: "#e8704f",
  amber: "#ffb347",
  lamp: "#ffc46b",
  cream: "#f4e6cc",
  sand: "#d9b98a",
  leaf: "#3f8a66",
  leafLit: "#6fae6a",
  steel: "#6d8792",
  ink: "#0b1a20",
  aqua: "#5fd3c8",
};

// ---------------------------------------------------------------- building blocks
const materials = new Map();
export function mat(color, { rough = 0.82, metal = 0, glow = 0, own = false } = {}) {
  const key = `${color}|${rough}|${metal}|${glow}`;
  if (!own && materials.has(key)) return materials.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  if (glow) {
    m.emissive = new THREE.Color(color);
    m.emissiveIntensity = glow;
  }
  if (!own) materials.set(key, m);
  return m;
}

const boxes = new Map();
function mesh(geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, typeof material === "string" ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A soft-edged block. y is the height of its underside, so things are easy to stack. */
export function box(w, h, d, material, x = 0, y = 0, z = 0, r = 0.05) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  const key = [w, h, d, r].join();
  if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 4, r));
  return mesh(boxes.get(key), material, x, y + h / 2, z);
}
export const cyl = (top, bottom, h, material, x = 0, y = 0, z = 0, sides = 32) =>
  mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material, x, y + h / 2, z);
export const ball = (r, material, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 32, 20), material, x, y, z);

export function group(...children) {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
}

/** A canvas you can redraw every frame, used as a picture on a surface. */
export function screen(w, h, glow = 1) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: map, emissiveIntensity: glow, roughness: 0.6 });
  const draw = (fn) => {
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, w, h);
    fn(g, w, h);
    map.needsUpdate = true;
  };
  return { material, draw, map };
}

// ---------------------------------------------------------------- type
const fonts = {};
export async function loadFonts() {
  fonts.code = new Font(await new TTFLoader().loadAsync(new URL("./fonts/JetBrainsMono-700.ttf", import.meta.url).href));
  for (const weight of [500, 800]) {
    const url = new URL(`./fonts/Unbounded-${weight}.ttf`, import.meta.url).href;
    fonts[weight] = new Font(await new TTFLoader().loadAsync(url));
    const face = new FontFace("Unbounded", `url(${url})`, { weight: String(weight) });
    document.fonts.add(await face.load());
  }
}
export function letters(text, size, depth, material, weight = 800, bevel = 0.03) {
  const g = new TextGeometry(text, { font: fonts[weight], size, depth, curveSegments: 10, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 });
  g.computeBoundingBox();
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** A logo from icons/ as a solid block, `size` high, centred on x = 0 and standing on y = 0. */
export async function logo(name, size, depth, material) {
  const { paths } = await new SVGLoader().loadAsync(new URL(`./icons/${name}.svg`, import.meta.url).href);
  const g = new THREE.ExtrudeGeometry(paths.flatMap((p) => p.toShapes()), { depth: (depth / size) * 24, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.3, bevelSegments: 3, curveSegments: 8 });
  g.scale(size / 24, -size / 24, size / 24);
  // the flip above turns every face inside out, so turn them back
  const at = g.attributes;
  for (const key of ["position", "uv"]) {
    const a = at[key], n = a.itemSize, v = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) [v[(i + 1) * n + k], v[(i + 2) * n + k]] = [v[(i + 2) * n + k], v[(i + 1) * n + k]];
  }
  g.computeVertexNormals();
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, (size - b.min.y - b.max.y) / 2, 0);
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- small props
export function tree(x, z, s = 1, color = C.leaf) {
  const g = group(cyl(0.05, 0.07, 0.3, C.brick), ball(0.3, color, 0, 0.5, 0), ball(0.21, color, 0.13, 0.73, 0.05));
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  return g;
}

/** A street lamp with a real light in it. */
export function lampPost(x, z, h = 1.1, power = 3) {
  const g = group(cyl(0.025, 0.035, h, C.ink), ball(0.085, mat(C.lamp, { glow: 5 }), 0, h + 0.05, 0));
  g.children[1].castShadow = false;
  const light = new THREE.PointLight(C.lamp, power, 5, 2);
  light.position.y = h + 0.02;
  g.add(light);
  g.position.set(x, 0, z);
  return g;
}

/** A house block with lit windows. `lit` picks which windows are on. */
export function house(w, h, d, color, { seed = 1, roof = C.slab, cols = 3, rows = 3, share = 0.6 } = {}) {
  const g = group(box(w, h, d, color, 0, 0, 0, 0.04), box(w + 0.08, 0.07, d + 0.08, roof, 0, h, 0, 0.03));
  const random = rng(seed);
  const ww = (w / cols) * 0.46, wh = (h / rows) * 0.46;
  for (const side of [0, 1]) {
    const span = side ? d : w, n = side ? Math.max(1, Math.round((cols * d) / w)) : cols;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        const on = random() < share;
        const pane = box(ww, wh, 0.03, on ? mat(random() < 0.5 ? C.amber : C.lamp, { glow: 1.1 + random() * 1.1 }) : mat("#15303a", { rough: 0.35 }), 0, 0, 0, 0.012);
        const along = ((i + 0.5) / n - 0.5) * span * 0.94;
        pane.position.set(side ? -w / 2 - 0.005 : along, h * ((j + 0.55) / rows), side ? along : d / 2 + 0.005);
        if (side) pane.rotation.y = Math.PI / 2;
        pane.castShadow = false;
        g.add(pane);
      }
  }
  return g;
}

/** The evening ground: teal in front, sunset colours far behind. `far` lists the colours from the horizon forwards. */
export function ground(scene, { near = C.ground, far = ["#ffc7a0", "#ffb795", "#e79a93", "#a98599", "#5c8791"] } = {}) {
  const paint = screen(4, 256, 1);
  paint.draw((g, w, h) => {
    const fade = g.createLinearGradient(0, 0, 0, h);
    [0, 0.31, 0.37, 0.42, 0.465].forEach((k, i) => fade.addColorStop(k, far[i]));
    fade.addColorStop(0.51, near);
    fade.addColorStop(1, near);
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: paint.map, roughness: 0.95 }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

/** A thin painted patch on the ground: roads, paths, markings. */
export function patch(w, d, color, x, z, y = 0.012) {
  const m = box(w, 0.03, d, mat(color, { rough: 0.95 }), x, y - 0.015, z, 0.014);
  m.castShadow = false;
  return m;
}

/** A word built from blocks with rows of lit windows. Stands on y = 0, starts at x = 0, faces +z. */
export function litWord(text, { width, size = 2.3, depth = 0.7, gap = 0.3, wall = "#8a4f35", side = "#8a5a50", tints = ["#ffdc98", "#ffc566", "#ffb14a", "#ffe6b4"], glow = 1.5, pane = 0.405 } = {}) {
  const paint = screen(512, 512, glow);
  paint.draw((g, w) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, w);
    const random = rng(4), n = 4, s = w / n;
    for (let i = 0; i < n * n; i++) {
      const x = (i % n) * s + 14, y = Math.floor(i / n) * s + 12, pw = s - 28, ph = s - 24;
      g.fillStyle = tints[Math.floor(random() * tints.length)];
      g.beginPath();
      g.roundRect(x, y, pw, ph, 11);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.22)"; // light falls from the ceiling, so panes are paler at the top
      g.beginPath();
      g.roundRect(x, y, pw, ph * 0.38, 11);
      g.fill();
    }
  });
  paint.map.wrapS = paint.map.wrapT = THREE.RepeatWrapping;
  paint.map.repeat.setScalar(1 / (pane * 4));
  const word = group(), faces = [paint.material, mat(side, { rough: 0.8 })];
  let pen = 0;
  for (const ch of text) {
    if (ch === " ") {
      pen += size * 0.42;
      continue;
    }
    const l = letters(ch, size, depth, faces, 800, 0.035), b = l.geometry.boundingBox;
    l.position.set(pen - b.min.x, 0, 0);
    pen += b.max.x - b.min.x + gap;
    word.add(l);
  }
  pen -= gap;
  if (width) word.scale.set(width / pen, width / pen, 1);
  word.userData.width = width ?? pen;
  return word;
}

/** Flat lit lettering on a wall, squeezed to fit between left and right. */
export function sign(text, { left, right, y, z, size = 0.42, weight = 500, color = "#fff0d8", glow = 1.15, center = false }) {
  const l = letters(text, size, 0.03, mat(color, { glow, rough: 0.6 }), weight, 0);
  const b = l.geometry.boundingBox, w = b.max.x - b.min.x, k = Math.min(1, (right - left) / w);
  l.scale.set(k, k, 1);
  l.position.set(center ? (left + right - w * k) / 2 : left, y, z);
  l.castShadow = false;
  return l;
}

// ---- small things that stand still: they make the world feel lived in and cost next to nothing in the file
export function grass(count, spots, { seed = 1, colors = ["#6fb58a", "#86c890", "#5aa583", "#a3d38f"] } = {}) {
  const blades = new THREE.InstancedMesh(new THREE.ConeGeometry(0.02, 0.17, 5), new THREE.MeshStandardMaterial({ roughness: 0.9 }), count * 4);
  const random = rng(seed), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const [x0, z0, x1, z1] = spots[Math.floor(random() * spots.length)], x = mix(x0, x1, random()), z = mix(z0, z1, random()), s = 0.6 + random() * 0.8;
    for (let k = 0; k < 4; k++) {
      o.position.set(x + (random() - 0.5) * 0.12, 0.07 * s, z + (random() - 0.5) * 0.12);
      o.rotation.set((random() - 0.5) * 0.7, 0, (random() - 0.5) * 0.7);
      o.scale.setScalar(s * (0.7 + random() * 0.5));
      o.updateMatrix();
      blades.setMatrixAt(i * 4 + k, o.matrix);
      blades.setColorAt(i * 4 + k, c.set(colors[Math.floor(random() * colors.length)]));
    }
  }
  blades.castShadow = blades.receiveShadow = true;
  blades.frustumCulled = false;
  return blades;
}
export function flowers(count, spots, { seed = 2, colors = ["#ff9d76", "#ffd27a", "#f7ecd8", "#e97b8b"] } = {}) {
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ roughness: 0.7 }), count);
  const random = rng(seed), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const [x0, z0, x1, z1] = spots[Math.floor(random() * spots.length)];
    o.position.set(mix(x0, x1, random()), 0.12 + random() * 0.08, mix(z0, z1, random()));
    o.scale.set(1, 0.75, 1).multiplyScalar(0.7 + random() * 0.6);
    o.updateMatrix();
    heads.setMatrixAt(i, o.matrix);
    heads.setColorAt(i, c.set(colors[Math.floor(random() * colors.length)]));
  }
  heads.castShadow = heads.receiveShadow = true;
  heads.frustumCulled = false;
  return heads;
}
export function fence(x0, z0, x1, z1, color = C.cream) {
  const g = group(), length = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(length / 0.32));
  for (let i = 0; i <= n; i++) g.add(box(0.07, 0.38, 0.05, color, (i / n) * length, 0, 0, 0.022));
  g.add(box(length, 0.045, 0.03, color, length / 2, 0.12, 0, 0.012), box(length, 0.045, 0.03, color, length / 2, 0.25, 0, 0.012));
  g.position.set(x0, 0, z0);
  g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  return g;
}
export function bench(x, z, turn = 0) {
  const g = group(box(0.7, 0.045, 0.1, C.sand, 0, 0.2, 0.07, 0.015), box(0.7, 0.045, 0.1, C.sand, 0, 0.2, -0.05, 0.015), box(0.7, 0.1, 0.035, C.sand, 0, 0.33, -0.12, 0.015), box(0.05, 0.36, 0.05, C.ink, -0.28, 0, -0.1, 0.015), box(0.05, 0.36, 0.05, C.ink, 0.28, 0, -0.1, 0.015), box(0.05, 0.2, 0.05, C.ink, -0.28, 0, 0.09, 0.015), box(0.05, 0.2, 0.05, C.ink, 0.28, 0, 0.09, 0.015));
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  return g;
}
export function waterTank(x, y, z, s = 1) {
  const g = group(cyl(0.2, 0.2, 0.3, "#a9714f", 0, 0.18, 0), cyl(0.02, 0.25, 0.14, C.slab, 0, 0.48, 0));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.035, 0.2, 0.035, C.ink, a * 0.12, 0, b * 0.12, 0.01));
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  return g;
}
export function aerial(x, y, z, h = 0.6) {
  const tip = ball(0.03, mat("#ff7a5c", { glow: 4 }), 0, h, 0);
  tip.castShadow = false;
  const g = group(cyl(0.012, 0.016, h, C.ink), box(0.26, 0.016, 0.016, C.ink, 0, h * 0.7, 0, 0.005), box(0.17, 0.016, 0.016, C.ink, 0, h * 0.84, 0, 0.005), tip);
  g.position.set(x, y, z);
  return g;
}
export function vent(x, y, z, w = 0.26) {
  const g = group(box(w, 0.16, w * 0.8, C.steel, 0, 0, 0, 0.03), box(w * 0.7, 0.03, w * 0.5, C.ink, 0, 0.15, 0, 0.01));
  g.position.set(x, y, z);
  return g;
}
/** Someone looking out of a window: a robot head as a dark shape with lit eyes. */
export function windowRobot(x, y, z, s = 1) {
  const g = group(box(0.26, 0.2, 0.03, "#23424c", 0, 0, 0, 0.05), box(0.17, 0.12, 0.03, "#23424c", 0, -0.12, 0, 0.03));
  for (const side of [-1, 1]) g.add(box(0.035, 0.06, 0.02, mat("#8ff0dc", { glow: 2.6 }), side * 0.055, 0.075, 0.016, 0.012));
  g.children.forEach((c) => (c.castShadow = false));
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  return g;
}

// ---------------------------------------------------------------- numbers
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
/** 0 before a, 1 after b, a straight ramp between. */
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const easeOut = (x) => 1 - (1 - x) ** 3;
export const backOut = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
export function rng(seed) {
  let a = seed * 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const halton = (i, b) => {
  let f = 1, r = 0;
  while (i > 0) {
    f /= b;
    r += f * (i % b);
    i = Math.floor(i / b);
  }
  return r;
};

// ---------------------------------------------------------------- the stage
const quad = /* glsl */ `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/**
 * Every finished frame is the average of many quick renders. Between them the camera moves a hair (smooth edges and a
 * miniature-lens blur) and the lights move around (soft shadows and dark corners), always in the same pattern, so parts
 * of the picture that stand still are exactly equal from frame to frame and cost almost nothing in the file.
 */
export class Stage {
  constructor({ width, height, look, distance = 60, angle = -16, tilt = 32, span, blur = 0.05, focus = 0, exposure = 1, area = 11 }) {
    Object.assign(this, { width, height, blur, exposure, area });
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(C.groundDark);
    this.renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;

    // a long lens far away: almost no perspective, like a photo of a model
    const a = THREE.MathUtils.degToRad(angle), e = THREE.MathUtils.degToRad(tilt);
    this.look = new THREE.Vector3(...look);
    this.camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan((span * height) / width / 2 / distance)), width / height, 1, 200);
    this.camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(distance).add(this.look);
    this.camera.lookAt(this.look);
    this.camera.updateMatrixWorld();
    this.home = this.camera.position.clone();
    this.right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    this.up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1);
    this.unit = (span / width) * (1 + focus / distance);

    this.sky = this.lamp("#fff", 1, 2048);
    this.sun = this.lamp("#ff9a5c", 1, 2048);
    const float = { type: THREE.FloatType, depthBuffer: false };
    this.one = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType });
    this.sum = new THREE.WebGLRenderTarget(width, height, float);
    this.glow = [1, 2, 3, 4, 5].map((k) => [0, 1].map(() => new THREE.WebGLRenderTarget(width >> k, height >> k, { type: THREE.HalfFloatType, depthBuffer: false })));
    this.setupPost();
  }

  lamp(color, power, size) {
    const l = new THREE.DirectionalLight(color, power);
    const s = l.shadow, r = this.area;
    l.castShadow = true;
    s.mapSize.set(size, size);
    Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 60 });
    s.bias = -0.0006;
    s.normalBias = 0.025;
    l.target.position.copy(this.look);
    this.scene.add(l, l.target);
    return l;
  }

  setupPost() {
    const pass = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...extra });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.flat = new THREE.Scene().add(this.quad);
    this.flatCam = new THREE.Camera();
    this.addPass = pass(`uniform sampler2D a; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(a, v).rgb, vec3(24.)) * k, 1.); }`, { a: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.blurPass = pass(
      `uniform sampler2D a; uniform vec2 d; uniform float cut; varying vec2 v;
       vec3 s(vec2 o){ vec3 c = texture2D(a, v + o).rgb; return cut > 0. ? c * smoothstep(cut, cut * 2.2, max(c.r, max(c.g, c.b))) : c; }
       void main(){ vec3 c = s(vec2(0.)) * .204; c += (s(d*1.41)+s(-d*1.41))*.304; c += (s(d*3.29)+s(-d*3.29))*.094; gl_FragColor = vec4(c, 1.); }`,
      { a: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } }
    );
    this.endPass = pass(
      `uniform sampler2D a, g0, g1, g2, g3, g4; uniform float expo; varying vec2 v;
       // AgX: bright lights fade to pale instead of turning into flat, burnt colour
       vec3 film(vec3 x){
         const mat3 a = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859);
         const mat3 b = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
         x = clamp((log2(max(a * x, vec3(1e-10))) + 12.47393) / 16.5, 0., 1.);
         vec3 x2 = x*x, x4 = x2*x2;
         x = 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + .4298*x2 + .1191*x - .00232;
         x = pow(max(x, vec3(0.)), vec3(1.18));
         x = mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, 1.3);
         return clamp(pow(max(b * x, vec3(0.)), vec3(2.2)), 0., 1.);
       }
       void main(){
         vec3 c = texture2D(a, v).rgb;
         c += texture2D(g0, v).rgb*.10 + texture2D(g1, v).rgb*.09 + texture2D(g2, v).rgb*.08 + texture2D(g3, v).rgb*.07 + texture2D(g4, v).rgb*.06;
         vec2 q = v - .5; c *= 1. - dot(q, q) * .55;
         c = film(c * expo);
         c = mix(c*12.92, 1.055*pow(max(c, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, c));
         gl_FragColor = vec4(c, 1.);
       }`,
      { a: { value: null }, g0: { value: null }, g1: { value: null }, g2: { value: null }, g3: { value: null }, g4: { value: null }, expo: { value: 1 } }
    );
  }

  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.flat, this.flatCam);
  }

  render(samples = 48) {
    const { renderer, camera } = this;
    const dir = new THREE.Vector3(), warm = new THREE.Color("#ff8e5a"), high = new THREE.Color("#4f8fb8"), low = new THREE.Color("#7a6fae");
    renderer.autoClear = true;
    renderer.setRenderTarget(this.sum);
    renderer.setClearColor(0, 1);
    renderer.clear();
    this.addPass.uniforms.k.value = 1 / samples;
    this.addPass.uniforms.a.value = this.one.texture;
    for (let i = 1; i <= samples; i++) {
      // sky: a different direction of the evening sky each time, warmer towards the sunset on the left
      const y = Math.sqrt(1 - halton(i, 2) * 0.96), phi = halton(i, 3) * Math.PI * 2, flat = Math.sqrt(1 - y * y);
      dir.set(Math.cos(phi) * flat, y, Math.sin(phi) * flat);
      this.sky.position.copy(this.look).addScaledVector(dir, 30);
      this.sky.color.copy(low).lerp(high, y).lerp(warm, clamp(-dir.x * 0.9 - 0.15) * 0.75);
      this.sky.intensity = 3.4;
      // the last sun: low, warm, from the left behind the camera
      this.sun.position.copy(this.look).add(dir.set(-20 + (halton(i, 5) - 0.5) * 5, 13 + (halton(i, 7) - 0.5) * 4, 12 + (halton(i, 11) - 0.5) * 5));
      this.sun.intensity = 1.7;
      // lens
      const r = Math.sqrt(halton(i, 7)) * this.blur, th = halton(i, 5) * Math.PI * 2, lx = Math.cos(th) * r, ly = Math.sin(th) * r;
      camera.position.copy(this.home).addScaledVector(this.right, lx).addScaledVector(this.up, ly);
      camera.setViewOffset(this.width, this.height, halton(i, 2) - 0.5 - lx / this.unit, halton(i, 3) - 0.5 + ly / this.unit, this.width, this.height);
      renderer.autoClear = true;
      renderer.setRenderTarget(this.one);
      renderer.render(this.scene, camera);
      renderer.autoClear = false;
      this.pass(this.addPass, this.sum);
    }
    let from = this.sum;
    this.glow.forEach(([p, q], k) => {
      const u = this.blurPass.uniforms;
      u.cut.value = k ? 0 : 0.95;
      u.a.value = from.texture;
      u.d.value.set(1 / p.width, 0);
      this.pass(this.blurPass, p);
      u.cut.value = 0;
      u.a.value = p.texture;
      u.d.value.set(0, 1 / p.height);
      this.pass(this.blurPass, q);
      from = q;
    });
    const u = this.endPass.uniforms;
    u.a.value = this.sum.texture;
    this.glow.forEach(([, q], k) => (u[`g${k}`].value = q.texture));
    u.expo.value = this.exposure;
    this.pass(this.endPass, null);
  }
}
