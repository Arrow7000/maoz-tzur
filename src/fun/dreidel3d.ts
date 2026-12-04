/**
 * The footer dreidel in three.js: polished brass with an enamel plaque on
 * each side carrying its letter in brass inlay, lit by a studio environment
 * and a warm key light. Loaded on demand (see Dreidel.tsx), so none of this
 * is in the main bundle.
 *
 * It only renders while something moves (a spin, a hover turn): the rest of
 * the time the canvas just keeps its last frame.
 */
import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  DoubleSide,
  MeshBasicMaterial,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  NoColorSpace,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  ShadowMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import { DREIDEL_FACES, DreidelFace, dreidelOutcome } from "./dreidelGame";

export interface Dreidel3D {
  /** Spin and come to rest on `face` after `duration` ms */
  spin(face: DreidelFace, duration: number): void;
  /** Turn to `face` at once (reduced motion) */
  show(face: DreidelFace): void;
  /** A small turn while the pointer is over it */
  hover(on: boolean): void;
  dispose(): void;
}

interface Options {
  /** Israeli dreidels have פ for ש */
  pe: boolean;
  face: DreidelFace;
  /** The WebGL context went away; show the fallback */
  onLost?: () => void;
}

// ---------------------------------------------------------------- geometry

/** Body proportions, in units where the body is 1 wide; y = 0 is the point */
const HALF = 0.5;
const BODY_BOTTOM = 0.64;
const BODY_TOP = 1.62;
const CORNER = 0.085;

type P2 = [number, number];

