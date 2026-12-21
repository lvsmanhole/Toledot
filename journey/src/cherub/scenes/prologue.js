// Prologue (Ezekiel 28:1–2, 28:11–12). By the river of Chebar at night, among the captives, Ezekiel stands
// apart; the wind drops and "the word of the LORD came". The view goes out over a dark sea to Tyre "in the
// midst of the seas": a walled island city, its two harbours behind their moles, ships at anchor, and a
// royal light on its height, where the king says "I am a God". At "yet thou art a man" the light shrinks to
// the size of a lamp. At "take up a lamentation" the view leaves Tyre and rises through cloud into light,
// where the next scene begins. God is never given a form: the word is only stillness.
//
// Chebar is at the origin (its river and willows as in the Journey's scene); the land falls into the sea to
// the north (-z), and Tyre stands on its island at T, beyond the fog. All state comes from rel and time.

import * as THREE from "three";

import { glowSprite, glowTexture, lerp, pulse, sramp } from "../../kit/common.js";
import { crowd, figure } from "../../kit/figures.js";
import { createLandscape } from "../../kit/landscape.js";
import { MATERIALS, city, colonnade, wall } from "../../kit/structures.js";
import { composeHeight, createTerrain, heights } from "../../kit/terrain.js";
import { createTrees, placers } from "../../kit/vegetation.js";
import { NOISE, fbm2, rng } from "../../engine/noise.js";

const river = (z) => 60 + Math.sin(z * 0.01) * 8;
const E = [river(-10) - 17.5, -10]; // where Ezekiel stands on the bank, apart from the captives
const T = [0, -1300]; // the island of Tyre
const P = [T[0] - 12, T[1] - 12]; // the king's house on the height of the island

// the island: a ragged shore, a low plateau inside the walls, and a rise where the king's house stands
const shore = (a) => 60 + 6 * Math.sin(3 * a + 1) + 4 * Math.sin(5 * a + 2);
function islandHeight(x, z) {
  const dx = x - T[0];
  const dz = z - T[1];
  const r = Math.hypot(dx, dz);
  const R = shore(Math.atan2(dz, dx));
  const plateau = 11.5 * THREE.MathUtils.smoothstep(R - r + 4, 0, 10);
  const rise = 5.5 * Math.exp(-((x - P[0]) ** 2 + (z - P[1]) ** 2) / 700);
  return -7 + plateau + rise * (r < R ? 1 : 0) + fbm2(x * 0.05, z * 0.05, 3, 61) * 0.6;
}
// the wind over Chebar falls to nothing at the word of the LORD; a sea wind at Tyre rises and falls again
const windAt = (rel) => 0.42 * (1 - sramp(rel, 5.2, 7)) + 0.18 * pulse(rel, 9, 12, 19, 22);

const ROCK = { low: [0.36, 0.32, 0.26], high: [0.4, 0.36, 0.3], rock: [0.3, 0.27, 0.23], snow: [0.4, 0.36, 0.3], wet: [0.16, 0.14, 0.12], snowLine: 999 };

