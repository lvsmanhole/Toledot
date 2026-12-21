// The cherubim as Ezekiel describes them (Ezekiel 1:5–18; 10:9–22, where he says "I knew that they
// were the cherubims"):
//   - "they had the likeness of a man" (1:5)
//   - "every one had four faces": a man, a lion on the right side, an ox on the left side, an eagle
//     (1:10; Ezekiel 10:14 names the ox-face "the face of a cherub")
//   - "four wings": two "stretched upward ... joined one to another", two "covered their bodies" (1:11)
//   - "straight feet ... the sole of a calf's foot ... like the colour of burnished brass" (1:7)
//   - "the hands of a man under their wings on their four sides" (1:8)
//   - "like burning coals of fire ... out of the fire went forth lightning" (1:13)
//   - a "wheel in the middle of a wheel", "like unto the colour of a beryl", rings "so high that they
//     were dreadful" and "full of eyes" (1:16, 1:18); body, wings and wheels "full of eyes" (10:12)
// Built procedurally as burnished-bronze sculpture; one creature is about 6 units tall at scale 1.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { flame } from "./effects.js";
import { GOLD, STONES, STONE_NAMES } from "./mountain.js";
import { rng } from "../engine/noise.js";

function bronze() {
  return new THREE.MeshStandardMaterial({ color: 0xb8823e, metalness: 0.92, roughness: 0.28, emissive: 0x7a2c08, emissiveIntensity: 0.6, transparent: true });
}

const strip = (g) => { g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g; };

// ---------------------------------------------------------------- the four faces (each built facing +z)
function manHead() {
  const skull = new THREE.SphereGeometry(0.32, 20, 16);
  skull.scale(0.9, 1.1, 0.95);
  const nose = new THREE.ConeGeometry(0.06, 0.16, 8);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, -0.02, 0.33);
  const brow = new THREE.BoxGeometry(0.42, 0.05, 0.08);
  brow.translate(0, 0.1, 0.27);
  const beard = new THREE.ConeGeometry(0.2, 0.36, 12);
  beard.rotateX(Math.PI);
  beard.translate(0, -0.36, 0.14);
  return mergeGeometries([skull, nose, brow, beard].map(strip));
}

function lionHead() {
  const head = new THREE.SphereGeometry(0.3, 18, 14);
  head.scale(1, 0.95, 1.05);
  const muzzle = new THREE.BoxGeometry(0.26, 0.2, 0.22);
  muzzle.translate(0, -0.08, 0.3);
  const parts = [head, muzzle];
  // the mane: a ring of tufts radiating around the face
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const tuft = new THREE.ConeGeometry(0.1, 0.36, 6);
    tuft.rotateZ(-a);
    tuft.translate(Math.sin(a) * 0.38, Math.cos(a) * 0.38, -0.04);
    parts.push(tuft);
  }
  for (const s of [-1, 1]) {
    const ear = new THREE.SphereGeometry(0.07, 8, 6);
    ear.translate(s * 0.2, 0.28, 0.02);
    parts.push(ear);
  }
  return mergeGeometries(parts.map(strip));
}

function oxHead() {
  const head = new THREE.SphereGeometry(0.28, 18, 14);
  head.scale(0.95, 1, 1.35);
  head.translate(0, 0, 0.08);
  const muzzle = new THREE.CylinderGeometry(0.17, 0.2, 0.2, 14);
  muzzle.rotateX(Math.PI / 2);
  muzzle.translate(0, -0.1, 0.42);
  const parts = [head, muzzle];
  for (const s of [-1, 1]) {
    // horns sweeping out and up
    const horn = new THREE.TorusGeometry(0.22, 0.045, 6, 12, Math.PI * 0.6);
    horn.rotateZ(s > 0 ? -0.2 : Math.PI + 0.2);
    horn.translate(s * 0.42, 0.18, 0);
    parts.push(horn);
    const ear = new THREE.ConeGeometry(0.06, 0.18, 6);
    ear.rotateZ(s * Math.PI / 2);
    ear.translate(s * 0.32, 0.06, -0.02);
    parts.push(ear);
  }
  return mergeGeometries(parts.map(strip));
}

