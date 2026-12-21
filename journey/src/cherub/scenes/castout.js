// Cast out of the mountain of God (Ezekiel 28:16-19). The end of the cherub as he was: on the crest of the
// holy mountain, at the height of his pride, a light from above (a force with no figure) casts him out; he
// falls backward over the rim, down the mountain's face and through the sea of mist; the stones of fire he
// walked among go dark one by one; he lies on the dark plain at the mountain's foot, and the kings of the
// earth stand in ranks and behold him, the king of Tyre nearest; a fire comes out from the midst of him and
// leaves a heap of ashes, his stones dark and strewn; and the kings, astonished, draw back into the dusk.
//
//   "therefore I will cast thee as profane out of the mountain of God": the light comes down on the crest,
//     his harsh brightness goes out, and he is thrown backward over the rim, down the face, into the mist.
//   "and I will destroy thee, O covering cherub, from the midst of the stones of fire": back on the summit,
//     empty now, the ring of the stones goes dark, one stone after another, from where he stood round to
//     the far side.
//   "I will cast thee to the ground, I will lay thee before kings, that they may behold thee": he lies on his
//     back on the plain below the mountain, his wings spread on the ground, dull gold; the kings stand off in
//     ranks, robed and crowned, and look on; the king of Tyre, in his purple, stands nearest.
//   "therefore will I bring forth a fire from the midst of thee ... ashes upon the earth": the fire comes out
//     of him (never down on him): his gold goes to char, then to a low grey heap, the nine dark and strewn,
//     the embers going up.
//   "All they that know thee among the people shall be astonished at thee": the kings start back and draw
//     away, and dusk comes down on the plain.
//
// All state comes from rel and time: where he is in the fall, his pose, the stones, the burning and the
// ashes, the kings and the camera are functions of rel; time moves only the flicker of fire, the embers and
// the smoke (and with reduced motion they follow rel). The cuts go through a dip to dark.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { anointedCherub } from "../../kit/cherub.js";
import { cameraRig, glowSprite, lerp, pulse, sramp } from "../../kit/common.js";
import { flame, lightShaft, smoke } from "../../kit/effects.js";
import { figure, personMaterial, robedGeometry } from "../../kit/figures.js";
import { createLandscape } from "../../kit/landscape.js";
import { FIRE_EMISSIVE, height } from "../../kit/mountain.js";
import { fbm2, rng } from "../../engine/noise.js";
import { C, F, createCrest, crestGround, gardenOfGod, keepAbove, meshGround, summitStones, terrainSegments, turn } from "../garden-of-god.js";

const clamp01 = (x) => Math.min(1, Math.max(0, x));

// ---- where: out from the summit over the western rim (D, horizontal), and across it (S)
const D = new THREE.Vector2(C.x, C.y).normalize();
const S = new THREE.Vector2(-D.y, D.x);
const SCALE = 2.2; // the cherub's
const MID = 2.6 * SCALE; // from his feet to his middle

// ---- the three parts, and the cuts between them (each through a dip to dark)
const CUT1 = 6.85; // the fall, then the summit
const CUT2 = 12.85; // the summit, then the plain
const dip = (rel) => Math.max(pulse(rel, 6.45, 6.8, 6.9, 7.25), pulse(rel, 12.45, 12.8, 12.9, 13.25));

// ---- the fall
const T0 = 1.65; // thrown
const T1 = 6.65; // under the mist (and the cut at CUT1)
const struck = (rel) => pulse(rel, 0.35, 1.45, 2.6, 4.4); // the light from above
const flash = (rel) => pulse(rel, 1.4, 1.62, 1.75, 2.3);
const prideAt = (rel) => 1 - sramp(rel, 0.9, 1.9); // his harsh brightness put out
const fallPose = (rel) => sramp(rel, T0, 3.5);

// ---- the summit: the stones go out one by one, from where he stood round both ways to the far side
const OUT0 = 7.55;
const OUT_STEP = 0.18;
const OUT_LEN = 0.38;

// ---- the plain
const burnAt = (rel) => sramp(rel, 20.3, 25.2);
const ashAt = (rel) => sramp(rel, 24.6, 28.2);
const astonished = (rel) => sramp(rel, 28.4, 29.6);
const dusk = (rel) => sramp(rel, 27, 35);

/** The path of his middle in the fall (world), from the crest to under the mist, at rel. */
export function fallPath(yTop) {
  const at = (k, y) => new THREE.Vector3(C.x + D.x * k, y, C.y + D.y * k);
  const curve = new THREE.CatmullRomCurve3([
    at(0, yTop + MID),
    at(12, yTop + MID + 4),
    at(34, yTop + MID - 1),
    at(70, 4),
    at(140, -92),
    at(235, -262),
    at(320, -372),
  ], false, "centripetal");
  curve.arcLengthDivisions = 400;
  const out = new THREE.Vector3();
  return (rel) => {
    const t = clamp01((rel - T0) / (T1 - T0));
    // thrown up and out, then falling ever faster
    return curve.getPointAt(Math.pow(t, 1.75), out);
  };
}

