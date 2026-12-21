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
import { NOISE, rng } from "../engine/noise.js";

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
function wingGeometry(length) {
  const feathers = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const len = length * (0.45 + 0.55 * Math.sin(k * Math.PI * 0.5 + 0.35));
    const f = new THREE.PlaneGeometry(len, 0.32, 1, 1);
    f.translate(len / 2, 0, 0);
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
 * as over the mercy seat); wheel: false drops the wheel. The defaults are the creature of Ezekiel 1.
 * returns { group, set(show, time, reducedMotion, pixelRatio), parts } (parts: for anointedCherub)
 */
export function livingCreature({ scale = 1, wheelSide = 1, wingsJoin = 1, seed = 1, stones = false, pose = "ezekiel", wheel: withWheel = true } = {}) {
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
    const up = new THREE.Mesh(wingGeometry(wingLen * (0.9 + 0.25 * wingsJoin)), metal);
    const upHolder = new THREE.Group();
    upHolder.name = s > 0 ? "wing-up-right" : "wing-up-left";
    upHolder.position.set(s * 0.4, shoulderY, -0.25);
    up.rotation.set(0, 0, s > 0 ? Math.PI / 2 - 0.45 : Math.PI / 2 + 0.45);
    upHolder.add(up);
    body.add(upHolder);
    wings.push({ holder: upHolder, wing: up, side: s, kind: "up" });
    const cover = new THREE.Mesh(wingGeometry(wingLen * 0.85), metal);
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
  for (const { wing } of wings) {
    const p = wing.geometry.attributes.position;
    for (let i = 0; i < 26; i++) {
      v.fromBufferAttribute(p, Math.floor(random() * p.count)).applyMatrix4(wing.matrixWorld);
      eyePositions.push(v.x, v.y, v.z + 0.02);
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
      for (const pts of w ? [bodyEyes, w.eyes] : [bodyEyes]) {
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
    parts: { body, metal, dark, materials, legs, wings, legY, shoulderY, bodyEyes, coals, bolt, boltMat, glow, jewels },
  };
}



// ---------------------------------------------------------------- the anointed cherub that covereth
// "Thou art the anointed cherub that covereth ... thou wast upon the holy mountain of God; thou hast walked
// up and down in the midst of the stones of fire" (Ezekiel 28:14). Built on its own (the Journey's creatures
// above are untouched), after Ezekiel 1 and 10, as the greatest of them: a robed body of chased gold with
// mass; straight legs and calf's feet of burnished brass that sparkle (1:7); one head with four faces, a man
// before, a lion on the right side, an ox on the left side, an eagle behind (1:10); four great wings of
// layered feathers, two stretched upward and out, two covering his body (1:11); the hands of a man under
// the wings on the four sides (1:8); eyes on the wings (10:12); and every precious stone his covering, the
// nine of 28:13 cut and set in gold on his breast, with smaller stones in the bands of his robe and wings.
// Then "lifted up because of thy beauty" (28:17), "a fire from the midst of thee ... ashes" (28:18).
// About 6 units tall at scale 1; detail "low" for phones.

const C = (...rgb) => new THREE.Color(...rgb);
const GOLD_DIM = C(0.55, 0.4, 0.18);
const GOLDEN = C(1.0, 0.72, 0.3);
const GOLDEN_GLOW = C(0.85, 0.42, 0.08);
const WHITE_GOLD = C(1.0, 0.96, 0.85);
const WHITE_GLOW = C(1.0, 0.93, 0.75);
const CHAR = C(0.09, 0.075, 0.065);
const EMBER = C(1.0, 0.32, 0.05);
const ASH = C(0.2, 0.195, 0.19); // (a grey that stays grey in the dusk, not pale)
const STONE_DARK = C(0.07, 0.07, 0.07);
const LIGHT_WARM = C(0xffc070);
const BRASS = C(1.0, 0.62, 0.28);
const PLATE = [0.95, 0.62, 0.17]; // the breastplate, a deeper gold than the robe
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

// The nine as the cherub wears them: true, saturated stone colours (the Journey's river jewels keep the
// paler STONES of kit/mountain.js). kind: "cut" (faceted, transparent stones) or "cab" (a polished dome, for
// the opaque onyx and jasper); band / mottle: vertex colours for those two.
export const CHERUB_GEMS = [
  { name: "sardius", color: [0.32, 0.004, 0.004], glow: 0.9, kind: "cut" },
  { name: "topaz", color: [0.9, 0.42, 0.015], glow: 0.4, kind: "cut" },
  { name: "diamond", color: [0.92, 0.94, 0.98], glow: 0.3, kind: "cut", diamond: true },
  { name: "beryl", color: [0.03, 0.4, 0.3], glow: 0.6, kind: "cut" },
  { name: "onyx", color: [0.02, 0.018, 0.018], glow: 0.0, kind: "cab", band: [0.92, 0.9, 0.86] },
  { name: "jasper", color: [0.38, 0.03, 0.02], glow: 0.12, kind: "cab", mottle: [0.06, 0.22, 0.07] },
  { name: "sapphire", color: [0.004, 0.012, 0.42], glow: 0.9, kind: "cut" },
  { name: "emerald", color: [0.004, 0.26, 0.045], glow: 0.75, kind: "cut" },
  { name: "carbuncle", color: [0.62, 0.02, 0.003], glow: 1.5, kind: "cut" },
];

// ---------------------------------------------------------------- engraved gold
// A procedural relief in the shader: a height h (1 plain, 0 in a groove) darkens and roughens the grooves
// and tilts the normal (as three's bump map does, from screen-space derivatives); the pattern fades out
// where it would be finer than a pixel, so it never shimmers at a distance.
const ENGRAVINGS = {
  // chased lattice with a small boss in each lozenge (the robe, sleeves, legs)
  robe: /* glsl */ `
    float engraving() {
      float ang = atan(vEng.x, vEng.z) / 6.2831853;
      vec2 q = vec2(ang * 28.0, vEng.y * 7.0);
      float a = fract(q.x + q.y), b = fract(q.x - q.y);
      float d = min(min(a, 1.0 - a), min(b, 1.0 - b));
      float px = fwidth(q.y);
      float groove = 1.0 - smoothstep(0.035, 0.035 + max(px, 0.02), d);
      float boss = smoothstep(0.16, 0.1, length(vec2(a, b) - 0.5));
      float fade = 1.0 - smoothstep(0.12, 0.45, px);
      return clamp(1.0 - (0.85 * groove - 0.25 * boss) * fade, 0.0, 1.2);
    }`,
  // filigree rosettes (the breastplate)
  plate: /* glsl */ `
    float engraving() {
      vec2 q = vEng.xy * 26.0;
      vec2 f = fract(q) - 0.5;
      float r = length(f);
      float ang = atan(f.y, f.x);
      float curl = 0.5 + 0.5 * cos(r * 38.0 - ang * 2.0);
      float px = fwidth(q.x);
      float h = mix(1.0, 0.35 + 0.65 * curl, smoothstep(0.5, 0.25, r));
      return mix(h, 1.0, smoothstep(0.12, 0.45, px));
    }`,
  // the vane of a feather: its shaft and the barbs running out from it
  feather: /* glsl */ `
    float engraving() {
      float shaft = smoothstep(0.1, 0.0, abs(vF.y));
      float barbs = 0.5 + 0.5 * sin((vF.x * 1.0 - abs(vF.y) * 0.32) * 90.0);
      float px = fwidth(vF.x * 90.0);
      float h = mix(0.55 + 0.45 * barbs, 1.0, smoothstep(0.6, 1.6, px));
      return mix(h, 1.15, shaft) * (1.0 - 0.35 * smoothstep(0.75, 1.0, abs(vF.y)));
    }`,
  // plain, a fine hammered texture
  plain: /* glsl */ `
    float engraving() { return 0.92 + 0.08 * sin(vEng.x * 61.0) * sin(vEng.y * 57.0) * sin(vEng.z * 53.0); }`,
};

// ember (the "fire from the midst of thee", Ezekiel 28:18): the gold cracks, and the fire shows through the
// cracks from within while the rest goes to char; uniforms in material.userData.ember (uEmber: how far the
// cracks have taken over, uGlow: how bright they burn). Off, the shader is as it was.
const EMBER_GLSL = /* glsl */ `
  {
    vec3 q = vEng * 2.4;
    float c1 = 1.0 - smoothstep(0.02, 0.11, abs(snoise(q)));
    float c2 = 1.0 - smoothstep(0.02, 0.09, abs(snoise(q * 2.3 + 7.1)));
    float crack = max(c1, 0.6 * c2);
    float heat = 0.75 + 0.25 * snoise(q * 0.7 + vec3(0.0, uEmberTime * 0.35, 0.0));
    vec3 fire = mix(vec3(0.9, 0.16, 0.02), vec3(1.0, 0.62, 0.2), crack * heat);
    totalEmissiveRadiance = mix(totalEmissiveRadiance, fire * (uGlow * crack * heat + 0.02 * uGlow), uEmber);
  }`;

function engraved(kind, params, ember = false) {
  const material = new THREE.MeshStandardMaterial(params);
  const feather = kind === "feather";
  if (ember) material.userData.ember = { uEmber: { value: 0 }, uGlow: { value: 0 }, uEmberTime: { value: 0 } };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBump = { value: { robe: 0.005, plate: 0.004, feather: 0.0015, plain: 0.002 }[kind] };
    if (ember) Object.assign(shader.uniforms, material.userData.ember);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vEng;${feather ? "\nattribute vec2 fuv;\nvarying vec2 vF;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvEng = position;${feather ? "\nvF = fuv;" : ""}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vEng;${feather ? "\nvarying vec2 vF;" : ""}\nuniform float uBump;\n${ENGRAVINGS[kind]}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat eh = engraving();\ndiffuseColor.rgb *= mix(0.22, 1.0, clamp(eh, 0.0, 1.0));")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(mix(0.62, roughnessFactor, clamp(eh, 0.0, 1.0)), 0.04, 1.0);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 dpdx = dFdx(-vViewPosition);
          vec3 dpdy = dFdy(-vViewPosition);
          vec3 r1 = cross(dpdy, normal);
          vec3 r2 = cross(normal, dpdx);
          float det = dot(dpdx, r1);
          vec3 grad = sign(det) * (dFdx(eh) * r1 + dFdy(eh) * r2) * uBump;
          normal = normalize(abs(det) * normal - grad);
        }`);
    if (ember) {
      shader.fragmentShader = shader.fragmentShader
        .replace("uniform float uBump;", `uniform float uBump, uEmber, uGlow, uEmberTime;\n${NOISE}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${EMBER_GLSL}`);
    }
  };
  material.customProgramCacheKey = () => `anointed-${kind}${ember ? "-ember" : ""}`;
  return material;
}

// ---------------------------------------------------------------- geometry helpers
const plain = (g) => { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
const merge = (parts) => mergeGeometries(parts.map(plain));
function lathe(profile, segments, samples) {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  return new THREE.LatheGeometry(curve.getPoints(samples), segments);
}
/** A band of gold round an (elliptic) body at height y: a torus squashed to the body's section. */
function band(r, y, tube, sx = 1, sz = 1, seg = 48) {
  const g = new THREE.TorusGeometry(r, tube, 6, seg);
  g.rotateX(Math.PI / 2);
  g.scale(sx, 1, sz);
  g.translate(0, y, 0);
  return g;
}

// A feather: a cupped vane tapering to a point, along +x from the origin, its face toward +z. fuv carries
// (along, across) for the engraving.
function feather(len, width, segs) {
  const pos = [];
  const fuv = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const w = width * (0.42 + 0.58 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.5)) * (1 - Math.pow(u, 5));
    for (const v of [-1, 0, 1]) {
      const cup = -0.18 * w * (1 - v * v) + 0.0;
      pos.push(u * len, v * w * 0.5, cup + 0.05 * len * u * u);
      fuv.push(u, v);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j;
      const b = a + 3;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("fuv", new THREE.Float32BufferAttribute(fuv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

/**
 * A great wing in its own frame: the leading edge runs out along +x (span) with a gentle arch, the feathers
 * hang from it toward -y, turning outward toward the tip; the face is +z. Rows, back to front: primaries at
 * the tip, secondaries along the arm, then three rows of coverts over their roots, each row a little
 * shorter and a little forward. Returns { geometry (with fuv), edge(t) -> Vector3 on the leading edge }.
 */
function greatWing(span, { segs = 5, scale = 1 } = {}) {
  const parts = [];
  const edge = (t, out = new THREE.Vector3()) => out.set(span * t, span * 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15)), 0);
  const p = new THREE.Vector3();
  const place = (t, len, width, z, turn = 0) => {
    const f = feather(len, width, segs);
    // the hang of the feather: straight down at the root, swept outward toward the tip
    const ang = -Math.PI / 2 + (Math.PI * 0.44) * Math.pow(t, 1.25) + turn;
    f.rotateZ(ang);
    edge(t, p);
    f.translate(p.x, p.y, z);
    parts.push(f);
  };
  const n = (k) => Math.max(3, Math.round(k * scale));
  // primaries: long, fanned at the tip
  const P = n(11);
  for (let i = 0; i < P; i++) { const t = 0.58 + 0.42 * (i / (P - 1)); place(t, span * (0.5 + 0.12 * Math.sin((i / (P - 1)) * Math.PI)), span * 0.1, -0.03 + i * 0.002, 0.05); }
  // secondaries along the arm
  const S = n(13);
  for (let i = 0; i < S; i++) { const t = 0.04 + 0.56 * (i / (S - 1)); place(t, span * (0.34 + 0.06 * (i / S)), span * 0.11, -0.012 + i * 0.002); }
  // coverts, three rows
  const rows = [[0.2, 0.08, 0.012, 16], [0.12, 0.065, 0.026, 18], [0.065, 0.045, 0.04, 20]];
  for (const [len, w, z, k] of rows) {
    const N = n(k);
    for (let i = 0; i < N; i++) { const t = 0.02 + 0.96 * (i / (N - 1)); place(t, span * len * (1 - 0.35 * t), span * w, z + i * 0.0008); }
  }
  const geometry = mergeGeometries(parts);
  // the bone of the wing along the leading edge
  const bone = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => edge(t).clone().setZ(0.045))), 16, span * 0.016, 6, false);
  return { geometry, bone, edge };
}

// ---------------------------------------------------------------- the four faces, one head
// "they four had the face of a man, and the face of a lion, on the right side: and they four had the face of
// an ox on the left side; they four also had the face of an eagle" (Ezekiel 1:10). One head, a face to each
// quarter, each in strong relief so that it reads in silhouette from a three-quarter view: the man before
// (+z), the lion on his right (-x), the ox on his left (+x), the eagle behind (-z). Each face is built facing
// +z and turned to its quarter, and kept within its quarter (within 45 degrees either side) so that no face
// runs into the next. The ox has no horns. Returns { faces (gold), dark (eyes, nostrils, mouths), circlet }.
function fourFaces(detail) {
  const s = detail ? 1 : 0.55;
  const seg = (n) => Math.max(6, Math.round(n * s));
  // an ellipsoid of radii (rx, ry, rz) at (x, y, z), tilted about x then z
  const ell = (rx, ry, rz, x, y, z, tx = 0, tz = 0, w = 18, h = 14) => {
    const g = new THREE.SphereGeometry(1, seg(w), seg(h));
    g.scale(rx, ry, rz);
    if (tx) g.rotateX(tx);
    if (tz) g.rotateZ(tz);
    g.translate(x, y, z);
    return g;
  };
  const box = (w, h, d, x, y, z, tx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (tx) g.rotateX(tx);
    g.translate(x, y, z);
    return g;
  };

  // ---- the man, before: a calm face, a straight brow, the nose, lips, and a beard in bands
  const man = [];
  const manDark = [];
  man.push(ell(0.17, 0.22, 0.13, 0, 0.0, 0.2)); // the face
  man.push(ell(0.17, 0.035, 0.05, 0, 0.075, 0.31)); // the brow
  man.push(box(0.055, 0.15, 0.07, 0, -0.005, 0.33, -0.28)); // the nose, its ridge standing out
  man.push(ell(0.035, 0.02, 0.025, 0, -0.08, 0.355)); // its tip
  man.push(ell(0.065, 0.016, 0.03, 0, -0.118, 0.318)); // the upper lip
  man.push(ell(0.055, 0.016, 0.03, 0, -0.145, 0.312)); // the lower lip
  manDark.push(ell(0.07, 0.006, 0.02, 0, -0.131, 0.322)); // the line of the mouth
  for (const x of [-0.07, 0.07]) {
    man.push(ell(0.05, 0.02, 0.03, x, 0.04, 0.3)); // the lids
    manDark.push(ell(0.032, 0.014, 0.02, x, 0.025, 0.306)); // the eyes
    man.push(ell(0.035, 0.06, 0.03, x * 2.4, 0.0, 0.2)); // the ears
  }
  // the beard, squared and dressed in rows, as the kings were carved
  for (let i = 0; i < 4; i++) {
    const w = 0.24 - i * 0.03;
    man.push(box(w, 0.055, 0.1, 0, -0.19 - i * 0.065, 0.25 - i * 0.012, 0.1));
  }
  // the hair, in rows over the brow and down the sides of the face
  for (let i = 0; i < 3; i++) man.push(ell(0.19 - i * 0.015, 0.028, 0.08, 0, 0.13 + i * 0.045, 0.2 - i * 0.03));

  // ---- the lion, on the right side: a broad muzzle, the nose, and a heavy ruff of mane about the face
  const lion = [];
  const lionDark = [];
  lion.push(ell(0.17, 0.18, 0.14, 0, 0.02, 0.18)); // the head
  lion.push(ell(0.16, 0.04, 0.05, 0, 0.085, 0.3)); // the heavy brow
  {
    const bridge = new THREE.BoxGeometry(0.09, 0.15, 0.07); // the broad bridge of the nose
    bridge.rotateX(-0.25);
    bridge.translate(0, 0.0, 0.335);
    lion.push(bridge);
    // the nose itself, a dark inverted triangle at the end of the bridge
    const pad = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 3);
    pad.rotateX(Math.PI / 2);
    pad.scale(1.2, 0.8, 1);
    pad.translate(0, -0.065, 0.385);
    lionDark.push(pad);
  }
  for (const x of [-1, 1]) {
    lion.push(ell(0.065, 0.055, 0.05, x * 0.055, -0.125, 0.355)); // the two lobes of the muzzle
    lion.push(ell(0.085, 0.085, 0.07, x * 0.11, -0.03, 0.26)); // the broad cheeks
    lionDark.push(ell(0.03, 0.014, 0.02, x * 0.075, 0.04, 0.31)); // the eyes, under the brow
  }
  lion.push(ell(0.06, 0.04, 0.05, 0, -0.19, 0.32)); // the chin
  lionDark.push(ell(0.006, 0.03, 0.01, 0, -0.115, 0.4)); // the line from the nose to the mouth
  // the ruff: three rows of locks lying outward round the face, narrow at the sides (within the quarter),
  // deep above and below
  const rows = detail ? [[0.3, 0.08, 20], [0.38, 0.03, 18], [0.45, -0.02, 14]] : [[0.32, 0.07, 12], [0.42, 0.0, 10]];
  for (const [r, z, n] of rows) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const lx = Math.sin(a) * r * 0.45;
      const lock = new THREE.SphereGeometry(1, seg(8), seg(6));
      if (Math.cos(a) > 0.3) {
        // over the head the locks lie back, low, along the crown: framing the face, never a tuft above it
        lock.scale(0.05, 0.035, 0.12);
        lock.translate(lx * 0.9, 0.17 + 0.05 * Math.cos(a), z + 0.02);
      } else {
        const ly = Math.cos(a) * r - 0.04;
        lock.scale(0.055, 0.13, 0.05);
        lock.rotateZ(-a);
        lock.translate(lx, ly, z + 0.06);
      }
      lion.push(lock);
    }
  }

  // ---- the ox, on the left side: a wide forehead, broad cheeks, a short, broad, square muzzle with a wide
  // flat nose pad, a heavy jaw and the dewlap below it, large ears out to the side; no horns
  const ox = [];
  const oxDark = [];
  ox.push(ell(0.18, 0.17, 0.13, 0, 0.04, 0.16)); // the head
  ox.push(box(0.34, 0.14, 0.1, 0, 0.09, 0.26)); // the forehead, wide and flat
  for (const x of [-1, 1]) ox.push(ell(0.075, 0.1, 0.08, x * 0.12, -0.05, 0.27)); // the broad cheeks
  ox.push(box(0.25, 0.26, 0.13, 0, -0.08, 0.31)); // the face, broad and square, coming down from the brow
  ox.push(ell(0.14, 0.14, 0.08, 0, -0.07, 0.34)); // (its planes softened)
  ox.push(box(0.31, 0.12, 0.09, 0, -0.25, 0.36)); // the muzzle, broad, square, wider than it is deep
  ox.push(ell(0.16, 0.065, 0.06, 0, -0.25, 0.37)); // (rounded at its edges)
  ox.push(box(0.29, 0.085, 0.02, 0, -0.235, 0.41)); // the nose pad, wide and flat
  ox.push(ell(0.14, 0.06, 0.1, 0, -0.33, 0.31)); // the heavy jaw
  ox.push(ell(0.08, 0.13, 0.07, 0, -0.45, 0.24)); // the dewlap hanging below it
  ox.push(ell(0.06, 0.08, 0.06, 0, -0.56, 0.21)); // (in a second fold)
  for (const x of [-1, 1]) {
    oxDark.push(ell(0.032, 0.012, 0.012, x * 0.1, -0.225, 0.418, 0, x * 0.5)); // the nostrils, slits at the corners of the pad
    oxDark.push(ell(0.028, 0.02, 0.02, x * 0.14, 0.03, 0.29)); // the eyes, set wide, at the sides of the brow
    ox.push(ell(0.035, 0.025, 0.03, x * 0.14, 0.055, 0.29)); // their lids
    // the ears, large, standing out to the side of the brow and drooping a little
    ox.push(ell(0.12, 0.055, 0.028, x * 0.23, 0.07, 0.2, 0, x * -0.4));
  }

  // ---- the eagle, behind: a great hooked beak, a fierce brow, and a crown of short feathers swept back
  const eagle = [];
  const eagleDark = [];
  eagle.push(ell(0.16, 0.18, 0.15, 0, 0.02, 0.18)); // the head
  eagle.push(ell(0.17, 0.035, 0.06, 0, 0.08, 0.28)); // the brow
  {
    const beak = new THREE.ConeGeometry(0.085, 0.28, seg(12));
    beak.rotateX(Math.PI / 2);
    beak.scale(0.9, 1.1, 1);
    beak.translate(0, -0.02, 0.42);
    eagle.push(beak);
    const hook = new THREE.ConeGeometry(0.042, 0.15, seg(8));
    hook.rotateX(Math.PI - 0.35);
    hook.translate(0, -0.1, 0.545);
    eagle.push(hook);
    eagle.push(ell(0.08, 0.05, 0.06, 0, 0.0, 0.33)); // the cere
  }
  for (const x of [-0.08, 0.08]) eagleDark.push(ell(0.032, 0.026, 0.02, x, 0.04, 0.3));
  // the feathered crown: short rounded feathers in rows, lying back over the head (not raised as spikes)
  for (let row = 0; row < 3; row++) {
    const n = 5 - row;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.07;
      const f = new THREE.SphereGeometry(1, seg(8), seg(6));
      f.scale(0.035, 0.016, 0.075);
      f.rotateX(0.2);
      f.translate(x, 0.14 + row * 0.025, 0.2 - row * 0.06);
      eagle.push(f);
    }
  }

  const turned = (parts, yaw) => { const g = merge(parts); g.rotateY(yaw); return g; };
  // the head where the four meet, a little smaller than the faces so each stands out from it
  const core = new THREE.SphereGeometry(0.22, seg(24), seg(18));
  core.scale(1, 1.1, 1);
  // the neck below it
  const neck = new THREE.CylinderGeometry(0.17, 0.21, 0.3, seg(20));
  neck.translate(0, -0.3, 0);
  return {
    faces: merge([turned(man, 0), turned(lion, -Math.PI / 2), turned(ox, Math.PI / 2), turned(eagle, Math.PI), core, neck]),
    dark: merge([turned(manDark, 0), turned(lionDark, -Math.PI / 2), turned(oxDark, Math.PI / 2), turned(eagleDark, Math.PI)]),
    // a modest circlet above the brows: he is the anointed one
    circlet: band(0.25, 0.25, 0.02, 1, 1, Math.round(40 * s)),
  };
}

// a man's hand, open, palm forward (+z), fingers up (+y), at the origin (the wrist)
function hand(detail) {
  const parts = [];
  const palm = new THREE.SphereGeometry(0.1, detail ? 12 : 8, detail ? 10 : 6);
  palm.scale(0.85, 1.05, 0.38);
  palm.translate(0, 0.1, 0);
  parts.push(palm);
  for (let i = 0; i < 4; i++) {
    const len = [0.13, 0.15, 0.14, 0.11][i];
    const f = new THREE.CapsuleGeometry(0.022, len, 3, detail ? 6 : 4);
    f.rotateZ((i - 1.5) * -0.1);
    f.translate((i - 1.5) * 0.045, 0.2 + len / 2, 0.005);
    parts.push(f);
  }
  const t = new THREE.CapsuleGeometry(0.024, 0.09, 3, detail ? 6 : 4);
  t.rotateZ(0.9);
  t.translate(-0.1, 0.1, 0.02);
  parts.push(t);
  return merge(parts);
}

// a cut stone: table, crown, girdle and pavilion, faceted (the table faces +z)
function brilliant(R, segments = 16) {
  const g = new THREE.LatheGeometry([new THREE.Vector2(0.0001, -0.62 * R), new THREE.Vector2(R, 0), new THREE.Vector2(R, 0.06 * R), new THREE.Vector2(0.56 * R, 0.34 * R), new THREE.Vector2(0.0001, 0.34 * R)], segments);
  g.rotateX(Math.PI / 2);
  return plain(g);
}
// a polished dome (cabochon), with a white band through it (onyx) or mottled (jasper), as vertex colours
function cabochon(R, gem, detail) {
  const g = plain(new THREE.SphereGeometry(R, detail ? 24 : 14, detail ? 12 : 8, 0, Math.PI * 2, 0, Math.PI / 2));
  g.rotateX(Math.PI / 2);
  g.scale(1, 1, 0.5);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color(...gem.color);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / R;
    const y = p.getY(i) / R;
    if (gem.band) {
      const d = Math.abs(y + 0.15 * x * x - 0.05);
      c.copy(base).lerp(new THREE.Color(...gem.band), d < 0.13 ? 1 : d < 0.18 ? (0.18 - d) / 0.05 : 0);
    } else {
      const m = 0.5 + 0.5 * Math.sin(x * 7.1 + Math.sin(y * 5.3) * 2) * Math.sin(y * 6.3 - x * 2.1);
      c.copy(base).lerp(new THREE.Color(...gem.mottle), smooth((m - 0.35) * 2.5));
    }
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

function gemMaterial(gem, cab) {
  const color = new THREE.Color(...gem.color);
  // the body of a cut stone is dark and its colour comes from within (emissive), so reflections stay on
  // the facets as sparkle and do not grey the colour
  const m = new THREE.MeshPhysicalMaterial({
    color: cab ? 0xffffff : color.clone().multiplyScalar(0.3), vertexColors: cab, metalness: 0, roughness: cab ? 0.12 : 0.02,
    ior: gem.diamond ? 2.42 : 1.77, specularIntensity: cab ? 0.6 : 0.3, clearcoat: cab ? 1 : 0, clearcoatRoughness: 0.06,
    envMapIntensity: cab ? 0.4 : 0.1, emissive: color.clone(), emissiveIntensity: gem.glow, flatShading: !cab, transparent: true,
  });
  if (gem.diamond) Object.assign(m, { color: new THREE.Color(0.6, 0.62, 0.66), iridescence: 1, iridescenceIOR: 2.0, iridescenceThicknessRange: [180, 820], envMapIntensity: 1.2, specularIntensity: 1 });
  return m;
}

// a four-pointed glint, for the sparkle on the stones
let glintTex = null;
function glintTexture() {
  if (glintTex) return glintTex;
  if (typeof document === "undefined" || !document.createElement) return null; // (tests run without a DOM)
  const n = 128;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.15, "rgba(255,250,235,0.5)");
  grad.addColorStop(1, "rgba(255,240,220,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, n, n);
  g.fillStyle = "rgba(255,255,255,0.9)";
  for (const [w, h] of [[n, 3], [3, n]]) g.fillRect((n - w) / 2, (n - h) / 2, w, h);
  glintTex = new THREE.CanvasTexture(c);
  glintTex.colorSpace = THREE.SRGBColorSpace;
  return glintTex;
}

/**
 * returns { group, stoneAnchors (nine Object3Ds named for the stones, in the order of Ezekiel 28:13, three
 *   rows of three on the breast, left to right and top to bottom as seen from in front), gold (the
 *   breastplate's material), light (his own light), set({ show, time, glory, pride, burn, ash, walk, music,
 *   reducedMotion, pixelRatio, lie }) }. set is pure in its inputs; the scene moves the group along the walk
 *   itself, walk is only the phase of the stride. lie (0 standing, the default; 1 laid on his back on the
 *   ground, his head toward the group's -z): the fire then rises from along his body, the heap settles low
 *   on the ground and the nine scatter round his midst. detail: "high" or "low" (phones). embers: the gold
 *   cracks in the burning and the fire shows through the cracks from within (a scene that burns him).
 */
export function anointedCherub({ scale = 2.2, seed = 11, detail = "high", embers = false } = {}) {
  const hi = detail !== "low";
  const random = rng(seed);
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const SEG = hi ? 56 : 30;

  const robeMat = engraved("robe", { color: GOLDEN, metalness: 1, roughness: 0.24, envMapIntensity: 1, transparent: true }, embers);
  const wingMat = engraved("feather", { color: GOLDEN, metalness: 1, roughness: 0.28, envMapIntensity: 0.7, side: THREE.DoubleSide, transparent: true }, embers);
  const faceMat = engraved("plain", { color: GOLDEN, metalness: 1, roughness: 0.2, envMapIntensity: 1, transparent: true }, embers);
  const plateMat = engraved("plate", { color: new THREE.Color(...PLATE), metalness: 1, roughness: 0.2, envMapIntensity: 1.1, transparent: true }, embers);
  const brass = engraved("plain", { color: BRASS, metalness: 1, roughness: 0.12, envMapIntensity: 1.3, transparent: true }, embers);
  const recess = new THREE.MeshStandardMaterial({ color: 0x120a04, metalness: 0.6, roughness: 0.55, transparent: true });
  // the covering wings, close before his body, a satin gold that holds less of the sky: they face up and
  // forward, and as a mirror they gave back the bright sky as a white-hot column down his front
  const coverMat = engraved("feather", { color: GOLDEN, metalness: 1, roughness: 0.5, envMapIntensity: 0.4, side: THREE.DoubleSide, transparent: true }, embers);
  const golds = [robeMat, wingMat, coverMat, faceMat];
  const materials = [robeMat, wingMat, coverMat, faceMat, plateMat, brass, recess];

  // ---- the robe: a body with mass, oval in section, broad at the shoulder, falling to a full hem
  const SX = 1.15;
  const SZ = 0.9;
  const profile = [[0.0001, 0.9], [0.86, 0.9], [0.9, 0.96], [0.84, 1.08], [0.74, 1.45], [0.62, 1.95], [0.64, 2.3], [0.72, 2.7], [0.79, 3.05], [0.82, 3.4], [0.83, 3.62], [0.78, 3.84], [0.56, 4.02], [0.34, 4.14], [0.25, 4.22], [0.23, 4.45]];
  const robeGeo = lathe(profile, SEG, hi ? 70 : 36);
  robeGeo.scale(SX, 1, SZ);
  const robe = new THREE.Mesh(robeGeo, robeMat);
  body.add(robe);
  const rAt = (y) => {
    for (let i = 2; i < profile.length; i++) {
      const [r1, y1] = profile[i];
      if (y <= y1) { const [r0, y0] = profile[i - 1]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); }
    }
    return 0.23;
  };
  // the surface of the robe at angle theta from the front (+z), height y
  const onRobe = (theta, y, lift = 0, out = new THREE.Vector3()) => out.set(Math.sin(theta) * (rAt(y) + lift) * SX, y, Math.cos(theta) * (rAt(y) + lift) * SZ);
  // bands of brass-bright gold: hem, girdle, collar, and on the shoulders
  const bands = [band(0.89, 0.96, 0.04, SX, SZ, SEG), band(0.63, 1.95, 0.05, SX, SZ, SEG), band(0.26, 4.2, 0.035, SX, SZ, SEG), band(0.84, 1.18, 0.018, SX, SZ, SEG)];
  for (const s of [-1, 1]) {
    const cap = new THREE.SphereGeometry(0.3, hi ? 20 : 12, hi ? 12 : 8, 0, Math.PI * 2, 0, Math.PI / 2);
    cap.scale(1.1, 0.7, 1);
    cap.translate(s * 0.78, 3.72, 0);
    bands.push(cap);
  }
  body.add(new THREE.Mesh(merge(bands), brass));

  // ---- straight legs, and the sole of a calf's foot, burnished brass (Ezekiel 1:7)
  const legY = 1.0;
  const hips = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.26, legY + 0.5, 0);
    const leg = lathe([[0.15, -1.3], [0.135, -0.95], [0.15, -0.55], [0.17, -0.1], [0.17, 0.2]], hi ? 20 : 12, hi ? 16 : 8);
    const parts = [leg];
    for (const y of [-1.25, -0.62]) parts.push(band(0.15, y, 0.022, 1, 1, hi ? 24 : 14));
    // the cloven hoof
    for (const s of [-1, 1]) {
      const toe = new THREE.SphereGeometry(0.1, hi ? 14 : 8, hi ? 10 : 6, 0, Math.PI * 2, 0, Math.PI / 2);
      toe.scale(0.85, 1.4, 1.5);
      toe.translate(s * 0.058, -1.5, 0.06);
      parts.push(toe);
    }
    parts.push(band(0.15, -1.32, 0.03, 1, 1, hi ? 24 : 14));
    hip.add(new THREE.Mesh(merge(parts), brass));
    body.add(hip);
    hips.push({ hip, side });
  }

  // ---- the head, four faces in one, on a strong neck
  const head = fourFaces(hi);
  const headMesh = new THREE.Mesh(head.faces, faceMat);
  headMesh.position.y = 4.86;
  headMesh.scale.setScalar(1.3);
  body.add(headMesh);
  const headDark = new THREE.Mesh(head.dark, recess); // eyes, nostrils, the line of the mouth
  headDark.position.copy(headMesh.position);
  headDark.scale.setScalar(1.3);
  body.add(headDark);
  const circlet = new THREE.Mesh(head.circlet, brass);
  circlet.position.copy(headMesh.position);
  circlet.scale.setScalar(1.3);
  body.add(circlet);

  // ---- the hands of a man under the wings, on the four sides (1:8): sleeves from the shoulders
  const handGeo = hand(hi);
  const handPlaces = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  const armParts = [];
  for (const [sx, sz] of handPlaces) {
    const a = new THREE.Vector3(sx * 0.82, 3.6, sz * 0.05);
    const e = new THREE.Vector3(sx * 1.08, 3.0, sz * 0.22);
    const w = new THREE.Vector3(sx * 1.02, 2.62, sz * 0.5);
    const sleeve = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, e, w]), 12, 0.1, hi ? 10 : 6, false);
    armParts.push(sleeve);
    const cuff = new THREE.TorusGeometry(0.1, 0.022, 6, hi ? 16 : 10);
    cuff.lookAt(w.clone().sub(e));
    cuff.translate(w.x, w.y, w.z);
    armParts.push(cuff);
    const h = handGeo.clone();
    h.rotateX(sz > 0 ? -0.25 : 0.25);
    if (sz < 0) h.rotateY(Math.PI);
    h.rotateZ(sx * 0.15);
    h.translate(w.x, w.y + 0.02, w.z + sz * 0.02);
    armParts.push(h);
  }
  body.add(new THREE.Mesh(merge(armParts), robeMat));

  // ---- every precious stone thy covering: the nine on an engraved breastplate (Ezekiel 28:13)
  const ROW_Y = [3.42, 3.18, 2.94];
  const COL_T = [-0.36, 0, 0.36];
  const GEM_R = 0.085;
  const plateGeo = (() => {
    const nu = hi ? 28 : 16;
    const nv = hi ? 18 : 10;
    const pos = [];
    const idx = [];
    const v = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const t = -0.6 + 1.2 * (i / nu);
        const y = 2.8 + 0.78 * (j / nv);
        onRobe(t, y, 0.03, v);
        pos.push(v.x, v.y, v.z);
      }
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  body.add(new THREE.Mesh(plateGeo, plateMat));
  // its frame: a raised rim of brass-bright gold
  const rimPts = [];
  const rv = new THREE.Vector3();
  for (const [t0, y0, t1, y1] of [[-0.6, 2.8, 0.6, 2.8], [0.6, 2.8, 0.6, 3.58], [0.6, 3.58, -0.6, 3.58], [-0.6, 3.58, -0.6, 2.8]]) {
    for (let k = 0; k < 12; k++) { const f = k / 12; rimPts.push(onRobe(t0 + (t1 - t0) * f, y0 + (y1 - y0) * f, 0.04, rv).clone()); }
  }
  const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), hi ? 96 : 48, 0.02, 6, true);
  const settings = [rim];
  const recessParts = [];
  const anchors = [];
  const gemMaterials = [];
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const theta = COL_T[col];
    const y = ROW_Y[row];
    const anchor = new THREE.Object3D();
    anchor.name = STONE_NAMES[i];
    onRobe(theta, y, 0.045, anchor.position);
    anchor.rotation.y = theta;
    anchor.updateMatrix();
    // a dark recess behind each stone, and a slim bezel round it
    const disc = new THREE.CircleGeometry(GEM_R * 1.22, hi ? 24 : 14);
    disc.translate(0, 0, -0.012);
    disc.applyMatrix4(anchor.matrix);
    recessParts.push(disc);
    const bezel = new THREE.TorusGeometry(GEM_R * 1.06, 0.0075, 5, hi ? 32 : 18);
    bezel.applyMatrix4(anchor.matrix);
    settings.push(bezel);
    // four claws over the girdle
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const claw = new THREE.SphereGeometry(0.012, 6, 4);
      claw.translate(Math.cos(a) * GEM_R * 0.98, Math.sin(a) * GEM_R * 0.98, 0.012);
      claw.applyMatrix4(anchor.matrix);
      settings.push(claw);
    }
    const g = CHERUB_GEMS[i];
    const cab = g.kind === "cab";
    const material = gemMaterial(g, cab);
    const gem = new THREE.Mesh(cab ? cabochon(GEM_R * 0.98, g, hi) : brilliant(GEM_R, hi ? 16 : 10), material);
    anchor.add(gem);
    anchor.userData.gem = gem;
    body.add(anchor);
    anchors.push(anchor);
    gemMaterials.push(material);
  }
  body.add(new THREE.Mesh(merge(settings), brass));
  body.add(new THREE.Mesh(merge(recessParts), recess));
  materials.push(...gemMaterials);

  // smaller stones of all nine, set in the bands of the robe, colour after colour in the text's order
  const sownGeo = brilliant(0.032, hi ? 8 : 6);
  const sown = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, ior: 1.8, clearcoat: 1, envMapIntensity: 2, emissive: 0xffffff, emissiveIntensity: 0.12, flatShading: true, transparent: true });
  materials.push(sown);
  const stoneColor = (k) => new THREE.Color(...CHERUB_GEMS[k % 9].color).multiplyScalar(k % 9 === 2 ? 1 : 1.25);
  const rows = [[0.98, 30, 0.07], [1.95, 22, 0.085], [4.2, 12, 0.055]];
  const nSown = rows.reduce((n, r) => n + (hi ? r[1] : Math.round(r[1] * 0.6)), 0);
  const robeGems = new THREE.InstancedMesh(sownGeo, sown, nSown);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);
  let k = 0;
  for (const [y, count, lift] of rows) {
    const n = hi ? count : Math.round(count * 0.6);
    for (let i = 0; i < n; i++) {
      const theta = (i / n) * Math.PI * 2;
      onRobe(theta, y, lift, rv);
      q.setFromAxisAngle(up, theta);
      robeGems.setMatrixAt(k, m4.compose(rv, q, one));
      robeGems.setColorAt(k, stoneColor(i));
      k++;
    }
  }
  body.add(robeGems);

  // ---- four great wings: two stretched upward and out, two covering his body (Ezekiel 1:11)
  const wings = [];
  const wingParts = [];
  const span = 3.7;
  const upWing = greatWing(span, { segs: hi ? 5 : 3, scale: hi ? 1 : 0.7 });
  const coverWing = greatWing(span * 0.6, { segs: hi ? 5 : 3, scale: hi ? 1 : 0.7 });
  const basis = (dir) => {
    const X = dir.clone().normalize();
    const Y = new THREE.Vector3(0, 0, 1).cross(X).normalize();
    const Z = X.clone().cross(Y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  };
  const wingDefs = [
    // up and out, high over him, tips reaching to join another's
    { kind: "up", pivot: [0.5, 3.86, -0.32], dir: new THREE.Vector3(0.62, 0.78, -0.12), w: upWing },
    // from the front of his waist, below the breastplate, hanging down over his body to the hem, the
    // feathers falling inward to meet the other's: a wall of feathers facing the view (a wing slanting
    // forward faced up into the sun and burned white)
    { kind: "cover", pivot: [0.66, 2.7, 0.66], dir: new THREE.Vector3(-0.12, -0.98, 0.17), w: coverWing },
  ];
  const sownWing = Math.round((hi ? 10 : 6));
  for (const side of [1, -1]) {
    for (const def of wingDefs) {
      const holder = new THREE.Group();
      holder.name = `wing-${def.kind}-${side > 0 ? "left" : "right"}`; // (his left is +x)
      holder.position.set(side * def.pivot[0], def.pivot[1], def.pivot[2]);
      holder.scale.x = side; // the right side is the left mirrored
      const orient = new THREE.Group();
      orient.quaternion.copy(basis(def.dir));
      holder.add(orient);
      const mesh = new THREE.Mesh(def.w.geometry, def.kind === "cover" ? coverMat : wingMat);
      const bone = new THREE.Mesh(def.w.bone, brass);
      orient.add(mesh, bone);
      // eyes on the wing (Ezekiel 10:12): set among its coverts, so they move with it
      const p = def.w.geometry.attributes.position;
      const own = [];
      for (let i = 0; i < 22; i++) {
        rv.fromBufferAttribute(p, Math.floor(random() * p.count));
        own.push(rv.x, rv.y, rv.z + 0.03);
      }
      const eyes = eyePoints(own, 0.2);
      orient.add(eyes);
      // a row of small stones along the wing's leading edge
      const gems = new THREE.InstancedMesh(sownGeo, sown, sownWing);
      for (let i = 0; i < sownWing; i++) {
        const t = 0.08 + 0.84 * (i / (sownWing - 1));
        def.w.edge(t, rv);
        rv.z += 0.07;
        gems.setMatrixAt(i, m4.compose(rv, q.identity(), one));
        gems.setColorAt(i, stoneColor(i + (def.kind === "up" ? 0 : 4)));
      }
      orient.add(gems);
      body.add(holder);
      wings.push({ holder, side, kind: def.kind, eyes });
      wingParts.push(mesh);
    }
  }
  // eyes on the body too, on the back of the robe, clear of the breast
  const bodyEyePos = [];
  for (let i = 0; i < 30; i++) {
    const theta = Math.PI + (random() - 0.5) * 3.2;
    onRobe(theta, 1.3 + random() * 2.3, 0.02, rv);
    bodyEyePos.push(rv.x, rv.y, rv.z);
  }
  const bodyEyes = eyePoints(bodyEyePos, 0.2);
  body.add(bodyEyes);
  const eyeSets = [bodyEyes, ...wings.map((w) => w.eyes)];

  // ---- his own light, a little before him; the glints on the nine; the fire from his midst
  const glow = new THREE.PointLight(0xffc070, 0, 30 * scale, 1.4);
  glow.position.set(0, 4.6, 7.5); // well before him, so no near feather takes it as a glare
  group.add(glow);
  const glints = anchors.map((a, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTexture(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    s.scale.setScalar(0.16);
    s.userData.phase = i * 2.39 + 0.7;
    group.add(s);
    return s;
  });
  const fires = [0, 1, 2, 3, 4, 5].map((i) => {
    const f = flame({ width: 1.1, height: 2.2, gain: 1.0, seed: seed * 5 + i });
    group.add(f);
    return f;
  });

  // the nine leave the breast when he falls: each is carried by the group, placed from its anchor
  const scatter = rng(seed * 13 + 5);
  const stones = anchors.map((anchor, i) => {
    const gem = anchor.userData.gem;
    group.add(gem);
    const a = scatter() * Math.PI * 2;
    const r = 1.0 + scatter() * 1.8;
    return { anchor, gem, def: CHERUB_GEMS[i], base: new THREE.Color(...CHERUB_GEMS[i].color), to: new THREE.Vector3(Math.cos(a) * r, 0.06, Math.sin(a) * r), spin: (scatter() - 0.5) * 6 };
  });

  group.scale.setScalar(scale);
  // his solid body casts a shadow in every scene (landscape.js would otherwise decide once, from whether the
  // material happened to be transparent at its first update)
  group.traverse((o) => {
    if (!o.isMesh || o.isSprite) return;
    const m = o.material;
    if (m && !m.isShaderMaterial && m.side !== THREE.BackSide && m.blending === THREE.NormalBlending) o.userData.castShadow = true;
  });
  const col = new THREE.Color();
  const em = new THREE.Color();
  const home = new THREE.Vector3();
  const glintAt = new THREE.Vector3();
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  const Z_AXIS = new THREE.Vector3(0, 0, 1);
  const strewn = new THREE.Vector3();
  const rising = new THREE.Vector3();
  const BACK = 0.76; // from his middle to his back, where he lies on it
  const MIDST = 2.5; // how far along him, laid down, his middle is
  return {
    group,
    stoneAnchors: anchors,
    /** the gold of the breastplate, for a scene that makes it shine after set() */
    gold: plateMat,
    /** his own light, for a scene that softens it in a close view after set() */
    light: glow,
    set({ show = 1, time = 0, glory = 1, pride = 0, burn = 0, ash = 0, walk = 0, music = 0, reducedMotion = false, pixelRatio = 1, lie = 0 } = {}) {
      group.visible = show > 0.005;
      if (!group.visible) return;
      for (const m of materials) {
        m.opacity = show;
        // three does not recompile when `transparent` flips after the first compile: ask for it
        const t = show < 1;
        if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
      }
      const live = 1 - ash;
      const fire = clamp01(burn * 3) * (1 - 0.3 * burn) * live;
      const shimmer = music * glory * (1 - burn);

      // gold: dim bronze-gold made bright in glory, white-gold and harsh in pride, char in the fire, ash
      col.copy(GOLD_DIM).lerp(GOLDEN, glory).lerp(WHITE_GOLD, 0.6 * pride).lerp(CHAR, burn).lerp(ASH, ash);
      em.copy(GOLDEN_GLOW).lerp(WHITE_GLOW, pride).lerp(EMBER, burn);
      const bright = ((0.04 + 0.07 * glory + 0.2 * shimmer) * (1 + 2.2 * pride) * (1 - burn) + 2.0 * burn * (1 - burn) + 0.15 * burn) * live;
      const rough = THREE.MathUtils.lerp(THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.4, 0.22, glory), 0.08, pride), 0.65, burn) * live + ash;
      const metal = THREE.MathUtils.lerp(1, 0.55, burn) * live;
      for (const m of golds) {
        m.color.copy(col);
        m.emissive.copy(em);
        m.emissiveIntensity = bright;
        m.roughness = rough;
        m.metalness = metal;
      }
      wingMat.roughness = rough + 0.12 * live; // the feathers a little softer than the robe, so the sun does not flare on them
      coverMat.roughness = Math.min(1, rough + 0.26 * live);
      // they face up into the sun: a deeper gold, or the day's light on them whites out under the grade
      coverMat.color.multiplyScalar(0.8);
      coverMat.emissiveIntensity = bright * 0.5;
      robeMat.roughness = Math.max(rough, 0.3 * live + ash); // chased, not a mirror
      brass.color.copy(BRASS).lerp(WHITE_GOLD, 0.4 * pride).lerp(CHAR, burn).lerp(ASH, ash);
      brass.emissive.copy(em);
      brass.emissiveIntensity = bright * 1.2;
      brass.roughness = THREE.MathUtils.lerp(0.12, 0.6, burn) * live + ash;
      brass.metalness = metal;
      plateMat.color.setRGB(...PLATE).lerp(WHITE_GOLD, 0.5 * pride).lerp(CHAR, burn).lerp(ASH, ash);
      plateMat.emissive.setRGB(...GOLD).lerp(WHITE_GLOW, pride).lerp(EMBER, burn);
      plateMat.emissiveIntensity = ((0.08 + 0.12 * glory + 0.3 * shimmer) * (1 + pride) * (1 - burn) + 1.2 * burn * (1 - burn)) * live;
      plateMat.roughness = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.2, 0.08, pride), 0.7, burn) * live + ash;
      plateMat.metalness = metal;
      sown.emissiveIntensity = (0.08 + 0.12 * glory + 0.3 * shimmer) * (1 - burn) * live;
      if (embers) {
        // the cracks open early in the burning and glow, while the gold between them goes to char
        const open = smooth(burn * 3) * live;
        const glowing = (3.2 * smooth(burn * 2.5) * (1 - 0.55 * burn) + 0.6 * burn) * live;
        for (const m of materials) {
          const e = m.userData.ember;
          if (!e) continue;
          e.uEmber.value = open;
          e.uGlow.value = glowing;
          e.uEmberTime.value = reducedMotion ? 0 : time;
          m.color.lerp(CHAR, 0.7 * open);
        }
      }
      sown.color.setScalar(THREE.MathUtils.lerp(1, 0.12, Math.max(burn * 0.8, ash)));

      // the body: a stride, the chin lifted in pride, and at the last a low heap
      const stride = reducedMotion ? 0 : Math.sin(walk * Math.PI * 2) * 0.32 * live;
      for (const { hip, side } of hips) hip.rotation.x = side * stride;
      const heap = smooth(ash);
      body.position.y = reducedMotion ? 0 : Math.abs(Math.sin(walk * Math.PI * 2)) * 0.06 * live;
      body.rotation.x = -0.06 * pride * live;
      body.scale.set(1 + 0.35 * heap, 1 - 0.85 * heap, 1 + 0.35 * heap);
      if (lie > 0) {
        // laid on his back: his front to the sky, his back on the ground; in the ashes he settles lower (his
        // depth, now upright, goes down) rather than shorter
        const sz = THREE.MathUtils.lerp(1 + 0.35 * heap, 1 - 0.72 * heap, lie);
        body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, -Math.PI / 2, lie);
        body.position.y = THREE.MathUtils.lerp(body.position.y, BACK * sz, lie);
        body.scale.set(1 + 0.35 * heap, THREE.MathUtils.lerp(1 - 0.85 * heap, 1 - 0.25 * heap, lie), sz);
      }
      const beat = reducedMotion ? 0 : Math.sin(time * 0.9 + seed) * 0.06;
      for (const wg of wings) {
        const k = wg.kind === "up" ? 1 : 0.35;
        // (in the ashes they sink: standing, down to his sides; laid down, in along his body)
        wg.holder.rotation.z = wg.side * (k * beat * live + k * 0.12 * pride * live - 0.6 * ash * (1 - 2 * lie));
      }
      body.updateMatrix();

      // the nine: glowing, sharpening in pride, dark and scattered in the ashes
      const fall = smooth(ash);
      stones.forEach(({ anchor, gem, def, base, to, spin }, i) => {
        const m = gem.material;
        if (!m.vertexColors) m.color.copy(base).multiplyScalar(def.diamond ? 0.65 : 0.3).lerp(STONE_DARK, 0.85 * ash);
        else m.color.setScalar(1 - 0.85 * ash);
        m.emissive.copy(base);
        m.emissiveIntensity = (def.glow + 0.25 * glory * def.glow + 0.5 * shimmer * (def.glow + 0.1)) * (1 + 2 * pride) * (1 - 0.7 * burn) * live;
        m.roughness = THREE.MathUtils.lerp(THREE.MathUtils.lerp(def.kind === "cab" ? 0.12 : 0.03, 0.01, pride), 0.9, ash);
        home.copy(anchor.position).applyMatrix4(body.matrix);
        gem.position.copy(home).lerp(lie > 0 ? strewn.copy(to).addScaledVector(Z_AXIS, -MIDST * lie) : to, fall);
        gem.rotation.set(body.rotation.x + spin * fall, anchor.rotation.y, spin * 0.5 * fall);
        gem.scale.setScalar(1);
        // a glint now and then on each, in glory (held, faint, with reduced motion)
        const tw = reducedMotion ? 0.25 : Math.pow(Math.max(0, Math.sin(time * 1.3 + glints[i].userData.phase)), 14);
        glints[i].position.copy(home).add(glintAt.set(0.03, 0.035, 0.07).applyAxisAngle(Y_AXIS, anchor.rotation.y));
        glints[i].material.opacity = show * tw * glory * (1 - burn) * live * (1 - fall);
        glints[i].visible = glints[i].material.opacity > 0.01;
      });

      // the eyes close in the ashes
      for (const pts of eyeSets) {
        const u = pts.material.uniforms;
        u.uTime.value = time;
        u.uShow.value = show * live * (1 - 0.6 * burn);
        u.uPixelRatio.value = pixelRatio;
      }
      const sy = body.scale.y;
      fires.forEach((f, i) => {
        const k2 = i / fires.length;
        const phase = reducedMotion ? k2 : (time * 0.5 + k2) % 1;
        const a = i * 2.4;
        const r = 0.35 * (1 - 0.3 * phase);
        f.position.set(Math.sin(a) * r, (legY + 0.6 + phase * 3.8) * sy, Math.cos(a) * r + 0.1);
        if (lie > 0) {
          // laid down: each fire comes out of him at its own place along his body and rises from there
          rising.set(Math.sin(a) * 0.45, legY + 0.3 + k2 * 3.6, 0.25).applyMatrix4(body.matrix);
          rising.y += 0.15 + phase * 2.2;
          f.position.lerp(rising, lie);
        }
        f.material.uniforms.uTime.value = time;
        f.material.uniforms.uAmount.value = show * fire * (1 - 0.5 * phase);
        f.visible = f.material.uniforms.uAmount.value > 0.003;
      });

      glow.color.copy(LIGHT_WARM).lerp(WHITE_GOLD, pride).lerp(EMBER, burn);
      glow.intensity = show * live * (6 + 10 * glory + 20 * shimmer + 80 * pride + 90 * fire);
    },
  };
}