/** A polyline with each corner rounded off by a circular arc of radius r[i] */
function fillet(points: P2[], radii: number[], arcSteps = 10): P2[] {
  const out: P2[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i];
    const a = new Vector2(points[i - 1][0] - px, points[i - 1][1] - py).normalize();
    const b = new Vector2(points[i + 1][0] - px, points[i + 1][1] - py).normalize();
    const angle = Math.acos(Math.min(1, Math.max(-1, a.dot(b))));
    const r = radii[i];
    if (!r || angle > Math.PI - 1e-4) {
      out.push(points[i]);
      continue;
    }
    const d = r / Math.tan(angle / 2);
    const bis = a.clone().add(b).normalize();
    const c = new Vector2(px, py).addScaledVector(bis, r / Math.sin(angle / 2));
    const t0 = new Vector2(px, py).addScaledVector(a, d);
    const t1 = new Vector2(px, py).addScaledVector(b, d);
    let a0 = Math.atan2(t0.y - c.y, t0.x - c.x);
    let a1 = Math.atan2(t1.y - c.y, t1.x - c.x);
    let da = a1 - a0;
    if (da > Math.PI) da -= 2 * Math.PI;
    if (da < -Math.PI) da += 2 * Math.PI;
    for (let s = 0; s <= arcSteps; s++) {
      const t = a0 + (da * s) / arcSteps;
      out.push([c.x + r * Math.cos(t), c.y + r * Math.sin(t)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Evenly spaced points along a polyline, `step` apart */
function resample(points: P2[], step: number): P2[] {
  const out: P2[] = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    let t = step - carry;
    while (t < len) {
      out.push([x0 + ((x1 - x0) * t) / len, y0 + ((y1 - y0) * t) / len]);
      t += step;
    }
    carry = len - (t - step);
  }
  const last = points[points.length - 1];
  const prev = out[out.length - 1];
  if (Math.hypot(last[0] - prev[0], last[1] - prev[1]) > step * 0.3) out.push(last);
  else out[out.length - 1] = last;
  return out;
}

/** Points and outward normals around a rounded square of half-width s */
function roundedSquare(s: number, r: number, arcSteps: number, sideSteps: number) {
  const pts: P2[] = [];
  const nrm: P2[] = [];
  const a = s - r;
  const centres: P2[] = [
    [a, a],
    [-a, a],
    [-a, -a],
    [a, -a],
  ];
  for (let k = 0; k < 4; k++) {
    const [cx, cy] = centres[k];
    for (let i = 0; i < arcSteps; i++) {
      const t = ((k + i / arcSteps) * Math.PI) / 2;
      pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
      nrm.push([Math.cos(t), Math.sin(t)]);
    }
    // The flat side to the next corner
    const t = ((k + 1) * Math.PI) / 2;
    const [nx, ny] = centres[(k + 1) % 4];
    const start: P2 = [cx + r * Math.cos(t), cy + r * Math.sin(t)];
    const end: P2 = [nx + r * Math.cos(t), ny + r * Math.sin(t)];
    for (let i = 0; i < sideSteps; i++) {
      const f = i / sideSteps;
      pts.push([start[0] + (end[0] - start[0]) * f, start[1] + (end[1] - start[1]) * f]);
      nrm.push([Math.cos(t), Math.sin(t)]);
    }
  }
  return { pts, nrm };
}

/**
 * The body and point as one smooth surface: a rounded square swept along a
 * profile that runs from the rounded point, up the pyramid, round the bottom
 * edge, up the side, over the shoulder and across the top to the middle.
 */
function bodyGeometry(): BufferGeometry {
  const profile = fillet(
    [
      [-HALF, BODY_BOTTOM],
      [0, 0],
      [HALF, BODY_BOTTOM],
      [HALF, BODY_TOP],
      [0, BODY_TOP],
    ],
    [0, 0.12, 0.05, 0.07, 0],
    14
  ).filter(([s]) => s >= -1e-9);
  if (profile[0][0] > 1e-6) profile.unshift([0, profile[0][1]]);
  const rings = resample(profile, 0.012);

  const arcSteps = 10;
  const sideSteps = 8;
  const perRing = 4 * (arcSteps + sideSteps);
  const positions = new Float32Array(rings.length * perRing * 3);
  const normals = new Float32Array(rings.length * perRing * 3);

  const ringAt = (j: number) => {
    const [s, y] = rings[j];
    const r = Math.min(CORNER, s * 0.32);
    const { pts, nrm } = roundedSquare(s, r, arcSteps, sideSteps);
    return { y, pts, nrm };
  };
  const all = rings.map((_, j) => ringAt(j));

  for (let j = 0; j < rings.length; j++) {
    const { y, pts, nrm } = all[j];
    const below = all[Math.max(0, j - 1)];
    const above = all[Math.min(rings.length - 1, j + 1)];
    for (let i = 0; i < perRing; i++) {
      const o = (j * perRing + i) * 3;
      // Around the ring, x is x and the 2D y is -z, so the faces read the
      // right way round from outside
      positions[o] = pts[i][0];
      positions[o + 1] = y;
      positions[o + 2] = -pts[i][1];
      // Normal: across the ring (exact) x along the profile (differenced)
      const across = new Vector3(-nrm[i][1], 0, -nrm[i][0]);
      const along = new Vector3(
        above.pts[i][0] - below.pts[i][0],
        above.y - below.y,
        -(above.pts[i][1] - below.pts[i][1])
      );
      const n = new Vector3().crossVectors(along, across);
      if (n.lengthSq() < 1e-12) n.set(0, j === 0 ? -1 : 1, 0);
      n.normalize();
      // Point it outward
      const out = new Vector3(nrm[i][0], 0, -nrm[i][1]);
      if (j === 0) out.set(0, -1, 0);
      if (j === rings.length - 1) out.set(0, 1, 0);
      if (n.dot(out) < 0) n.negate();
      normals[o] = n.x;
      normals[o + 1] = n.y;
      normals[o + 2] = n.z;
    }
  }

  const index: number[] = [];
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < perRing; i++) {
      const a = j * perRing + i;
      const b = j * perRing + ((i + 1) % perRing);
      const c = (j + 1) * perRing + i;
      const d = (j + 1) * perRing + ((i + 1) % perRing);
      index.push(a, b, c, b, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(positions, 3));
  g.setAttribute("normal", new BufferAttribute(normals, 3));
  g.setIndex(index);
  return g;
}

/** The handle: a collar on the top, a slim neck and a ball */
function stemGeometry(): BufferGeometry {
  const y = BODY_TOP;
  const outline = fillet(
    [
      [0, y - 0.01],
      [0.2, y - 0.01],
      [0.2, y + 0.03],
      [0.085, y + 0.09],
      [0.07, y + 0.4],
      [0.105, y + 0.45],
      [0.105, y + 0.5],
      [0, y + 0.53],
    ],
    [0, 0, 0.02, 0.05, 0.04, 0.02, 0.03, 0],
    10
  );
  return new LatheGeometry(
    resample(outline, 0.008).map(([r, h]) => new Vector2(Math.max(0, r), h)),
    64
  );
}

// ---------------------------------------------------------------- textures

const PLAQUE_W = 0.74;
const PLAQUE_H = 0.78;
const PLAQUE_Y = (BODY_BOTTOM + BODY_TOP) / 2 + 0.01;
const TEX = 512;

interface Paint {
  ground: string;
  /** Every other ray of the engine-turned sunburst under the enamel */
  ray?: string;
  inlay: string;
}

/**
 * Draws one map of a plaque: guilloché enamel (a sunburst engraved in the
 * metal under clear blue enamel, like the rays on the card) with a brass
 * rule round it and the letter inlaid in brass
 */
function drawPlaque(ctx: CanvasRenderingContext2D, letter: string, paint: Paint, blur = 0) {
  const w = TEX;
  const h = Math.round((TEX * PLAQUE_H) / PLAQUE_W);
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.filter = blur ? `blur(${blur}px)` : "none";
  ctx.fillStyle = paint.ground;
  ctx.fillRect(0, 0, w, h);
  if (paint.ray) {
    const rays = 96;
    const r = Math.hypot(w, h);
    ctx.fillStyle = paint.ray;
    ctx.beginPath();
    for (let i = 0; i < rays; i += 2) {
      const a0 = (i / rays) * 2 * Math.PI;
      const a1 = ((i + 1) / rays) * 2 * Math.PI;
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 + r * Math.cos(a0), h / 2 + r * Math.sin(a0));
      ctx.lineTo(w / 2 + r * Math.cos(a1), h / 2 + r * Math.sin(a1));
      ctx.closePath();
    }
    ctx.fill();
  }
  // A fine brass rule just inside the edge
  ctx.strokeStyle = paint.inlay;
  ctx.lineWidth = w * 0.022;
  const inset = w * 0.07;
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, w * 0.05);
  ctx.stroke();
  // The letter, optically centred
  ctx.fillStyle = paint.inlay;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `bold ${Math.round(h * 0.98)}px shofar, "david_clm", "Alef", serif`;
  const m = ctx.measureText(letter);
  const top = m.actualBoundingBoxAscent;
  const bottom = m.actualBoundingBoxDescent;
  const y = h / 2 + (top - bottom) / 2;
  ctx.fillText(letter, w / 2, y);
  // Thicken the strokes a little so they hold up small
  ctx.strokeStyle = paint.inlay;
  ctx.lineWidth = w * 0.016;
  ctx.lineJoin = "round";
  ctx.strokeText(letter, w / 2, y);
  ctx.filter = "none";
}

interface PlaqueMaps {
  map: Texture;
  /** G: roughness, B: metalness */
  orm: Texture;
  bump: Texture;
}

function plaqueMaps(letter: string, anisotropy: number): PlaqueMaps {
  const make = (paint: Paint, blur = 0, srgb = false) => {
    const canvas = document.createElement("canvas");
    drawPlaque(canvas.getContext("2d")!, letter, paint, blur);
    const t = new CanvasTexture(canvas);
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    t.anisotropy = anisotropy;
    return t;
  };
  return {
    map: make({ ground: "#0a2670", ray: "#0b2877", inlay: "#f3d48e" }, 0, true),
    // G: roughness, B: metalness. Under the enamel, the engraved metal
    // catches the light through the blue; the inlay is polished brass
    orm: make({ ground: "rgb(0, 80, 120)", inlay: "rgb(0, 50, 255)" }),
    // The engraved rays are shallow; the inlay stands proud, soft-edged
    bump: make({ ground: "#000", ray: "#101010", inlay: "#fff" }, 2),
  };
}

// ---------------------------------------------------------------- motion

/** Which way the dreidel turns (about y) to show each face to the camera */
const faceAngle = (face: DreidelFace) => (DREIDEL_FACES.indexOf(face) * Math.PI) / 2;

/** Resting: turned a little so a second side shows, leaning back a touch */
const REST_TURN = -0.42;
const REST_TILT = { x: -0.1, z: 0.05 };
/** Hovered, it turns a little toward face-on and leans back, looking up */
const HOVER_TURN = 0.14;
const HOVER_TILT = -0.1;

const easeOut = (u: number, p: number) => 1 - Math.pow(1 - u, p);

// ---------------------------------------------------------------- scene

/**
 * A dark photo studio for the metal to reflect: softboxes overhead and to
 * either side in a dim navy room, so polished brass shows bright edges and
 * deep, clean flats rather than the even grey of a lit room.
 */
function studio(): { scene: Scene; dispose: () => void } {
  const scene = new Scene();
  const disposables: { dispose: () => void }[] = [];
  const room = new BoxGeometry(1, 1, 1);
  const roomMaterial = new MeshBasicMaterial({ color: new Color(0.012, 0.012, 0.03), side: BackSide });
  const walls = new Mesh(room, roomMaterial);
  walls.scale.set(16, 10, 16);
  walls.position.y = 3;
  scene.add(walls);
  disposables.push(room, roomMaterial);

  const plane = new PlaneGeometry(1, 1);
  disposables.push(plane);
  // A soft-edged panel: bright in the middle, falling off to its edges
  const glow = document.createElement("canvas");
  glow.width = 4;
  glow.height = 128;
  {
    const c = glow.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#000");
    g.addColorStop(0.3, "#fff");
    g.addColorStop(0.7, "#fff");
    g.addColorStop(1, "#000");
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 128);
  }
  const glowTexture = new CanvasTexture(glow);
  disposables.push(glowTexture);

  const softbox = (
    [r, g, b]: [number, number, number],
    size: [number, number],
    position: [number, number, number],
    soft = false
  ) => {
    const material = new MeshBasicMaterial({
      color: new Color(r, g, b),
      side: DoubleSide,
      map: soft ? glowTexture : null,
    });
    disposables.push(material);
    const m = new Mesh(plane, material);
    m.scale.set(size[0], size[1], 1);
    m.position.set(...position);
    m.lookAt(0, 1, 0);
    scene.add(m);
  };
  // Overhead, a little to the front
  softbox([5, 4.7, 4.2], [4, 3], [0, 6, 1.5]);
  // Warm key strip on the left
  softbox([6.5, 5.5, 4], [1.2, 5], [-5, 2.5, 2.5]);
  // Cooler, dimmer strip behind on the right
  softbox([2.6, 3, 4], [1, 5], [5, 2.5, -2]);
  // A tall soft panel in front, high up, so the faces the camera sees run
  // from light at the top to dark at the bottom
  softbox([1.2, 1.15, 1.1], [5, 5], [0, 4.2, 6], true);
  // Warm bounce off the floor
  softbox([0.32, 0.24, 0.14], [8, 8], [0, -2, 0]);

  return { scene, dispose: () => disposables.forEach((d) => d.dispose()) };
}