// the light of the fire in the heap, specks of ember on the grey
function emberSpecks() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, size, size);
  const r = rng(77);
  for (let i = 0; i < 260; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = 0.8 + r() * 2.2;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad * 2);
    const a = 0.35 + r() * 0.65;
    grad.addColorStop(0, `rgba(255,${150 + Math.floor(r() * 80)},60,${a})`);
    grad.addColorStop(1, "rgba(255,80,20,0)");
    g.fillStyle = grad;
    g.fillRect(x - rad * 2, y - rad * 2, rad * 4, rad * 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// embers going up from him: each leaves a place along his body and rises, drifting downwind; the phase of
// each is time (or rel), so nothing accumulates
function embers(count, seed) {
  const r = rng(seed);
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set([r() * 2 - 1, r() * 2 - 1, 0.05 + r() * 0.12, 5 + r() * 22], i * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(data, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 }, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uAlong: { value: new THREE.Vector3(1, 0, 0) },
      uAcross: { value: new THREE.Vector3(0, 0, 1) }, uWind: { value: new THREE.Vector3(1, 0, 0) }, uLen: { value: 6 }, uWidth: { value: 2.5 },
      uPixelRatio: { value: 1 }, uSize: { value: 0.35 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uT, uAmount, uLen, uWidth, uPixelRatio, uSize;
      uniform vec3 uCenter, uAlong, uAcross, uWind;
      varying float vAlpha, vLife;
      void main() {
        float life = fract(uT * aSeed.z + aSeed.x * 0.37 + aSeed.y * 0.71);
        vec3 p = uCenter + uAlong * aSeed.x * uLen + uAcross * aSeed.y * uWidth;
        p.y += 0.8 + life * aSeed.w;
        p += uWind * life * life * aSeed.w * 0.5;
        p.x += sin(uT * 1.3 + aSeed.x * 20.0) * 0.6 * life;
        p.z += cos(uT * 1.1 + aSeed.y * 20.0) * 0.6 * life;
        vLife = life;
        vAlpha = uAmount * smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.55, 1.0, life));
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPixelRatio * (300.0 / max(1.0, -mv.z)) * (1.0 - 0.6 * life);
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha, vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.15, 1.0, d)) * vAlpha;
        vec3 c = mix(vec3(1.0, 0.72, 0.3), vec3(0.75, 0.16, 0.04), smoothstep(0.1, 0.8, vLife));
        gl_FragColor = vec4(c * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

// a circlet of gold with low points, to sit on a figure's head covering (figure space, 1.75 tall)
function circlet({ points = 7, tall = 0.12, r = 0.13 } = {}) {
  const parts = [];
  const ring = new THREE.TorusGeometry(r, 0.026, 4, 18);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 1.7, 0);
  parts.push(ring);
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const c = new THREE.ConeGeometry(0.032, tall, 4);
    c.translate(Math.sin(a) * r, 1.7 + tall / 2 + 0.01, Math.cos(a) * r);
    parts.push(c);
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { g.deleteAttribute("uv"); return g; }));
}