export function create(ctx) {
  const low = ctx.quality === "low";
  // Chebar's plain, and north of it the land going down into the sea
  const height = composeHeight([
    heights.rolling(2, 0.006, 401),
    (x, z) => -30 * THREE.MathUtils.smoothstep(-z, 380, 620),
    heights.channel(river, 10, -1.4, 8),
  ], 1);
  const Ey = height(E[0], E[1]);
  const Py = islandHeight(P[0], P[1]);
  const L = createLandscape(ctx, {
    terrain: { height, palette: "mesopotamia", size: 1400, wetLevel: 0.9 },
    water: { size: 6000, wave: 0.18, chop: 0.8, flow: 0.25, flowDir: [0, 1], deep: [0.02, 0.04, 0.05], level: -0.2 },
    keepClear: [[E[0], E[1], 10], [river(45) - 24, 45, 34]],
    sky: (rel) => {
      const light = sramp(rel, 22.5, 26);
      return [[(1 - sramp(rel, 2, 7)) * 0.4 * (1 - light), "dusk"], [(0.6 + 0.4 * sramp(rel, 2, 7)) * (1 - light), "night"], [light, "sacred"]];
    },
    // the word of the LORD: the wind drops and everything is still
    wind: windAt,
    camera: [
      [0, [river(130) + 6, 5, 150], [river(60) - 22, 1.2, 56], 46],
      [4, [river(58) - 5, 3.4, 84], [river(20) - 26, 1, 20], 42],
      [6.6, [E[0] + 4, Ey + 1.6, E[1] + 10.5], [E[0] - 1.5, Ey + 3.6, E[1] - 20], 42],
      [8.2, [E[0] + 2, Ey + 7, E[1] + 2], [E[0] - 12, 10, E[1] - 140], 50],
      [9.9, [24, 42, -520], [4, 8, -1100], 54],
      [11.7, [34, 34, -1148], [T[0] - 8, 6, T[1] - 4], 50],
      // while he speaks the view looks down across the roofs, so the king's house and its light stand in the upper
      // part of the frame, above the caption
      [14.2, [40, 22, -1222], [P[0], Py - 22, P[1]], 46],
      [16.6, [30, 24, -1238], [P[0], Py - 6, P[1]], 50],
      [18.6, [62, 48, -1184], [T[0], 24, T[1] - 40], 52],
      [20.6, [74, 92, -1150], [T[0], 0, T[1] - 16], 56],
      [23.4, [50, 150, -1232], [T[0], 0, T[1] - 30], 58],
      [26, [20, 292, -1300], [0, 300, -1720], 60],
    ],
    grade: (rel) => ({
      bloom: 0.32 + 0.12 * pulse(rel, 11, 13, 17.5, 20.5) + 0.3 * sramp(rel, 23, 26),
      threshold: 0.85 - 0.2 * sramp(rel, 23, 26),
      saturation: 0.92,
      exposure: 1.05 * (1 + 0.3 * sramp(rel, 23.5, 26)),
    }),
    // water and wind; the wind falls away at the word; the sea at Tyre; then a low drone for the lamentation
    audio: (rel) => ({
      water: 0.32 * (1 - sramp(rel, 7.5, 9)) + 0.4 * pulse(rel, 9.5, 11.5, 19.5, 22.5),
      wind: 0.03 + windAt(rel),
      drone: 0.16 + 0.12 * sramp(rel, 11.5, 13) + 0.3 * sramp(rel, 17, 22),
      shimmer: 0.25 * sramp(rel, 23, 26),
    }),
  });
  const h = L.height;

  // ---------------------------------------------------------------- Chebar: the river, the willows, the captives
  const chebar = new THREE.Group();
  L.add(chebar);
  const trees = createTrees({
    count: low ? 16 : 60,
    // along both banks; none on the east bank where the view stands, nor on the captives or Ezekiel
    place: placers.box(river(0) - 52, -90, river(0) + 44, 150, (x, z) => {
      const d = x - river(z);
      if (Math.abs(d) < 13 || Math.abs(d) > 40) return false;
      if (d > 0 && z > -5) return false;
      if (Math.hypot(x - E[0], z - E[1]) < 10) return false;
      return !(d < -15 && d > -33 && z > 18 && z < 82);
    }),
    height: h, kind: "willow", size: [4, 7],
  });
  chebar.add(trees.group);
  // by the rivers of Babylon, there they sat down (Psalm 137:1); harps hanged upon the willows
  const captives = crowd({ count: low ? 34 : 48, place: placers.box(river(0) - 31, 22, river(0) - 17, 78), height: h, seed: 403, face: [river(30), 30], kneel: 0.62, bow: 0.22 });
  chebar.add(captives.group);
  // Ezekiel, standing alone a little way off, looking north
  const ezekiel = figure(1.78, { robe: 0x6a5a48 });
  ezekiel.position.set(E[0], Ey - 0.03, E[1]);
  ezekiel.rotation.y = Math.PI + 0.25;
  chebar.add(ezekiel);
  // a few cooking fires among the captives, banked low
  const embers = [[river(30) - 26, 34], [river(60) - 24, 62], [river(48) - 16.5, 48]].map(([x, z]) => {
    const g = glowSprite(0xff8a3a, 2.2, 0.5);
    g.position.set(x, h(x, z) + 1.1, z);
    chebar.add(g);
    return g;
  });

  // ---------------------------------------------------------------- Tyre, in the midst of the seas
  const tyre = new THREE.Group();
  L.add(tyre);
  const island = createTerrain({ height: islandHeight, palette: ROCK, size: 260, segments: low ? 70 : 110, center: T, wetLevel: 0.2, quality: ctx.quality, highFrom: 3, highSpan: 8 });
  tyre.add(island.mesh);

  // the wall round the island, standing on the rocks at the water's edge
  const ring = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = shore(a) - 4;
    ring.push([T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r]);
  }
  tyre.add(wall({ points: ring, height: (x, z) => Math.max(islandHeight(x, z), 1.5), h: 9, thickness: 2.4, towerEvery: 2, material: "limestone", footing: "fieldstone" }));

  // the houses inside, close and high, as on a crowded island
  const houses = city({ count: low ? 120 : 190, radius: 50, height: (x, z) => islandHeight(x + T[0], z + T[1]), style: "stone", seed: 71 });
  houses.position.set(T[0], 0, T[1]);
  tyre.add(houses);

  // the king's house on the height: a terrace, a hall with a colonnade before it, and towers
  const stone = MATERIALS.limestone();
  const palace = new THREE.Group();
  const block = (w, hh, d, x, y, z, m = stone) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y + hh / 2, z); palace.add(b); return b; };
  block(34, 3, 26, 0, -1.5, 0);
  block(22, 10, 14, 0, 1.5, -3);
  block(23, 0.8, 15, 0, 11.5, -3);
  block(6, 15, 6, -13, 1.5, -6);
  block(6, 15, 6, 13, 1.5, -6);
  const gold = MATERIALS.gold();
  block(23.4, 0.5, 15.4, 0, 12.3, -3, gold);
  const cols = colonnade({ count: 5, spacing: 4, height: 8, radius: 0.55, rows: 1, rowGap: 0, material: "limestone", roof: true });
  cols.position.set(0, 1.5, 6.5);
  palace.add(cols);
  // the lit doorway and windows of the hall
  const lit = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  block(2.6, 4.2, 0.2, 0, 1.6, 4.05, lit);
  for (const x of [-7, -3.5, 3.5, 7]) block(1, 1.4, 0.2, x, 7.2, 4.05, lit);
  palace.position.set(P[0], Py - 0.4, P[1]);
  palace.rotation.y = 0.35;
  tyre.add(palace);

  // the royal light over the hall, seen across the sea: "I sit in the seat of God"
  const royal = glowSprite(0xffcf7a, 40, 0.9);
  royal.material.fog = false;
  royal.position.set(P[0], Py + 17, P[1]);
  tyre.add(royal);
  const royalCore = glowSprite(0xfff1d0, 9, 1);
  royalCore.material.fog = false;
  royalCore.position.copy(royal.position);
  tyre.add(royalCore);
  // its light reaches the king's house and the roofs round it, but not the harbour water: a specular
  // highlight there would be a second light competing with this one
  const royalLamp = new THREE.PointLight(0xffc27a, 0, 46, 1.2);
  royalLamp.position.set(P[0], Py + 15, P[1] + 4);
  tyre.add(royalLamp);

  // lamps in the houses and on the walls
  const r = rng(77);
  const lampPos = [];
  for (let i = 0; i < (low ? 120 : 200); i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 52;
    const x = T[0] + Math.cos(a) * d;
    const z = T[1] + Math.sin(a) * d;
    lampPos.push(x, islandHeight(x, z) + 2 + r() * 3.5, z);
  }
  for (const [x, z] of ring) lampPos.push(x, Math.max(islandHeight(x, z), 1.5) + 12.5, z);
  const lampGeo = new THREE.BufferGeometry();
  lampGeo.setAttribute("position", new THREE.Float32BufferAttribute(lampPos, 3));
  const lampMat = new THREE.PointsMaterial({ size: 2.2, map: glowTexture(), color: 0xffa850, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const lamps = new THREE.Points(lampGeo, lampMat);
  tyre.add(lamps);

  // the two harbours: moles of great stones reaching out into the sea, toward Sidon and toward Egypt
  const moleMat = MATERIALS.fieldstone();
  const moles = [];
  const mole = (a0, a1, out, steps) => {
    for (let i = 0; i < steps; i++) {
      const k0 = i / steps;
      const k1 = (i + 1) / steps;
      const p = (k) => {
        const a = lerp(a0, a1, k);
        const rr = shore(a) - 2 + out * Math.sin(k * Math.PI * 0.5);
        return [T[0] + Math.cos(a) * rr, T[1] + Math.sin(a) * rr];
      };
      const [x0, z0] = p(k0);
      const [x1, z1] = p(k1);
      const len = Math.hypot(x1 - x0, z1 - z0) + 0.6;
      const g = new THREE.BoxGeometry(len, 6, 6);
      g.translate(0, -1.6, 0);
      g.rotateY(-Math.atan2(z1 - z0, x1 - x0));
      g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
      moles.push(g);
    }
  };
  mole(0.95, 1.35, 34, 8); // the north harbour's arms, facing the mainland
  mole(2.05, 1.65, 34, 8);
  mole(-0.15, 0.25, 22, 6); // the smaller harbour
  for (const g of moles) {
    const m = new THREE.Mesh(g, moleMat);
    tyre.add(m);
  }
  // a beacon at the end of each mole
  const heads = [[1.35, 34], [1.65, 34], [0.25, 22]].map(([a, out]) => {
    const rr = shore(a) - 2 + out;
    const g = glowSprite(0xffb060, 2.6, 0.8);
    g.position.set(T[0] + Math.cos(a) * rr, 3.2, T[1] + Math.sin(a) * rr);
    tyre.add(g);
    return g;
  });

  // ships of Tarshish: a curved hull, a mast and a square sail; some at anchor, two coming in by night
  const wood = MATERIALS.darkWood();
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xcfc3a6, roughness: 1, side: THREE.DoubleSide });
  const hullGeo = new THREE.BoxGeometry(14, 2.4, 4, 8, 1, 1);
  const hp = hullGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const t = Math.abs(hp.getX(i)) / 7;
    hp.setZ(i, hp.getZ(i) * (1 - 0.85 * t * t));
    hp.setY(i, hp.getY(i) + 1.8 * t * t * t + (hp.getY(i) < 0 ? 0.6 * t : 0));
  }
  hullGeo.computeVertexNormals();
  const ship = (furled) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hullGeo, wood));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 11, 6).translate(0, 6, 0), wood));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 5).rotateX(Math.PI / 2).translate(0, furled ? 10.5 : 10.8, 0), wood));
    if (!furled) g.add(new THREE.Mesh(new THREE.PlaneGeometry(8.6, 6.5, 4, 3).translate(0, 7.5, 0).rotateY(Math.PI / 2), sailMat));
    else g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8.6, 6).rotateX(Math.PI / 2).translate(0, 10.1, 0), sailMat));
    const lamp = glowSprite(0xffb050, 1.4, 0.8);
    lamp.position.set(-6.2, 3.4, 0);
    g.add(lamp);
    tyre.add(g);
    return g;
  };
  const harbour = (a, out) => { const rr = shore(a) + out; return [T[0] + Math.cos(a) * rr, T[1] + Math.sin(a) * rr]; };
  const fleet = [
    { at: harbour(1.42, 12), yaw: 0.4, furled: true },
    { at: harbour(1.55, 14), yaw: -0.3, furled: true },
    { at: harbour(1.5, 24), yaw: 1.2, furled: true },
    { at: harbour(0.05, 12), yaw: 1.7, furled: true },
    { at: [T[0] + 80, T[1] + 120], yaw: 2.2, furled: false },
    { at: [T[0] - 90, T[1] + 70], yaw: 0.9, furled: false },
  ].map((s, i) => {
    const g = ship(s.furled);
    g.position.set(s.at[0], -0.4, s.at[1]);
    g.rotation.y = s.yaw;
    return { g, ...s, ph: i * 1.7 };
  });

  // ---------------------------------------------------------------- the cloud the view rises through
  const cloudMat = (seed) => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uShow: { value: 0 }, uLight: { value: new THREE.Color(0.32, 0.36, 0.44) }, uSeed: { value: seed } },
    vertexShader: /* glsl */ `varying vec2 vP; varying float vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uShow, uSeed;
      uniform vec3 uLight;
      varying vec2 vP;
      varying float vD;
      ${NOISE}
      void main() {
        vec2 p = vP * 0.004 + uSeed;
        float n = snoise(vec3(p, uTime * 0.01)) * 0.55 + snoise(vec3(p * 2.3, uTime * 0.016 + 3.0)) * 0.3 + snoise(vec3(p * 5.1, uTime * 0.02 + 7.0)) * 0.15;
        float a = smoothstep(-0.15, 0.45, n) * uShow;
        a *= smoothstep(1.0, 40.0, vD); // thin when the eye is inside it
        a *= 1.0 - smoothstep(500.0, 1100.0, vD); // no hard edge at the horizon
        gl_FragColor = vec4(uLight * (0.75 + 0.35 * n), a * 0.85);
      }
    `,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const clouds = [180, 208, 236].map((y, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), cloudMat(i * 3.7));
    m.position.set(T[0], y, T[1] - 200);
    m.renderOrder = 3;
    tyre.add(m);
    return m;
  });
  const night = new THREE.Color(0.3, 0.34, 0.42);
  const dawnLight = new THREE.Color(1.0, 0.95, 0.86);

  // a soft dark band where his words sit, so they stay legible over the lit roofs (as in the castout scene)
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uAmount: { value: 0 }, uAt: { value: 0.56 }, uWidth: { value: ctx.mobile ? 0.2 : 0.15 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vUv; uniform float uAmount, uAt, uWidth; void main() { float d = (vUv.y - uAt) / uWidth; gl_FragColor = vec4(0.02, 0.014, 0.01, 0.7 * uAmount * exp(-d * d)); }",
      transparent: true, depthTest: false, depthWrite: false, fog: false,
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 999;
  veil.visible = false;
  L.add(veil);
  const veilDir = new THREE.Vector3();

  L.onUpdate(({ rel, time, wind, reducedMotion, camera }) => {
    trees.update({ time, wind });
    const band = pulse(rel, 11.2, 12.2, 16.5, 17.3);
    veil.visible = band > 0.01;
    if (veil.visible) {
      veil.material.uniforms.uAmount.value = band;
      veil.position.copy(camera.position).addScaledVector(camera.getWorldDirection(veilDir), 0.3);
      veil.quaternion.copy(camera.quaternion);
      const vh = 2 * 0.3 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      veil.scale.set(vh * Math.max(3, camera.aspect * 1.5), vh * 1.05, 1);
    }
    chebar.visible = rel < 11;
    tyre.visible = rel > 7.5;
    embers.forEach((g, i) => { g.material.opacity = 0.45 + (reducedMotion ? 0 : 0.12 * Math.sin(time * 3 + i * 2)); });
    // the river at night: dark, keeping only a little of the sky's reflection; the open sea a little more
    // (given the scene's environment as its own map, so its intensity can differ from everything else's)
    if (L.scene.environment) {
      L.water.material.envMap = L.scene.environment;
      L.water.material.envMapIntensity = L.scene.environmentIntensity * lerp(0.38, 0.6, sramp(rel, 8, 10));
    }

    // the royal light: full over the height while he speaks, then shrinking to a lamp — "yet thou art a man"
    const full = sramp(rel, 9, 12.5);
    const shrink = sramp(rel, 17, 20.5);
    const breathe = reducedMotion ? 1 : 1 + 0.05 * Math.sin(time * 0.9);
    royal.scale.setScalar(lerp(40, 4, shrink) * breathe * (0.6 + 0.4 * full));
    // while he speaks the halo is held low, so his words stay clear of his light
    const words = pulse(rel, 11.5, 12.3, 16.3, 17);
    royal.material.opacity = full * lerp(0.9, 0.55, shrink) * (1 - 0.6 * words);
    royalCore.scale.setScalar(lerp(9, 1.6, shrink));
    royalCore.material.opacity = full * lerp(1, 0.7, shrink);
    royalLamp.intensity = full * lerp(900, 60, shrink);
    lit.color.setRGB(1, 0.75, 0.44).multiplyScalar(lerp(1.0, 0.6, shrink));
    lampMat.opacity = 0.9 * (1 - 0.4 * sramp(rel, 21, 23.5)) * (1 - sramp(rel, 23.5, 25));
    heads.forEach((g) => { g.material.opacity = 0.75 * (1 - 0.5 * shrink); });

    for (const s of fleet) {
      const bob = reducedMotion ? 0 : Math.sin(time * 0.8 + s.ph);
      s.g.position.y = -0.5 + bob * 0.15;
      s.g.rotation.z = bob * 0.03;
    }

    // the cloud gathers at the lamentation; above it the light of the next scene
    const show = sramp(rel, 21.5, 23.5);
    const light = sramp(rel, 23.5, 26);
    for (const c of clouds) {
      c.material.uniforms.uTime.value = reducedMotion ? 0 : time;
      c.material.uniforms.uShow.value = show;
      c.material.uniforms.uLight.value.copy(night).lerp(dawnLight, light);
    }
  });
  return L;
}