function eagleHead() {
  const head = new THREE.SphereGeometry(0.27, 18, 14);
  head.scale(0.9, 1, 1.1);
  const beak = new THREE.ConeGeometry(0.09, 0.32, 8);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0, 0.36);
  const hook = new THREE.ConeGeometry(0.05, 0.16, 6);
  hook.rotateX(Math.PI);
  hook.translate(0, -0.08, 0.5);
  const crest = new THREE.ConeGeometry(0.16, 0.34, 8);
  crest.rotateX(-Math.PI / 2 - 0.5);
  crest.translate(0, 0.16, -0.22);
  return mergeGeometries([head, beak, hook, crest].map(strip));
}

// ---------------------------------------------------------------- wings, built from overlapping feathers
// a long feather that tapers to a point, lying along +x from the origin
function pointedFeather(len, w) {
  const g = new THREE.BufferGeometry();
  const h = w / 2;
  const p = [0, -h * 0.7, 0, len * 0.72, -h, 0, len, 0, 0, len * 0.72, h, 0, 0, h * 0.7, 0];
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setIndex([0, 1, 3, 0, 3, 4, 1, 2, 3]);
  return g;
}

function wingGeometry(length, pointed = false) {
  const feathers = [];
  const n = pointed ? 15 : 11;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const len = length * (0.45 + 0.55 * Math.sin(k * Math.PI * 0.5 + 0.35));
    const f = pointed ? pointedFeather(len, 0.36) : new THREE.PlaneGeometry(len, 0.32, 1, 1);
    if (!pointed) f.translate(len / 2, 0, 0);
    f.rotateZ(-0.55 + k * 0.62); // fan of feathers
    f.translate(k * length * 0.12, -k * 0.5, k * 0.01);
    feathers.push(strip(f));
  }
  const bone = new THREE.CylinderGeometry(0.05, 0.08, length * 0.75, 6);
  bone.rotateZ(Math.PI / 2);
  bone.translate(length * 0.37, 0.05, 0);
  feathers.push(strip(bone));
  return mergeGeometries(feathers);
}