export function create(ctx) {
  const phone = Boolean(ctx.mobile);
  const low = ctx.quality === "low";
  const SEGS = terrainSegments(ctx);
  const ground = meshGround(SEGS);
  const crestAt = crestGround(SEGS);
  const yTop = crestAt(C.x, C.y);
  const path = fallPath(yTop);

  // the plain at the foot of the mountain, where the fall comes down (the mountain's own lowland, dark)
  const G = new THREE.Vector2(C.x + D.x * 430, C.y + D.y * 430);
  const plainAt = (x, z) => Math.max(ground(x, z), height(x, z)) + 0.35;
  const yG = plainAt(G.x, G.y);
  const W = (a, b, y) => new THREE.Vector3(G.x + D.x * a + S.x * b, yG + y, G.y + D.y * a + S.y * b);

  const L = createLandscape(ctx, {
    terrain: null,
    water: null,
    sky: (rel) => {
      if (rel < CUT2) {
        const a = lerp(0.45, 0.8, sramp(rel, 2, 12));
        const st = 0.18 * sramp(rel, 6, 9);
        return [[1 - a - st, "morning"], [a, "ash"], [st, "storm"]];
      }
      const k = dusk(rel);
      const n = sramp(rel, 31, 36);
      return [[1 - k, "ash"], [k * (1 - 0.55 * n), "dusk"], [k * 0.55 * n, "night"]];
    },
    wind: (rel) => (rel < CUT1 ? 0.5 + 0.4 * fallPose(rel) : rel < CUT2 ? 0.55 : 0.4),
    camera: [[0, [C.x, yTop + 30, C.y + 60], [C.x, yTop, C.y], 46], [36, [G.x, yG + 30, G.y + 60], [G.x, yG, G.y], 46]], // (replaced each frame)
    grade: () => ({ bloom: 0.16, threshold: 1.2, saturation: 1.0, exposure: 1.0 }),
    audio: (rel) => {
      const fallW = rel < CUT1 ? fallPose(rel) : 0;
      const top = rel >= CUT1 && rel < CUT2;
      const plain = rel >= CUT2;
      const lit = top ? 1 - stonesOut(rel) / 24 : rel < CUT1 ? 1 : 0;
      const b = burnAt(rel);
      const fire = plain ? clamp01(b * 3) * (1 - 0.3 * b) * (1 - ashAt(rel)) : 0;
      const after = plain ? sramp(rel, 27, 35) : 0;
      return {
        drone: (rel < CUT1 ? 0.18 + 0.35 * struck(rel) : top ? 0.22 : 0.18 + 0.15 * fire) * (1 - 0.6 * after),
        shimmer: rel < CUT1 ? 0.45 * struck(rel) : 0,
        wind: rel < CUT1 ? 0.25 + 0.65 * fallW * (1 - sramp(rel, 6.2, 6.9)) : top ? 0.3 : 0.2 + 0.1 * fire - 0.08 * after,
        water: 0,
        birds: 0,
        fire: top ? 0.15 * lit : rel < CUT1 ? 0.08 * (1 - fallW) : 0.65 * fire + 0.12 * pulse(rel, 24, 25.5, 27, 30),
        pipes: 0,
      };
    },
  });

  // ---- the garden and the summit, as the earlier scenes left them
  const sight = [[[C.x, C.y], [C.x - D.x * 62 + S.x * 24, C.y - D.y * 62 + S.y * 24], 14]];
  const garden = gardenOfGod(L, ctx, { clear: [[C.x, C.y, 64]], sight });
  const crest = createCrest(SEGS, garden.terrain.material, { phone });
  L.add(crest.mesh);
  const { fire, light: fireLight, stonesAt, mesh: stoneMesh } = summitStones(L, ground);
  const GLOW_SULLEN = new THREE.Color(0x7a1004);
  // each stone put out on its own: a per-stone darkness on the kit's inner fire (this scene's material only)
  const outs = new Array(24).fill(0);
  {
    const mat = stoneMesh.material;
    const prior = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      prior(shader);
      shader.uniforms.uOut = { value: outs };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float stone;\nvarying float vStone;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvStone = stone;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vStone;\nuniform float uOut[24];")
        .replace(FIRE_EMISSIVE, FIRE_EMISSIVE.replace(";", " * (1.0 - uOut[int(vStone + 0.5)]);"));
      if (!shader.fragmentShader.includes("uOut[int(vStone")) console.warn("castout: the stones-of-fire emissive line was not found; the stones will not go out one by one");
    };
    mat.customProgramCacheKey = () => "stones-of-fire-inner-put-out";
  }
  // the order they go out in: from the stone where he stood, round both ways, to the far side
  const first = ((Math.round(Math.atan2(F.y, F.x) / ((Math.PI * 2) / 24)) % 24) + 24) % 24;
  const order = [first];
  for (let k = 1; order.length < 24; k++) {
    order.push((first + k) % 24);
    if (order.length < 24) order.push((first - k + 24) % 24);
  }
  const outAt = new Array(24);
  order.forEach((s, j) => { outAt[s] = OUT0 + j * OUT_STEP; });
  function stonesOut(rel) {
    let n = 0;
    for (let s = 0; s < 24; s++) n += sramp(rel, outAt[s], outAt[s] + OUT_LEN);
    return n;
  }
  // as each goes out, its last spark goes up
  const sparks = stonesAt.map(() => {
    const s = glowSprite(0xff7a30, 3, 0);
    s.material.fog = false;
    L.add(s);
    return s;
  });

  // ---- the light from above: a force with no figure, only light, coming down on the crest
  const shaft = lightShaft({ length: 700, top: 30, bottom: 7, color: [1, 0.97, 0.9], gain: 1.3 });
  shaft.position.set(C.x, yTop - 1.5, C.y);
  shaft.frustumCulled = false;
  L.add(shaft);
  const fromAbove = new THREE.PointLight(0xfff4e6, 0, 160, 1.3);
  fromAbove.position.set(C.x, yTop + 26, C.y);
  L.add(fromAbove);
  const above = glowSprite(0xfff6e8, 90, 0); // the light on the crest where it comes down
  above.material.fog = false;
  above.position.set(C.x, yTop + 9, C.y);
  L.add(above);

  // ---- him
  const cherub = anointedCherub({ detail: phone ? "low" : "high", embers: true });
  L.add(cherub.group);
  const wingsUp = ["left", "right"].map((s) => cherub.group.getObjectByName(`wing-up-${s}`));
  const wingsCover = ["left", "right"].map((s) => cherub.group.getObjectByName(`wing-cover-${s}`));
  const wingMat = wingsUp[0].children[0].children[0].material;
  const gems = cherub.stoneAnchors.map((a) => a.userData.gem);
  const faceOut = Math.atan2(-D.x, -D.y); // facing back into the garden, his back to the void
  // laid on the plain: along S, his head to +S (the group's -z), his middle on G
  const layYaw = Math.atan2(-S.x, -S.y);
  const feet = new THREE.Vector2(G.x - S.x * MID, G.y - S.y * MID);
  const head = new THREE.Vector2(G.x + S.x * MID, G.y + S.y * MID);
  const layTilt = Math.atan2(plainAt(head.x, head.y) - plainAt(feet.x, feet.y), 2 * MID);
  const yFeet = plainAt(feet.x, feet.y);

  // the fire from the midst of him: flames that come out of him along his body (more than the kit's six)
  const NF = phone ? 7 : 12;
  const flames = Array.from({ length: NF }, (_, i) => {
    const f = flame({ width: 3 + (i % 3) * 0.7, height: 4.6 + (i % 4) * 0.7, gain: 1.15, seed: 40 + i * 3.1 });
    L.add(f);
    return { f, along: ((i + 0.5) / NF) * 2 - 1, across: ((i * 0.618) % 1) * 2 - 1, k: i };
  });
  const radiance = glowSprite(0xff7020, 26, 0);
  radiance.material.fog = false;
  L.add(radiance);
  const heapLight = new THREE.PointLight(0xff6a24, 0, 70, 1.4);
  L.add(heapLight);
  const emberPoints = embers(phone ? 160 : 320, 91);
  L.add(emberPoints);
  const eu = emberPoints.material.uniforms;
  const smokeCol = smoke({ count: phone ? 260 : 520, rise: 46, spread: 5, lean: [D.x * 0.35, D.y * 0.35], color: [0.28, 0.26, 0.25], opacity: 0.3, size: 14, seed: 12 });
  smokeCol.position.set(G.x, yG + 1, G.y);
  L.add(smokeCol);
  const su = smokeCol.material.uniforms;

  // the heap of ashes he becomes: a low grey mound over the shape of him, the last fire in it in specks
  const heap = (() => {
    const g = new THREE.SphereGeometry(1, phone ? 28 : 48, phone ? 8 : 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const y = p.getY(i);
      const n = 1 + 0.22 * fbm2(x * 2.1 + 3, z * 2.1, 3, 8);
      p.setXYZ(i, x * n, y * (0.75 + 0.45 * fbm2(x * 3.3, z * 3.3 + 7, 2, 4) + 0.25), z * n);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4a4744, roughness: 1, metalness: 0, emissive: 0xff8a3a, emissiveMap: emberSpecks(), emissiveIntensity: 0 }));
    m.position.set(G.x, yG - 0.25, G.y);
    m.rotation.y = layYaw;
    return m;
  })();
  L.add(heap);

  // ---- the plain: dark ground at the mountain's foot, scorched grey where he lies
  const plain = (() => {
    const R = 240;
    const NR = phone ? 34 : 60;
    const NA = phone ? 64 : 120;
    const pos = [];
    const col = [];
    for (let i = 0; i <= NR; i++) {
      const r = R * Math.pow(i / NR, 1.6);
      for (let j = 0; j < NA; j++) {
        const a = (j / NA) * Math.PI * 2;
        const x = G.x + Math.cos(a) * r;
        const z = G.y + Math.sin(a) * r;
        const edge = Math.max(0, (r - R * 0.8) / (R * 0.2));
        pos.push(x, plainAt(x, z) - 4 * edge * edge, z);
        const n = fbm2(x * 0.05, z * 0.05, 4, 61) * 0.5 + 0.5;
        const f = fbm2(x * 0.4, z * 0.4, 2, 62) * 0.5 + 0.5;
        const scorch = Math.exp(-((r / 16) ** 2));
        const v = 0.06 + 0.05 * n + 0.02 * f;
        col.push(v * 1.18 + 0.1 * scorch, v * 1.02 + 0.09 * scorch, v * 0.88 + 0.085 * scorch);
      }
    }
    const idx = [];
    for (let i = 0; i < NR; i++) {
      for (let j = 0; j < NA; j++) {
        const a = i * NA + j;
        const b = i * NA + ((j + 1) % NA);
        idx.push(a, b, a + NA, b, b + NA, a + NA);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    m.receiveShadow = true;
    m.userData.noShadow = true;
    return m;
  })();
  L.add(plain);

  // ---- the kings: ranks on the far side of him from the mountain, robed, crowned with simple circlets
  const KS = 2.4;
  const ranks = phone ? [25, 33, 41] : [24, 31, 38, 45];
  const spread = phone ? 1.05 : 1.15; // half the arc, in radians off D
  const rk = rng(907);
  const kings = [];
  for (const r of ranks) {
    const n = Math.round((2 * spread * r) / 6.4);
    for (let i = 0; i < n; i++) {
      const a = -spread + (2 * spread * (i + 0.5)) / n + (rk() - 0.5) * 0.06;
      const rr = r + (rk() - 0.5) * 2.4;
      kings.push({ a, r: rr, k: KS * (0.94 + rk() * 0.12), turn: (rk() - 0.5) * 0.25, delay: rk() * 1.6, robe: Math.floor(rk() * 3) });
    }
  }
  // gold that catches what light there is, so the circlets read at a distance and in the dusk
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xe0b050, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.2, emissive: 0x6a4410, emissiveIntensity: 0.55 });
  // the kings' cloth: crowned, bareheaded, so their hair (dark, a few grey) shows where the head covering
  // would be, and the face and beard under it; and (the person material takes each one's colours from
  // where he stands, and the kings move) each keeps his own colours from a seed of his own
  const kingMaterial = (robe, instanced) => {
    const m = personMaterial({ robe });
    const prior = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      prior(shader, renderer);
      if (instanced) {
        shader.vertexShader = shader.vertexShader
          .replace("attribute float part;", "attribute float part;\nattribute float aKing;")
          .replace("seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);", "seed = aKing;");
      }
      shader.fragmentShader = shader.fragmentShader
        .replace("vec3 col = robeC;", "vec3 col = robeC;\n        vec3 hairC = mix(vec3(0.06, 0.045, 0.035), vec3(0.3, 0.28, 0.26), step(0.8, fract(vSeed * 9.1)));")
        .replace("else if (pid == 3.0) col =", "else if (pid == 3.0) col = hairC; else if (pid == -3.0) col =");
    };
    m.customProgramCacheKey = () => (instanced ? "person-kings" : "person-king");
    return m;
  };
  const robes = [0x6e1c14, 0x1f2c4e, 0x7a6a4e].map((c) => kingMaterial(c, true));
  // a simple beard for each (the crowd figures are too coarse to carry one)
  const beardGeo = (() => {
    const g = new THREE.SphereGeometry(0.078, 10, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
    g.scale(1, 1.3, 0.9);
    g.translate(0, 1.6, 0.04);
    return g;
  })();
  const beardMat = new THREE.MeshStandardMaterial({ color: 0x1e1610, roughness: 0.9 });
  const kingGeo = robedGeometry(1.75, { detail: "low" });
  const kingMeshes = robes.map((m, j) => {
    const n = kings.filter((k) => k.robe === j).length;
    const geo = kingGeo.clone();
    geo.setAttribute("aKing", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, () => rk()), 1));
    const mesh = new THREE.InstancedMesh(geo, m, n);
    mesh.frustumCulled = false;
    mesh.userData.noShadow = true;
    L.add(mesh);
    return mesh;
  });
  const crowns = new THREE.InstancedMesh(circlet(), crownMat, kings.length);
  crowns.frustumCulled = false;
  crowns.userData.noShadow = true;
  L.add(crowns);
  const beards = new THREE.InstancedMesh(beardGeo, beardMat, kings.length);
  beards.frustumCulled = false;
  beards.userData.noShadow = true;
  L.add(beards);
  // the king of Tyre: nearest of all, in his purple, the echo of the one he looks on
  // (he stands apart from the ranks, on the near side of him, toward the mountain)
  const TYRE = { a: Math.PI - 0.35, r: 13 };
  const tyre = figure(1.75, { material: kingMaterial(0x6a1a5e, false) });
  tyre.add(new THREE.Mesh(circlet({ points: 9, tall: 0.16, r: 0.132 }), crownMat));
  tyre.scale.setScalar(KS * 1.02);
  L.add(tyre);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const qLean = new THREE.Quaternion();
  const vS = new THREE.Vector3();
  const vP = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const SIDE = new THREE.Vector3(1, 0, 0);
  const kingAt = (a, r, out) => out.set(G.x + (D.x * Math.cos(a) + S.x * Math.sin(a)) * r, 0, G.y + (D.y * Math.cos(a) + S.y * Math.sin(a)) * r);
  // where the kings stand and how they lean, at rel: they stand and look; astonished, they start back and
  // draw away, each in his own time
  function placeKings(rel) {
    const counts = [0, 0, 0];
    const lean = -0.11 * astonished(rel);
    kings.forEach((k, i) => {
      const w = sramp(rel, 29.4 + k.delay, 34.6 + k.delay * 0.6);
      kingAt(k.a, k.r + 15 * w, vP);
      vP.y = plainAt(vP.x, vP.z) - 0.05;
      const yaw = Math.atan2(G.x - vP.x, G.y - vP.z) + k.turn;
      q.setFromAxisAngle(UP, yaw).multiply(qLean.setFromAxisAngle(SIDE, lean * (0.7 + 0.6 * ((i * 0.37) % 1))));
      m4.compose(vP, q, vS.setScalar(k.k));
      kingMeshes[k.robe].setMatrixAt(counts[k.robe]++, m4);
      crowns.setMatrixAt(i, m4);
      beards.setMatrixAt(i, m4);
    });
    for (const m of kingMeshes) m.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    beards.instanceMatrix.needsUpdate = true;
    const w = sramp(rel, 30.6, 35.6);
    kingAt(TYRE.a, TYRE.r + 11 * w, tyre.position);
    tyre.position.y = plainAt(tyre.position.x, tyre.position.z) - 0.05;
    tyre.rotation.set(0, 0, 0);
    tyre.quaternion.setFromAxisAngle(UP, Math.atan2(G.x - tyre.position.x, G.y - tyre.position.z)).multiply(qLean.setFromAxisAngle(SIDE, lean * 1.2));
    return w;
  }

  // ---- the views. The fall: the camera rides beside him (keys about where he is at each key's rel), and
  // looks a little below him, so he is above the words.
  const off = (rel, a, b, y) => {
    const p = path(rel);
    return [rel, [p.x + D.x * a + S.x * b, p.y + y, p.z + D.y * a + S.y * b]];
  };
  const fallKeys = [
    [0, [C.x - D.x * 80 + S.x * 30, yTop + 6, C.y - D.y * 80 + S.y * 30]],
    [T0, [C.x - D.x * 70 + S.x * 26, yTop + 7, C.y - D.y * 70 + S.y * 26]],
    off(3.0, -6, 50, 8), // (from his side, so he is seen tipping back and going down)
    off(4.3, 18, 46, 16),
    off(5.6, 26, 44, 22),
    off(CUT1, 22, 36, 62),
  ].map(([u, p]) => [u, p, p, 46]);
  const fallRig = cameraRig(fallKeys);
  const fallLook = (rel) => lerp(-6, -16, sramp(rel, 1.6, 4)) * (phone ? 1.35 : 1);
  // the summit: wide over the ring from the side where he stood, coming round slowly
  const topKey = (u, a, dist, h) => {
    const v = turn(F, a);
    return [u, [C.x + v.x * dist, yTop + h, C.y + v.y * dist], [C.x, yTop - 5, C.y], 46];
  };
  const pd = phone ? 1.35 : 1;
  const pt = phone ? 1.15 : 1;
  const topRig = cameraRig([topKey(CUT1, 0.42, 60 * pt, 31 * pt), topKey(9.8, 0.12, 54 * pt, 28 * pt), topKey(CUT2, -0.2, 48 * pt, 24 * pt)]);
  // the plain: keys in the plain's own frame (a out along D from him, b across, y up), looking past him so
  // he lies below the words
  // (a phone's frame is narrow: further back, but less to the side)
  const pk = (u, a, b, y, la, lb, ly, fov, phoneLy = ly + 6) => [u, W(a * pd, b * (phone ? 0.5 : 1), y * pd).toArray(), W(la, lb, phone ? phoneLy : ly).toArray(), fov];
  // a key that looks along the line to him, with him `below` degrees under the middle of the frame
  const aim = (u, a, b, y, below, fov = 46) => {
    const cam = W(a * pd, b * (phone ? 0.5 : 1), y * pd);
    const to = W(0, 0, 1);
    const dx = to.x - cam.x;
    const dz = to.z - cam.z;
    const dh = Math.hypot(dx, dz);
    const pitch = Math.atan2(to.y - cam.y, dh) + THREE.MathUtils.degToRad(below + (phone ? 3 : 0));
    return [u, cam.toArray(), [cam.x + (dx / dh) * 45, cam.y + 45 * Math.tan(pitch), cam.z + (dz / dh) * 45], fov];
  };
  const plainRig = cameraRig([
    // cast to the ground: near him, from the kings' side, the mountain beyond
    pk(CUT2, 17, -12, 12, -30, 4, 7, 46),
    pk(15.0, 18, -6, 12.5, -30, 2, 7.5, 46),
    // round and up over him to the mountain's side
    // (on a phone, looking along the line to him, so he is in the frame with the kings beyond)
    phone ? aim(16.3, -6, -34, 24, 15, 48) : pk(16.3, -6, -34, 24, 40, 0, 10, 48),
    // before kings: from the mountain's side, him below, the ranks of the kings beyond against the sky,
    // the king of Tyre nearest
    pk(17.6, -40, -15, 15, 60, 0, 13, 48),
    pk(19.6, -43, -7, 15, 60, 0, 13.5, 48),
    // the fire from his midst: over the king of Tyre's shoulder
    pk(20.6, -34, -6, 13, 30, -4, 10, 46),
    pk(23.4, -32, -7, 12.5, 30, -4, 9.5, 46),
    // to ashes: nearer him
    // to ashes: nearer him, from off the king of Tyre's line, aimed so the heap is in the lower middle
    aim(25.6, -18, -11, 10.5, 12),
    aim(26.8, -17.5, -12, 10.2, 12),
    aim(28.0, -17, -13, 10, 12),
    // astonished: back and up, the kings drawing away from him into the dusk
    pk(30.5, -52, -8, 22, 60, 0, 19, 50),
    pk(36, -66, -11, 28, 60, 0, 23, 50),
  ]);

  // a soft dark band where the caption sits, and a dark for the cuts
  const veilDir = new THREE.Vector3();
  const screenPlane = (frag) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { uAmount: { value: 0 }, uAt: { value: 0.5 }, uWidth: { value: 0.14 } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: frag,
        transparent: true, depthTest: false, depthWrite: false, fog: false,
      }),
    );
    m.frustumCulled = false;
    L.add(m);
    return m;
  };
  const veil = screenPlane("varying vec2 vUv; uniform float uAmount, uAt, uWidth; void main() { float d = (vUv.y - uAt) / uWidth; gl_FragColor = vec4(0.02, 0.012, 0.008, 0.62 * uAmount * exp(-d * d)); }");
  veil.renderOrder = 999;
  const blackout = screenPlane("uniform float uAmount; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uAmount); }");
  blackout.renderOrder = 1000;

  const camLook = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const qFall = new THREE.Quaternion();
  const eFall = new THREE.Euler(0, 0, 0, "YXZ");
  const midUp = new THREE.Vector3();
  const along = new THREE.Vector3(S.x, 0, S.y);
  const across = new THREE.Vector3(D.x, 0, D.y);
  const MIDST = new THREE.Vector3(0, 0.06, -2.5);

  L.onUpdate((state) => {
    const { rel, time, pixelRatio, reducedMotion, camera } = state;
    const inFall = rel < CUT1;
    const onTop = rel >= CUT1 && rel < CUT2;
    const onPlain = rel >= CUT2;
    const T = reducedMotion ? rel * 0.6 : time; // the clock of the fire, embers and smoke

    // ---- the view
    if (inFall) {
      fallRig.apply(camera, rel, time, 0);
      const p = path(rel);
      camLook.set(p.x, p.y + fallLook(rel), p.z);
      camera.lookAt(camLook);
    } else if (onTop) {
      topRig.apply(camera, rel, time, reducedMotion ? 0 : 0.5);
    } else {
      plainRig.apply(camera, rel, time, reducedMotion ? 0 : 0.5);
    }
    keepAbove(camera, 2);
    const toSun = Math.max(0, camera.getWorldDirection(veilDir).dot(state.atmosphere.sunDir));
    garden.update(state, inFall ? 0.55 : onTop ? 0.6 : 0.35);

    // ---- the summit: shown in the fall and in the cut back to it
    const summit = !onPlain;
    crest.mesh.visible = summit;
    stoneMesh.visible = summit;
    for (let s = 0; s < 24; s++) outs[s] = onTop ? sramp(rel, outAt[s], outAt[s] + OUT_LEN) : 0;
    const lit = 1 - (onTop ? stonesOut(rel) / 24 : 0);
    fire.uHeat.value = onTop ? 0.5 : 0.17;
    fire.uWhite.value = 0;
    fire.uTime.value = reducedMotion ? 0 : time;
    fire.uFlare.value.set(C.x, C.y, 1, 0);
    stonesAt.forEach((s, i) => {
      s.glow.visible = summit;
      s.glow.material.color.copy(GLOW_SULLEN);
      s.glow.material.opacity = 0.75 * (1 - outs[i]);
      s.glow.scale.setScalar(10);
      // its last spark
      const t0 = outAt[i];
      const sp = onTop ? pulse(rel, t0, t0 + 0.08, t0 + 0.3, t0 + 1.0) : 0;
      sparks[i].visible = sp > 0.01;
      sparks[i].material.opacity = 0.7 * sp;
      sparks[i].position.set(s.x, ground(s.x, s.z) + 1.4 + 5 * sramp(rel, t0, t0 + 1.0), s.z);
    });
    fireLight.visible = summit;
    fireLight.color.setRGB(1, 0.22, 0.08);
    fireLight.position.set(C.x + F.x * 20, ground(C.x + F.x * 20, C.y + F.y * 20) + 2, C.y + F.y * 20);
    fireLight.intensity = 6 * lit;

    // the light from above
    const st = inFall ? struck(rel) : onTop ? 0.22 * (1 - sramp(rel, 10.5, 12.4)) : 0;
    shaft.material.uniforms.uAmount.value = st;
    // it comes down out of the sky onto the crest
    shaft.position.y = yTop - 1.5 + (inFall ? 420 * (1 - sramp(rel, 0.35, 1.45)) : 0);
    shaft.material.uniforms.uTime.value = reducedMotion ? 0 : time;
    shaft.visible = st > 0.005;
    fromAbove.intensity = 380 * st * (inFall ? 1 : 0.3);
    fromAbove.visible = st > 0.005;
    above.material.opacity = 0.18 * st * (inFall ? 1 : 0.5);
    above.visible = st > 0.005;

    // ---- him: cast down, then laid on the plain, burned, ashes
    const show = onTop ? 0 : 1;
    const b = onPlain ? burnAt(rel) : 0;
    const ash = onPlain ? ashAt(rel) : 0;
    const pride = inFall ? prideAt(rel) : 0;
    const glory = inFall ? lerp(0.65, 0.3, sramp(rel, 1.2, 3.2)) : 0.25;
    cherub.set({ show, time, glory, pride, burn: b, ash, walk: 0, music: 0, reducedMotion, pixelRatio, lie: onPlain ? 1 : 0 });
    if (inFall) {
      // thrown backward, face to the light, falling away; slowly turning; the great wings swept up
      const fp = fallPose(rel);
      const recoil = sramp(rel, 1.0, T0);
      eFall.set(-0.12 * recoil - 1.75 * fp, faceOut + 0.55 * sramp(rel, 2.4, CUT1), 0.18 * Math.sin(fp * 2.2));
      qFall.setFromEuler(eFall);
      cherub.group.quaternion.copy(qFall);
      const p = path(rel);
      midUp.set(0, MID, 0).applyQuaternion(qFall);
      cherub.group.position.copy(p).sub(midUp);
      wingsUp.forEach((w, i) => { w.rotation.z += (i ? -1 : 1) * -0.3 * fp; }); // (borne up by nothing: the great wings fall slack)
      wingsCover.forEach((w, i) => { w.rotation.z += (i ? -1 : 1) * -0.22 * fp; });
      cherub.light.intensity *= 1 - 0.5 * fp;
      cherub.light.position.set(0, 4.6, 7.5); // (the kit's place for it)
    } else if (onPlain) {
      cherub.group.rotation.set(layTilt, layYaw, 0, "YXZ");
      cherub.group.position.set(feet.x, yFeet + 0.12, feet.y);
      // his own light rises from his midst, not before him
      cherub.light.position.set(0, 3.2, -2.5);
      cherub.light.intensity *= 0.45;
      // the nine, strewn wider about the heap, a little larger, so the dark stones are seen
      const fall = ash * ash * (3 - 2 * ash);
      for (const g of gems) {
        g.position.sub(MIDST).multiplyScalar(1 + 0.9 * fall).add(MIDST);
        g.position.y = lerp(g.position.y, 0.05, fall);
        g.scale.setScalar(1 + 1.4 * fall);
      }
    }
    // the gold not mirroring the sky in the fall's glare
    wingMat.envMapIntensity = 0.45;
    if (inFall) wingMat.color.multiplyScalar(lerp(0.85, 1, 1 - struck(rel)));

    // ---- the fire from his midst, the embers, the smoke, the heap
    const fireAmt = clamp01(b * 3) * (1 - 0.3 * b) * (1 - ash);
    centre.set(G.x, yG + 1.2, G.y);
    for (const fl of flames) {
      const kk = fl.k / flames.length;
      const ph = reducedMotion ? kk : (time * 0.35 + kk * 1.7) % 1;
      fl.f.position.copy(centre).addScaledVector(along, fl.along * MID * 0.85).addScaledVector(across, fl.across * 1.1);
      fl.f.position.y += 0.4 + ph * 1.6;
      fl.f.material.uniforms.uTime.value = T + fl.k;
      fl.f.material.uniforms.uAmount.value = onPlain && fireAmt > 0.01 ? Math.min(1, 0.45 + 0.6 * fireAmt) * (0.9 + 0.1 * Math.sin(fl.k * 2.3)) * (1 - 0.25 * ph) : 0;
      fl.f.scale.y = (6.6 + (fl.k % 4) * 1.0) * (0.5 + 0.5 * fireAmt);
      fl.f.visible = fl.f.material.uniforms.uAmount.value > 0.003;
    }
    const glowIn = onPlain ? Math.max(fireAmt, 0.6 * pulse(rel, 24.5, 26, 27.5, 33) + 0.18 * ash) : 0;
    radiance.position.set(G.x, yG + 2.5, G.y);
    radiance.material.opacity = 0.12 * fireAmt + 0.06 * glowIn;
    radiance.scale.setScalar(26 + 10 * fireAmt);
    radiance.visible = radiance.material.opacity > 0.005;
    heapLight.position.set(G.x, yG + 3, G.y);
    heapLight.intensity = onPlain ? 28 * fireAmt : 0;
    heapLight.visible = heapLight.intensity > 0.01;
    eu.uT.value = T;
    eu.uAmount.value = onPlain ? clamp01(1.4 * fireAmt + 0.9 * ash * (1 - 0.7 * sramp(rel, 30, 36))) : 0;
    eu.uCenter.value.set(G.x, yG, G.y);
    eu.uAlong.value.copy(along);
    eu.uAcross.value.copy(across);
    eu.uWind.value.set(D.x * 0.35, 0, D.y * 0.35);
    eu.uLen.value = MID * 0.9;
    eu.uWidth.value = 2.2;
    eu.uPixelRatio.value = pixelRatio;
    eu.uSize.value = phone ? 0.6 : 0.42;
    emberPoints.visible = eu.uAmount.value > 0.005;
    su.uTime.value = reducedMotion ? rel * 3 : time;
    su.uAmount.value = onPlain ? clamp01(0.8 * fireAmt + 0.7 * pulse(rel, 24, 26, 28, 34)) : 0;
    smokeCol.visible = su.uAmount.value > 0.01;
    const mound = sramp(rel, 25.2, 28.4);
    heap.visible = onPlain && mound > 0.002;
    heap.scale.set(3.4 * (0.6 + 0.4 * mound), 1.35 * mound, MID * 1.25 * (0.75 + 0.25 * mound));
    heap.material.emissiveIntensity = 0.2 * pulse(rel, 25.5, 27, 28.5, 35) + 0.05 * mound;

    // ---- the plain and the kings
    plain.visible = onPlain;
    for (const m of kingMeshes) m.visible = onPlain;
    crowns.visible = onPlain;
    beards.visible = onPlain;
    tyre.visible = onPlain;
    if (onPlain) {
      const w = placeKings(rel);
      const walking = reducedMotion ? 0 : 0.7 * pulse(rel, 29.6, 30.6, 35, 36) + 0.4 * w * (1 - w);
      for (const m of robes) m.userData.uniforms.uWalk.value = walking;
    }

    // ---- the words, over a dark band; the cuts, through dark
    const place = (m, z) => {
      m.position.copy(camera.position).addScaledVector(camera.getWorldDirection(veilDir), z);
      m.quaternion.copy(camera.quaternion);
      const vh = 2 * z * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      m.scale.set(vh * Math.max(3, camera.aspect * 1.5), vh * 1.05, 1);
    };
    place(veil, 0.3);
    const title = pulse(rel, 28.2, 29, 35.2, 35.9);
    const on = Math.max(pulse(rel, 1.2, 2.0, 6.3, 6.9), pulse(rel, 6.9, 7.6, 12.3, 12.9), pulse(rel, 12.9, 13.6, 19.3, 19.9), pulse(rel, 19.8, 20.5, 27.8, 28.4), title);
    veil.material.uniforms.uAmount.value = on * (onPlain ? 0.85 : 0.75);
    veil.material.uniforms.uWidth.value = (phone ? 0.2 : 0.15) + 0.1 * title;
    veil.visible = veil.material.uniforms.uAmount.value > 0.01;
    place(blackout, 0.25);
    blackout.material.uniforms.uAmount.value = dip(rel);
    blackout.visible = blackout.material.uniforms.uAmount.value > 0.002;

    // ---- the grade
    const fl = inFall ? flash(rel) : 0;
    const s0 = inFall ? struck(rel) : 0;
    const k = onPlain ? dusk(rel) : 0;
    return {
      grade: {
        bloom: (0.14 + 0.1 * s0 + 0.22 * fl + 0.06 * fireAmt) * (1 - 0.4 * toSun),
        threshold: 1.15 - 0.15 * fl - 0.1 * fireAmt,
        saturation: onPlain ? lerp(0.9, 0.78, k) + 0.12 * fireAmt : lerp(0.92, 0.8, onTop ? 1 : 0),
        exposure: (onPlain ? lerp(1.12, 0.92, k) : onTop ? 1.0 : 1.0 + 0.04 * s0 + 0.08 * fl) * (1 - 0.1 * toSun),
        tint: onPlain ? [1.02 + 0.03 * fireAmt, 0.99, lerp(0.96, 1.04, k)] : [1, 0.99, lerp(1.02, 0.97, onTop ? 1 : 0)],
      },
    };
  });
  return L;
}