export async function createDreidel3D(canvas: HTMLCanvasElement, options: Options): Promise<Dreidel3D> {
  try {
    await document.fonts?.load(`bold 100px shofar`, "נגהשפ");
  } catch {
    // Draw with whatever Hebrew font there is
  }

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = studio();
  const envMap = pmrem.fromScene(room.scene, 0.02, 0.1, 100, { position: new Vector3(0, 1, 0) }).texture;
  room.dispose();
  scene.environment = envMap;
  scene.environmentIntensity = 1;

  const camera = new PerspectiveCamera(22, 1, 0.1, 50);

  // Warm key light from the upper left, casting a soft shadow
  const key = new DirectionalLight(new Color("#fff1d6"), 2.4);
  key.position.set(-1.6, 5, 2);
  key.target.position.set(0, 0.9, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.radius = 14;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 2, far: 10 });
  scene.add(key, key.target);
  // A cool rim from behind on the right, to draw the edges out of the dark
  const rim = new DirectionalLight(new Color("#c9d4ff"), 1.6);
  rim.position.set(3, 2.2, -3);
  scene.add(rim);

  // ---- the dreidel
  const brass = new MeshPhysicalMaterial({
    color: new Color("#e8bf6c"),
    metalness: 1,
    roughness: 0.1,
    clearcoat: 0.35,
    clearcoatRoughness: 0.08,
  });
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const dreidel = new Group();
  const body = new Mesh(bodyGeometry(), brass);
  const stem = new Mesh(stemGeometry(), brass);
  body.castShadow = stem.castShadow = true;
  dreidel.add(body, stem);

  const plaqueShape = new Shape();
  {
    const w = PLAQUE_W / 2;
    const h = PLAQUE_H / 2;
    const r = 0.05;
    plaqueShape.moveTo(-w + r, -h);
    plaqueShape.lineTo(w - r, -h);
    plaqueShape.quadraticCurveTo(w, -h, w, -h + r);
    plaqueShape.lineTo(w, h - r);
    plaqueShape.quadraticCurveTo(w, h, w - r, h);
    plaqueShape.lineTo(-w + r, h);
    plaqueShape.quadraticCurveTo(-w, h, -w, h - r);
    plaqueShape.lineTo(-w, -h + r);
    plaqueShape.quadraticCurveTo(-w, -h, -w + r, -h);
  }
  const plaqueGeometry = new ShapeGeometry(plaqueShape, 8);
  {
    const uv = plaqueGeometry.getAttribute("uv");
    const pos = plaqueGeometry.getAttribute("position");
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, pos.getX(i) / PLAQUE_W + 0.5, pos.getY(i) / PLAQUE_H + 0.5);
    }
  }

  const textures: Texture[] = [];
  const plaqueMaterials: MeshPhysicalMaterial[] = [];
  for (const face of DREIDEL_FACES) {
    const { letter } = dreidelOutcome(face, options.pe);
    const maps = plaqueMaps(letter, anisotropy);
    textures.push(maps.map, maps.orm, maps.bump);
    const material = new MeshPhysicalMaterial({
      color: 0xffffff,
      map: maps.map,
      roughness: 1,
      roughnessMap: maps.orm,
      metalness: 1,
      metalnessMap: maps.orm,
      bumpMap: maps.bump,
      bumpScale: 1.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.06,
    });
    plaqueMaterials.push(material);
    const plaque = new Mesh(plaqueGeometry, material);
    // Face i looks along +z after the dreidel turns by faceAngle(i)
    const holder = new Group();
    holder.rotation.y = -faceAngle(face);
    plaque.position.set(0, PLAQUE_Y, HALF + 0.0015);
    holder.add(plaque);
    dreidel.add(holder);
  }

  const pivot = new Group(); // at the point, so tilting rocks it on its point
  pivot.add(dreidel);
  scene.add(pivot);

  // ---- the floor: only its shadow shows, plus a soft contact shade
  const floorMaterial = new ShadowMaterial({ opacity: 0.55, color: new Color("#000005") });
  const floor = new Mesh(new PlaneGeometry(8, 8), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const contactCanvas = document.createElement("canvas");
  contactCanvas.width = contactCanvas.height = 64;
  {
    const c = contactCanvas.getContext("2d")!;
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(0,0,0,0.6)");
    g.addColorStop(0.5, "rgba(0,0,0,0.2)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }
  const contactTexture = new CanvasTexture(contactCanvas);
  textures.push(contactTexture);
  const contact = new Mesh(
    new PlaneGeometry(0.5, 0.5),
    new MeshBasicMaterial({ color: 0x000000, transparent: true, alphaMap: contactTexture, depthWrite: false })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  scene.add(contact);

  // ---- framing
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  camera.position.set(0, 1.75, 6.4);
  camera.lookAt(0, 1.1, 0);
  resize();

  // ---- state
  let turn = faceAngle(options.face) + REST_TURN; // spin about the axis
  let hoverAmount = 0;
  let hoverTarget = 0;
  let hoverVelocity = 0;
  let spinAnim: { from: number; to: number; start: number; duration: number } | null = null;
  let visible = true;
  let raf = 0;
  let last = 0;

  const qSpin = new Quaternion();
  const qTilt = new Quaternion();
  const axis = new Vector3();
  const Y = new Vector3(0, 1, 0);

  const pose = (now: number) => {
    let tiltX = REST_TILT.x + HOVER_TILT * hoverAmount;
    let tiltZ = REST_TILT.z;
    let angle = turn;
    let shiftX = 0;
    let shiftZ = 0;
    if (spinAnim) {
      const u = Math.min(1, (now - spinAnim.start) / spinAnim.duration);
      angle = spinAnim.from + (spinAnim.to - spinAnim.from) * easeOut(u, 2.6);
      // Wobble: the axis leans further as it slows and circles round
      // (precession), then straightens up to rest
      const wobble = 0.26 * u * u * (1 - u) * 6.75 + 0.04 * Math.sin(Math.PI * u);
      const precession = 2 * Math.PI * 2.4 * easeOut(u, 1.8);
      // Fade the resting lean out at the start and back in at the end
      const rest = Math.abs(2 * u - 1) ** 2;
      tiltX = (REST_TILT.x + HOVER_TILT * hoverAmount) * rest + wobble * Math.cos(precession);
      tiltZ = REST_TILT.z * rest + wobble * Math.sin(precession);
      // The point wanders a little as it wobbles
      shiftX = -0.18 * wobble * Math.sin(precession);
      shiftZ = 0.18 * wobble * Math.cos(precession);
      if (u >= 1) {
        turn = spinAnim.to;
        spinAnim = null;
      }
    }
    qSpin.setFromAxisAngle(Y, angle + HOVER_TURN * hoverAmount);
    const lean = Math.hypot(tiltX, tiltZ);
    if (lean > 1e-6) qTilt.setFromAxisAngle(axis.set(tiltX / lean, 0, tiltZ / lean), lean);
    else qTilt.identity();
    pivot.quaternion.multiplyQuaternions(qTilt, qSpin);
    pivot.position.set(shiftX, 0, shiftZ);
    contact.position.x = shiftX;
    contact.position.z = shiftZ;
  };

  const step = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    // Critically damped spring for the hover turn
    const k = 90;
    const c = 2 * Math.sqrt(k);
    hoverVelocity += (k * (hoverTarget - hoverAmount) - c * hoverVelocity) * dt;
    hoverAmount += hoverVelocity * dt;
    const settled = Math.abs(hoverTarget - hoverAmount) < 1e-3 && Math.abs(hoverVelocity) < 1e-2;
    if (settled) {
      hoverAmount = hoverTarget;
      hoverVelocity = 0;
    }
    pose(now);
    if (visible) renderer.render(scene, camera);
    if (spinAnim || !settled) raf = requestAnimationFrame(step);
    else last = 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver(([entry]) => {
    const was = visible;
    visible = entry.isIntersecting;
    if (visible && !was) {
      resize();
      kick();
    }
  });
  observer.observe(canvas);
  const resizeObserver = new ResizeObserver(() => {
    resize();
    kick();
  });
  resizeObserver.observe(canvas);

  const onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    options.onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  pose(performance.now());
  // Compile the shaders off the main thread where the browser can, so
  // scrolling doesn't stutter as it appears
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);

  return {
    spin(face, duration) {
      const now = performance.now();
      if (spinAnim) pose(now);
      // Several whole turns, then on round to the face
      let to = faceAngle(face) + REST_TURN;
      while (to < turn + 2 * Math.PI * 5) to += 2 * Math.PI;
      spinAnim = { from: turn, to, start: now, duration };
      kick();
    },
    show(face) {
      spinAnim = null;
      turn = faceAngle(face) + REST_TURN;
      kick();
    },
    hover(on) {
      hoverTarget = on ? 1 : 0;
      kick();
    },
    dispose() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      body.geometry.dispose();
      stem.geometry.dispose();
      plaqueGeometry.dispose();
      floor.geometry.dispose();
      contact.geometry.dispose();
      (contact.material as MeshBasicMaterial).dispose();
      brass.dispose();
      floorMaterial.dispose();
      plaqueMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