// ---------------------------------------------------------------- the wheel within a wheel, full of eyes
function eyePoints(positions, size = 1) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
  const seeds = new Float32Array(positions.length / 3).map((_, i) => (i * 0.6180339) % 1);
  geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uShow: { value: 0 }, uPixelRatio: { value: 1 }, uSize: { value: size } },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uTime, uShow, uPixelRatio, uSize;
      varying float vA;
      void main() {
        // eyes open and close at their own pace
        float blink = smoothstep(0.0, 0.15, abs(sin(uTime * (0.4 + seed * 0.6) + seed * 40.0)));
        vA = uShow * blink;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPixelRatio * uSize * 90.0 / -mv.z * vA;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p * vec2(1.0, 1.7));
        float white = smoothstep(0.5, 0.35, d);
        float iris = smoothstep(0.22, 0.12, length(p));
        vec3 col = mix(vec3(1.0, 0.92, 0.75), vec3(0.15, 0.35, 0.3), iris) * white;
        float a = white * vA;
        if (a < 0.02) discard;
        gl_FragColor = vec4(col * 1.6, a);
      }
    `,
    transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

export function wheel(radius) {
  const group = new THREE.Group();
  const beryl = new THREE.MeshStandardMaterial({ color: 0x9fd2b4, metalness: 0.7, roughness: 0.25, emissive: 0x2a5a40, emissiveIntensity: 0.5, transparent: true });
  const outer = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.045, 10, 96), beryl);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.97, radius * 0.04, 10, 96), beryl);
  inner.rotation.y = Math.PI / 2; // the wheel in the middle of the wheel, crosswise
  const hubs = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.08, 12, 10), beryl);
  const spokes = [];
  for (let i = 0; i < 8; i++) {
    const s = new THREE.CylinderGeometry(radius * 0.012, radius * 0.012, radius * 1.94, 5);
    s.rotateZ((i / 8) * Math.PI);
    spokes.push(strip(s));
  }
  const spokeMesh = new THREE.Mesh(mergeGeometries(spokes), beryl);
  group.add(outer, inner, hubs, spokeMesh);
  const eyes = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    eyes.push(Math.cos(a) * radius, Math.sin(a) * radius, radius * 0.05);
    eyes.push(0, Math.sin(a) * radius * 0.97, Math.cos(a) * radius * 0.97 + 0.0);
  }
  const eyeMesh = eyePoints(eyes, radius * 0.06);
  group.add(eyeMesh);
  return { group, materials: [beryl], eyes: eyeMesh };
}

// ---------------------------------------------------------------- every precious stone thy covering
// "every precious stone was thy covering, the sardius, topaz, and the diamond, the beryl, the onyx, and the
// jasper, the sapphire, and the emerald, and the carbuncle, and gold" (Ezekiel 28:13). The nine are set in
// gold on the breast, three rows of three in that order, reading left to right and top to bottom as seen
// from in front; smaller stones of all nine, and gold, are sown over the robe and the wings.
function coveringStones({ body, wings, legY, torsoRadius, seed }) {
  const random = rng(seed * 7 + 101);
  const base = legY + 0.1; // the torso's foot
  const gold = new THREE.MeshStandardMaterial({ color: new THREE.Color(...GOLD), metalness: 1, roughness: 0.22, emissive: new THREE.Color(...GOLD), emissiveIntensity: 0.25, transparent: true });
  // the breastplate: a curved plate of gold, a bezel round each stone
  const plateR = torsoRadius(1.64) + 0.025;
  const plate = new THREE.CylinderGeometry(plateR, plateR, 0.7, 14, 1, true, -0.72, 1.44);
  plate.translate(0, base + 1.64, 0);
  const goldParts = [strip(plate)];
  const anchors = [];
  const gemMaterials = [];
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const theta = (col - 1) * 0.42; // +z is the front; x grows to the viewer's right
    const y = base + 1.86 - row * 0.22;
    const r = plateR + 0.035;
    const anchor = new THREE.Object3D();
    anchor.name = STONE_NAMES[i];
    anchor.position.set(Math.sin(theta) * r, y, Math.cos(theta) * r);
    anchor.rotation.y = theta;
    const bezel = new THREE.TorusGeometry(0.085, 0.017, 6, 16);
    bezel.rotateY(theta);
    bezel.translate(anchor.position.x, y, anchor.position.z);
    goldParts.push(strip(bezel));
    const color = new THREE.Color(...STONES[i]);
    const material = new THREE.MeshStandardMaterial({ color, emissive: color.clone(), emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.12, flatShading: true, transparent: true });
    const geo = new THREE.IcosahedronGeometry(0.08, 0);
    geo.scale(1, 1, 0.6);
    const gem = new THREE.Mesh(geo, material);
    anchor.add(gem);
    anchor.userData.gem = gem;
    body.add(anchor);
    anchors.push(anchor);
    gemMaterials.push(material);
  }
  const breastplate = new THREE.Mesh(mergeGeometries(goldParts), gold);
  body.add(breastplate);

  // the smaller stones, one colour per stone and every tenth of gold
  const sown = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
  const colorOf = (i) => new THREE.Color(...(i % 10 === 9 ? GOLD : STONES[i % 10]));
  const jewelGeo = new THREE.OctahedronGeometry(0.055, 0);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const at = new THREE.Vector3();
  const robe = new THREE.InstancedMesh(jewelGeo, sown, 40);
  for (let i = 0; i < 40; i++) {
    const y = 0.25 + random() * 1.95;
    let theta = (random() - 0.5) * Math.PI * 2;
    if (Math.abs(theta) < 0.85 && y > 1.15 && y < 2.1) theta += Math.PI; // the breastplate is there
    const r = torsoRadius(y) + 0.015;
    at.set(Math.sin(theta) * r, base + y, Math.cos(theta) * r);
    robe.setMatrixAt(i, m.compose(at, q.setFromAxisAngle(at.clone().setY(0).normalize(), random() * 3), one));
    robe.setColorAt(i, colorOf(i));
  }
  body.add(robe);
  const sownMeshes = [robe];
  for (const { wing } of wings) {
    const p = wing.geometry.attributes.position;
    const mesh = new THREE.InstancedMesh(jewelGeo, sown, 14);
    for (let i = 0; i < 14; i++) {
      at.fromBufferAttribute(p, Math.floor(random() * p.count));
      at.z = 0; // straddling the feathers, seen from either side
      mesh.setMatrixAt(i, m.compose(at, q.identity(), one));
      mesh.setColorAt(i, colorOf(i + 3));
    }
    wing.add(mesh);
    sownMeshes.push(mesh);
  }
  return { anchors, gemMaterials, gold, sown, sownMeshes, materials: [gold, sown, ...gemMaterials] };
}

// ---------------------------------------------------------------- the living creature
/**
 * options: scale, wheelSide (+1 / -1: which side its wheel stands), wingsJoin (how far the raised wings
 * reach sideways, so neighbours' tips can meet), seed;
 * stones: covered with the nine stones set in gold (Ezekiel 28:13), the breast clear of the hands;
 * pose: "ezekiel" (two wings up, two covering the body) or "covering" (all four spread wide and forward,
 * as over the mercy seat); wheel: false drops the wheel; wingEyes: "wing" sets each wing's eyes on that
 * wing, so they move with it (the default bakes them into the body's eyes at build time, as the Journey's
 * creatures were made); feathers: "pointed" gives the wings long tapering feathers in place of square cards.
 * The defaults are the creature of Ezekiel 1.
 * returns { group, set(show, time, reducedMotion, pixelRatio), parts } (parts: for anointedCherub)
 */
export function livingCreature({ scale = 1, wheelSide = 1, wingsJoin = 1, seed = 1, stones = false, pose = "ezekiel", wheel: withWheel = true, wingEyes = "body", feathers = "plain" } = {}) {
  const random = rng(seed);
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const metal = bronze();
  const dark = bronze();
  dark.color.set(0x5a3a1c);
  const materials = [metal, dark];

  // straight legs with the sole of a calf's foot
  const legY = 1.5;
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, legY, 10), metal);
    leg.position.set(s * 0.28, legY / 2 + 0.18, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 12), dark);
    hoof.position.set(s * 0.28, 0.1, 0.04);
    const cleft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.3), new THREE.MeshBasicMaterial({ color: 0x120a04, transparent: true }));
    cleft.position.set(s * 0.28, 0.1, 0.1);
    materials.push(cleft.material);
    body.add(leg, hoof, cleft);
    legs.push({ side: s, parts: [leg, hoof, cleft] });
  }
  // the likeness of a man: a robed torso
  const torsoPts = [[0.42, 0], [0.5, 0.4], [0.46, 1.2], [0.52, 1.9], [0.62, 2.35], [0.34, 2.6], [0.2, 2.72], [0, 2.75]];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts.map(([r, y]) => new THREE.Vector2(r, y)), 24), metal);
  torso.position.y = legY + 0.1;
  body.add(torso);
  const torsoRadius = (y) => {
    for (let i = 1; i < torsoPts.length; i++) {
      const [r1, y1] = torsoPts[i];
      if (y <= y1) { const [r0, y0] = torsoPts[i - 1]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); }
    }
    return 0;
  };
  const neckY = legY + 0.1 + 2.75;

  // four faces: man before, lion on the right, ox on the left, eagle behind (Ezekiel 1:10)
  const heads = new THREE.Group();
  heads.position.y = neckY + 0.36;
  for (const [geo, yaw] of [[manHead(), 0], [lionHead(), -Math.PI / 2], [oxHead(), Math.PI / 2], [eagleHead(), Math.PI]]) {
    const head = new THREE.Mesh(geo, metal);
    const holder = new THREE.Group();
    holder.rotation.y = yaw;
    head.position.z = 0.24;
    holder.add(head);
    heads.add(holder);
  }
  body.add(heads);

  // hands of a man under the wings, on the four sides (Ezekiel 1:8)
  // (with the stones on the breast, the hands go to the four corners, leaving the breast clear)
  const handYaws = stones ? [Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4, -Math.PI / 4] : [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  for (const yaw of handYaws) {
    const holder = new THREE.Group();
    holder.rotation.y = yaw;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.9, 8), metal);
    arm.position.set(0, legY + 2.0, 0.55);
    arm.rotation.x = 0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), metal);
    hand.scale.set(1, 1.3, 0.6);
    hand.position.set(0, legY + 1.6, 0.76);
    holder.add(arm, hand);
    body.add(holder);
  }

  // four wings: two stretched upward (to join their neighbours'), two covering the body (Ezekiel 1:11)
  const wingLen = 3.6;
  const wings = [];
  const shoulderY = legY + 2.45;
  for (const s of [-1, 1]) {
    const up = new THREE.Mesh(wingGeometry(wingLen * (0.9 + 0.25 * wingsJoin), feathers === "pointed"), metal);
    const upHolder = new THREE.Group();
    upHolder.name = s > 0 ? "wing-up-right" : "wing-up-left";
    upHolder.position.set(s * 0.4, shoulderY, -0.25);
    up.rotation.set(0, 0, s > 0 ? Math.PI / 2 - 0.45 : Math.PI / 2 + 0.45);
    upHolder.add(up);
    body.add(upHolder);
    wings.push({ holder: upHolder, wing: up, side: s, kind: "up" });
    const cover = new THREE.Mesh(wingGeometry(wingLen * 0.85, feathers === "pointed"), metal);
    const coverHolder = new THREE.Group();
    coverHolder.name = s > 0 ? "wing-cover-right" : "wing-cover-left";
    coverHolder.position.set(s * 0.45, shoulderY - 0.1, 0.1);
    cover.rotation.set(0, s > 0 ? -0.9 : Math.PI + 0.9, -Math.PI / 2 + 0.25 * s);
    if (pose === "covering") {
      // spread wide and reaching forward, the upper pair high, the lower pair beneath them; the left
      // wing is the right one mirrored
      up.rotation.set(0, -0.62 * s, 0.5 * s);
      cover.rotation.set(0, -1.0 * s, 0.02 * s);
      coverHolder.position.set(s * 0.45, shoulderY - 0.35, 0.05);
      up.scale.x = cover.scale.x = s;
    }
    coverHolder.add(cover);
    body.add(coverHolder);
    wings.push({ holder: coverHolder, wing: cover, side: s, kind: "cover" });
  }

  // eyes over body and wings (Ezekiel 10:12)
  const eyePositions = [];
  body.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const wingEyePoints = [];
  for (const { wing } of wings) {
    const p = wing.geometry.attributes.position;
    const own = [];
    for (let i = 0; i < 26; i++) {
      v.fromBufferAttribute(p, Math.floor(random() * p.count));
      if (wingEyes === "wing") own.push(v.x, v.y, v.z + 0.02);
      else {
        v.applyMatrix4(wing.matrixWorld);
        eyePositions.push(v.x, v.y, v.z + 0.02);
      }
    }
    if (own.length) {
      const pts = eyePoints(own, 0.22);
      wing.add(pts);
      wingEyePoints.push(pts);
    }
  }
  for (let i = 0; i < 40; i++) {
    let a = random() * Math.PI * 2;
    const y = legY + 0.3 + random() * 2.3;
    if (stones && Math.abs(a - Math.PI / 2) < 0.7) a += Math.PI; // not over the breastplate (+z is a = pi/2)
    eyePositions.push(Math.cos(a) * 0.52, y, Math.sin(a) * 0.52);
  }
  const bodyEyes = eyePoints(eyePositions, 0.22);
  body.add(bodyEyes);

  // every precious stone thy covering, set in gold (Ezekiel 28:13)
  const jewels = stones ? coveringStones({ body, wings, legY, torsoRadius, seed }) : null;
  if (jewels) materials.push(...jewels.materials);

  // the wheel beside it, upon the earth (Ezekiel 1:15), so high that it is dreadful
  let w = null;
  if (withWheel) {
    const R = 3.3;
    w = wheel(R);
    w.group.position.set(wheelSide * 3.8, R, 0.4);
    group.add(w.group);
    materials.push(...w.materials);
  }

  // fire going up and down among them, and lightning out of the fire (Ezekiel 1:13)
  const coals = [0, 1, 2].map((i) => {
    const f = flame({ width: 0.9, height: 1.6, gain: 1.1, seed: seed * 3 + i });
    group.add(f);
    return f;
  });
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(30 * 3), 3));
  const boltMat = new THREE.LineBasicMaterial({ color: new THREE.Color(3, 2.6, 2), transparent: true });
  const bolt = new THREE.Line(boltGeo, boltMat);
  bolt.frustumCulled = false;
  group.add(bolt);
  const glow = new THREE.PointLight(0xff9040, 0, 30 * scale, 1.4);
  glow.position.y = legY + 1.5;
  group.add(glow);

  group.scale.setScalar(scale);
  let nextBolt = 0;
  let boltOn = 0;
  return {
    group,
    set(show, time, reducedMotion = false, pixelRatio = 1) {
      group.visible = show > 0.005;
      if (!group.visible) return;
      for (const m of materials) m.opacity = show;
      const coal = 0.45 + 0.35 * Math.sin(time * 2.3 + seed) + 0.2 * Math.sin(time * 7.1 + seed * 3);
      metal.emissiveIntensity = coal * 0.9;
      dark.emissiveIntensity = coal * 0.5;
      glow.intensity = show * (20 + 40 * coal);
      for (const pts of w ? [bodyEyes, ...wingEyePoints, w.eyes] : [bodyEyes, ...wingEyePoints]) {
        pts.material.uniforms.uTime.value = time;
        pts.material.uniforms.uShow.value = show;
        pts.material.uniforms.uPixelRatio.value = pixelRatio;
      }
      // the wheel turns slowly; the wings breathe
      if (w) w.group.rotation.z = reducedMotion ? 0 : time * 0.25 * -wheelSide;
      const beat = reducedMotion ? 0 : Math.sin(time * 0.9 + seed) * 0.06;
      for (const wg of wings) wg.holder.rotation.z = wg.kind === "up" || pose === "covering" ? wg.side * beat : 0;
      coals.forEach((f, i) => {
        f.material.uniforms.uTime.value = time;
        f.material.uniforms.uAmount.value = show;
        f.position.set(Math.sin(time * 0.7 + i * 2.1) * 1.2, legY + 1.2 + ((time * 0.6 + i / 3) % 1) * 3.2, 0.9 + Math.cos(time * 0.5 + i) * 0.4);
      });
      // lightning: a jagged stroke from the fire to the wheel, now and then
      if (time > nextBolt) {
        nextBolt = time + 0.6 + Math.random() * 2.2;
        boltOn = 1;
        const p = boltGeo.attributes.position;
        const a = new THREE.Vector3(0, legY + 2 + Math.random(), 0.8);
        const b = new THREE.Vector3(wheelSide * (2.4 + Math.random() * 2), 1 + Math.random() * 4, (Math.random() - 0.5) * 2);
        for (let i = 0; i < 30; i++) {
          const k = i / 29;
          const j = i === 0 || i === 29 ? 0 : 0.35;
          p.setXYZ(i, a.x + (b.x - a.x) * k + (Math.random() - 0.5) * j, a.y + (b.y - a.y) * k + (Math.random() - 0.5) * j, a.z + (b.z - a.z) * k + (Math.random() - 0.5) * j);
        }
        p.needsUpdate = true;
      }
      boltOn = Math.max(0, boltOn - 0.12);
      boltMat.opacity = boltOn * show;
      bolt.visible = boltOn > 0.02;
      glow.intensity += boltOn * 200 * show;
    },
    parts: { body, metal, dark, materials, legs, wings, legY, shoulderY, bodyEyes, wingEyePoints, coals, bolt, boltMat, glow, jewels },
  };
}


// ---------------------------------------------------------------- the anointed cherub that covereth
// "Thou art the anointed cherub that covereth ... thou wast upon the holy mountain of God; thou hast walked
// up and down in the midst of the stones of fire" (Ezekiel 28:14). The living creature, walking rather than
// borne by a wheel, wings spread to cover, covered with the nine stones in gold; the greatest and brightest.
// Then "lifted up because of thy beauty" (28:17), "a fire from the midst of thee, it shall devour thee, and
// I will bring thee to ashes upon the earth" (28:18).
const C = (...rgb) => new THREE.Color(...rgb);
const BRONZE = C(0xb8823e);
const BRONZE_GLOW = C(0x7a2c08);
const GOLDEN = C(1.0, 0.74, 0.32);
const GOLDEN_GLOW = C(0.85, 0.45, 0.1);
const WHITE_GOLD = C(1.0, 0.96, 0.85);
const WHITE_GLOW = C(1.0, 0.93, 0.75);
const CHAR = C(0.09, 0.075, 0.065);
const EMBER = C(1.0, 0.32, 0.05);
const ASH = C(0.36, 0.35, 0.34);
const STONE_DARK = C(0.07, 0.07, 0.07);
const LIGHT_WARM = C(0xffc070);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

/**
 * returns { group, stoneAnchors (nine Object3Ds named for the stones, in the order of Ezekiel 28:13),
 *   set({ show, time, glory, pride, burn, ash, walk, music, reducedMotion, pixelRatio }) }.
 * set is pure in its inputs (only the inherited lightning keeps its own random timer); the scene moves
 * the group along the walk itself, walk is only the phase of the stride.
 */
export function anointedCherub({ scale = 2.2, seed = 11 } = {}) {
  const creature = livingCreature({ scale, seed, stones: true, pose: "covering", wheel: false, wingEyes: "wing", feathers: "pointed" });
  const { group } = creature;
  const { body, metal, dark, legs, wings, legY, bodyEyes, wingEyePoints, coals, boltMat, bolt, glow, jewels } = creature.parts;
  // the creature's own coals give way to the fire from his midst: not drawn at all
  for (const f of coals) f.visible = false;
  // no lightning: with no wheel it has nothing to strike toward, and in his glory nothing about him threatens
  metal.side = THREE.DoubleSide; // the spread wings are seen from beneath as well as above
  // gold that keeps its colour in a bright sky: less of the sky's reflection, so its own warmth shows
  metal.envMapIntensity = 0.4;
  dark.envMapIntensity = 0.4;
  jewels.gold.envMapIntensity = 0.7;
  // his own light stands a little before him, so it lights his front evenly instead of glaring on a wing
  glow.position.set(0, legY + 2.2, 2.6);

  // the legs swing from the hip
  const hips = legs.map(({ side, parts }) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.28, legY + 0.18, 0);
    for (const part of parts) part.position.sub(hip.position);
    hip.add(...parts);
    body.add(hip);
    return { hip, side };
  });

  // the nine stones leave the breast when he falls: each is carried by the group, placed from its anchor
  const scatter = rng(seed * 13 + 5);
  const stones = jewels.anchors.map((anchor) => {
    const gem = anchor.userData.gem;
    group.add(gem);
    const a = scatter() * Math.PI * 2;
    const r = 1.0 + scatter() * 1.8;
    return { anchor, gem, base: STONES[jewels.anchors.indexOf(anchor)], to: new THREE.Vector3(Math.cos(a) * r, 0.06, Math.sin(a) * r), spin: (scatter() - 0.5) * 6 };
  });

  // the fire from his midst
  const fires = [0, 1, 2, 3, 4, 5].map((i) => {
    const f = flame({ width: 1.1, height: 2.2, gain: 1.0, seed: seed * 5 + i });
    group.add(f);
    return f;
  });

  const col = new THREE.Color();
  const em = new THREE.Color();
  const home = new THREE.Vector3();
  return {
    group,
    stoneAnchors: jewels.anchors,
    /** the gold of the breastplate and settings, for a scene that makes it shine after set() */
    gold: jewels.gold,
    /** his own light, for a scene that softens it in a close view after set() */
    light: glow,
    set({ show = 1, time = 0, glory = 1, pride = 0, burn = 0, ash = 0, walk = 0, music = 0, reducedMotion = false, pixelRatio = 1 } = {}) {
      creature.set(show, time, reducedMotion, pixelRatio);
      if (!group.visible) return;
      const live = 1 - ash;
      const fire = clamp01(burn * 3) * (1 - 0.3 * burn) * live;
      const shimmer = music * glory * (1 - burn);

      // the metal: bronze made bright gold in glory, white-gold and harsh in pride, char in the fire, ash
      col.copy(BRONZE).lerp(GOLDEN, glory).lerp(WHITE_GOLD, 0.6 * pride).lerp(CHAR, burn).lerp(ASH, ash);
      em.copy(BRONZE_GLOW).lerp(GOLDEN_GLOW, glory).lerp(WHITE_GLOW, pride).lerp(EMBER, burn);
      const bright = ((0.16 + 0.16 * glory + 0.5 * shimmer) * (1 + 1.6 * pride) * (1 - burn) + 2.2 * burn * (1 - burn) + 0.15 * burn) * live;
      metal.color.copy(col);
      metal.emissive.copy(em);
      metal.emissiveIntensity = bright;
      metal.roughness = THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.28, 0.3, glory), 0.08, pride), 0.6, burn) * live + ash;
      metal.metalness = THREE.MathUtils.lerp(0.92, 0.6, burn) * live;
      dark.color.copy(col).multiplyScalar(0.55);
      dark.emissive.copy(em);
      dark.emissiveIntensity = bright * 0.5;
      dark.roughness = metal.roughness;
      dark.metalness = metal.metalness;

      const { gold, sown } = jewels;
      gold.color.setRGB(...GOLD).lerp(WHITE_GOLD, 0.5 * pride).lerp(CHAR, burn).lerp(ASH, ash);
      gold.emissive.setRGB(...GOLD).lerp(WHITE_GLOW, pride).lerp(EMBER, burn);
      gold.emissiveIntensity = ((0.25 + 0.35 * glory + 0.4 * shimmer) * (1 + pride) * (1 - burn) + 1.2 * burn * (1 - burn)) * live;
      gold.roughness = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.22, 0.08, pride), 0.7, burn) * live + ash;
      gold.metalness = THREE.MathUtils.lerp(1, 0.5, burn) * live;
      sown.color.setScalar((0.75 + 0.35 * glory + 0.3 * shimmer) * (1 + 0.6 * pride) * (1 - 0.75 * burn) * live + 0.12 * ash);

      // the body: a stride, the chin lifted in pride, and at the last a low heap
      const stride = reducedMotion ? 0 : Math.sin(walk * Math.PI * 2) * 0.32 * live;
      for (const { hip, side } of hips) hip.rotation.x = side * stride;
      const heap = smooth(ash);
      body.position.y = reducedMotion ? 0 : Math.abs(Math.sin(walk * Math.PI * 2)) * 0.06 * live;
      body.rotation.x = -0.06 * pride * live;
      body.scale.set(1 + 0.35 * heap, 1 - 0.85 * heap, 1 + 0.35 * heap);
      const beat = reducedMotion ? 0 : Math.sin(time * 0.9 + seed) * 0.06;
      for (const wg of wings) wg.holder.rotation.z = wg.side * (beat * live + 0.12 * pride * live - 0.6 * ash);
      body.updateMatrix();

      // the nine stones: glowing, sharpening in pride, dark and scattered in the ashes
      const fall = smooth(ash);
      for (const { anchor, gem, base, to, spin } of stones) {
        const m = gem.material;
        m.color.setRGB(...base).lerp(STONE_DARK, 0.85 * ash);
        m.emissive.setRGB(...base);
        m.emissiveIntensity = (0.45 + 0.4 * glory + 0.6 * shimmer) * (1 + 2 * pride) * (1 - 0.7 * burn) * live;
        m.roughness = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.12, 0.03, pride), 0.9, ash);
        home.copy(anchor.position).applyMatrix4(body.matrix);
        gem.position.copy(home).lerp(to, fall);
        gem.rotation.set(body.rotation.x + spin * fall, anchor.rotation.y, spin * 0.5 * fall);
      }

      // the eyes close in the ashes; the creature's own coals give way to the fire from his midst
      for (const pts of [bodyEyes, ...wingEyePoints]) pts.material.uniforms.uShow.value = show * live * (1 - 0.6 * burn);
      for (const f of coals) f.material.uniforms.uAmount.value = 0;
      const sy = body.scale.y;
      fires.forEach((f, i) => {
        const k = i / fires.length;
        const phase = reducedMotion ? k : (time * 0.5 + k) % 1;
        const a = i * 2.4;
        const r = 0.35 * (1 - 0.3 * phase);
        f.position.set(Math.sin(a) * r, (legY + 0.6 + phase * 3.8) * sy, Math.cos(a) * r + 0.1);
        f.material.uniforms.uTime.value = time;
        f.material.uniforms.uAmount.value = show * fire * (1 - 0.5 * phase);
      });

      // no lightning (see above); the light follows the metal
      boltMat.opacity = 0;
      bolt.visible = false;
      glow.color.copy(LIGHT_WARM).lerp(WHITE_GOLD, pride).lerp(EMBER, burn);
      glow.intensity = show * live * (25 + 35 * glory + 40 * shimmer + 80 * pride + 90 * fire);
    },
  };
}
