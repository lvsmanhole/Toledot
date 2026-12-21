// Iniquity found (Ezekiel 28:15-18, 28:5-6). The turn: on the summit where he walked among the stones of fire,
// perfect in his ways, something is found in him; then his heart is lifted up, he climbs to the crest of the
// holy mountain, and his brightness turns harsh. The register is sorrow: nothing in him becomes monstrous. He
// stays the same golden cherub; only his light goes wrong, and the fire beneath him goes sullen.
//
//   "till iniquity was found in thee": close on his breast. The first of the nine, the sardius, flickers dark
//     for a moment, and the music drops a beat: the pipes falter and the light's pulse skips.
//   "By the multitude of thy merchandise ... violence, and thou hast sinned": symbolic, never a market. Motes
//     of light are drawn in from all round into his midst; the light about him churns; the stones of fire
//     dim and redden.
//   "thine heart is lifted up because of thy riches": he turns and climbs toward the crest of the summit,
//     and pride begins.
//   "Thine heart was lifted up because of thy beauty ... corrupted thy wisdom by reason of thy brightness":
//     pride goes to 1 as he nears the crest: the gold turns white-gold, the light harsh and cold, a bloom.
//   "thou hast set thine heart as the heart of God": he stands highest, on the crest, and the view is far
//     below him, looking up.
//   "Thou hast defiled thy sanctuaries": the view draws back; the stones of fire go from gold to a sullen red,
//     the music falls silent and the light stops beating.
//
// All state comes from rel and time: the climb, his turn, the pride, the stones and the camera are functions
// of rel; time moves only the beat, the churn and the flicker (and with reduced motion they follow rel).

import * as THREE from "three";

import { music } from "../../audio.js";
import { anointedCherub } from "../../kit/cherub.js";
import { cameraRig, glowSprite, lerp, pulse, sramp } from "../../kit/common.js";
import { createLandscape } from "../../kit/landscape.js";
import { createStonesOfFire, height } from "../../kit/mountain.js";
import { rng } from "../../engine/noise.js";
import { gardenOfGod, keepAbove, meshGround } from "../garden-of-god.js";

// the summit, the ring of the stones of fire and where he stood, as the covering scene left them
const C = new THREE.Vector2(-152, 60);
const F = new THREE.Vector2(0.95, 0.31).normalize();
const RW = 15;
const RS = 22;
const COUNT = 24;
const P0 = new THREE.Vector2(C.x + F.x * RW, C.y + F.y * RW);
const turn = (v, a) => new THREE.Vector2(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// the crest of the summit: a tor of the mountain's own rock within the ring, its top at the ring's centre, the
// highest ground on the holy mountain; it begins inside where he walked (RC < RW)
const RC = 13.5;
const TOP = 2.4;
const H = 5.6;
const rise = (r) => {
  const s = clamp01((RC - r) / (RC - TOP));
  return s * s * (3 - 2 * s);
};

// the climb: from where he stood (P0) to the crest (C), rel CL0 to CL1, setting out and arriving gently
const CL0 = 12;
const CL1 = 20.5;
const STRIDE = 2.6;
const CLIMB = RW - 0.6; // (he stops just short of the very centre, on the flat of the top)
function along(rel) {
  const t = clamp01((rel - CL0) / (CL1 - CL0));
  const a = 0.18;
  const v = 1 / (1 - a);
  if (t < a) return (v * t * t) / (2 * a);
  if (t > 1 - a) return 1 - (v * (1 - t) * (1 - t)) / (2 * a);
  return v * (t - a / 2);
}

// the beats of the scene, all of rel
const faltered = (rel) => pulse(rel, 2.85, 2.95, 3.5, 3.65); // the dropped beat
const sardiusDark = (rel) => Math.max(pulse(rel, 2.9, 3.0, 3.35, 3.55), 0.55 * pulse(rel, 3.75, 3.8, 3.9, 4.0));
const churning = (rel) => pulse(rel, 5.0, 6.6, 13.5, 16.5); // the light about him, merchandise and violence
const drawn = (rel) => pulse(rel, 5.2, 6.8, 12.5, 15.5); // the motes drawn in to his midst
const prideAt = (rel) => 0.35 * sramp(rel, 11, 15) + 0.65 * sramp(rel, 15.5, 20.8);
const spike = (rel) => pulse(rel, 20.6, 21.0, 21.15, 21.55); // the bloom at the crest, between the captions
const defiled = (rel) => sramp(rel, 25.8, 29.5);
const sullenAt = (rel) => 0.5 * sramp(rel, 6, 10) + 0.5 * defiled(rel); // the stones: gold, dimmed, sullen
const pipesAt = (rel) => (1 - faltered(rel)) * lerp(1, 0.85, pulse(rel, 5.5, 6.5, 10.5, 11.5)) * (1 - sramp(rel, 25.6, 27.6));

// the light of the music; with reduced motion the same beat, softer, on a steady glow
const beatLight = (time, level, reducedMotion) => (reducedMotion ? 0.2 * level + 0.5 * music(time, level) : music(time, level));

// the motes of light drawn in from all round into his midst: each comes in on a spiral to his breast and goes
// out there; the phase of each is time (or, with reduced motion, rel), so nothing accumulates
function motes(count, seed) {
  const r = rng(seed);
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set([r() * Math.PI * 2, 9 + r() * 26, 1 + r() * 16, 0.08 + r() * 0.14], i * 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(data, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uMidst: { value: 6.6 }, uPixelRatio: { value: 1 }, uSize: { value: 0.5 } },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uT, uAmount, uMidst, uPixelRatio, uSize;
      uniform vec3 uCenter;
      varying float vAlpha, vMix;
      void main() {
        float phase = fract(uT * aSeed.w + aSeed.x * 0.613);
        float k = pow(1.0 - phase, 1.4);
        float r = aSeed.y * k + 0.5;
        float a = aSeed.x + phase * 4.2;
        vec3 p = uCenter + vec3(cos(a) * r, mix(aSeed.z, uMidst, 1.0 - k), sin(a) * r);
        vAlpha = uAmount * smoothstep(0.0, 0.15, phase) * (1.0 - smoothstep(0.85, 1.0, phase));
        vMix = phase;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPixelRatio * (300.0 / max(1.0, -mv.z)) * (1.0 - 0.5 * phase);
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha, vMix;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.2, 1.0, d)) * vAlpha;
        vec3 c = mix(vec3(1.0, 0.66, 0.26), vec3(1.0, 0.3, 0.08), smoothstep(0.3, 0.95, vMix));
        gl_FragColor = vec4(c * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

export function create(ctx) {
  const phone = Boolean(ctx.mobile);
  const low = ctx.quality === "low";
  const ground = meshGround(phone ? 120 : low ? 170 : 280);
  const crestAt = (x, z) => ground(x, z) + H * rise(Math.hypot(x - C.x, z - C.y));
  const y0 = ground(P0.x, P0.y);
  const yTop = crestAt(C.x, C.y);

  // ---- the views, held relative to him (he moves only in the climb): a = angle off F (his front where he
  // stood), d = distance, lift = eye height over his feet, look = height looked at, fov
  const off = (u, a, d, lift, look, fov) => {
    const dir = turn(F, a);
    return [u, [dir.x * d, lift, dir.y * d], [0, look, 0], fov];
  };
  // (a phone's caption is taller and its frame narrow: the wide views stand him higher above the words)
  const lo = phone ? -5 : 0;
  const keys = [
    // till iniquity was found in thee: close on his breast, the nine above the words
    off(0, -0.16, phone ? 28 : 24, 7.6, phone ? 3.6 : 4.6, 34),
    off(3.1, -0.07, phone ? 24 : 20, 7.6, phone ? 3.9 : 4.9, 32),
    off(5.0, -0.2, phone ? 27 : 23, 7.8, phone ? 3.6 : 4.6, 34),
    // merchandise and violence: drawing back, him whole within the ring, the motes coming in from all round
    off(7.6, -0.5, 46, 15, -5 + lo, 48),
    off(10.6, -0.85, 50, 17, -6 + lo, 48),
    // lifted up: he turns and climbs; the view goes round to his side, then ahead of him, up the crest
    off(13.6, -1.45, 44, 15, -3 + lo, 46),
    off(16.8, -2.45, 40, 3, -3.6 + lo * 0.6, 50),
    off(19.6, -2.7, 36, 1, -3 + lo * 0.6, 50),
    // he turns on the crest to face out over the mountain, and the view sweeps down and round before him
    off(21.2, -1.3, 32, 0, 4 + lo * 0.4, 44),
    // as the heart of God: far below him, looking up
    off(22.8, -0.22, 40, -11, -3.2 + lo, 50),
    off(25.4, -0.14, 38, -11, -2.8 + lo, 50),
    // defiled: drawing back and up, the ring of the stones about him gone sullen
    off(28.2, 0.12, 64, 22, -7 + lo * 1.8, 46),
    off(32, 0.26, 74, 28, -8 + lo * 1.8, 46),
  ];
  const rig = cameraRig(keys);
  const world = (k, anchor) => [k[0], [anchor.x + k[1][0], anchor.y + k[1][1], anchor.z + k[1][2]], [anchor.x, anchor.y + k[2][1], anchor.z], k[3]];
  const atP0 = new THREE.Vector3(P0.x, y0, P0.y);
  const atTop = new THREE.Vector3(C.x, yTop, C.y);

  const L = createLandscape(ctx, {
    terrain: null,
    water: null,
    sky: (rel) => {
      const d = defiled(rel);
      const g = 0.4 * sramp(rel, 17, 22) * (1 - d);
      return d + g > 0.001 ? [[1 - g - 0.45 * d, "morning"], [g, "storm"], [0.45 * d, "ash"]] : "morning";
    },
    wind: (rel) => 0.35 + 0.35 * churning(rel) + 0.3 * defiled(rel),
    camera: [world(keys[0], atP0), world(keys[keys.length - 1], atTop)], // (replaced each frame below)
    grade: () => ({ bloom: 0.16, threshold: 1.2, saturation: 1.06, exposure: 1.0 }),
    audio: (rel) => {
      const p = prideAt(rel);
      const d = defiled(rel);
      return {
        drone: 0.12 + 0.2 * churning(rel) + 0.25 * p * (1 - d) + 0.2 * d,
        shimmer: (0.32 + 0.35 * p) * (1 - 0.8 * d),
        wind: 0.18 + 0.12 * churning(rel) + 0.25 * d,
        water: 0,
        birds: 0.08 * (1 - sramp(rel, 5, 9)),
        fire: 0.1 * churning(rel) + 0.12 * d,
        pipes: pipesAt(rel),
      };
    },
  });

  // the garden, the summit kept clear, the views to it open
  const sight = [
    [[P0.x, P0.y], world(keys[4], atP0)[1], 14],
    [[C.x, C.y], world(keys[keys.length - 1], atTop)[1], 22],
    [[C.x, C.y], world(keys[keys.length - 4], atTop)[1], 16],
  ].map(([a, p, r]) => [a, [p[0], p[2]], r]);
  const garden = gardenOfGod(L, ctx, { clear: [[C.x, C.y, 64]], sight });

  // ---- the crest: a disc of the mountain's own ground, in the terrain's own material, raised to a tor
  {
    const NR = phone ? 22 : 34;
    const NS = phone ? 44 : 80;
    const R = RC + 1.6;
    const positions = [];
    const splats = [];
    const lump = (x, z) => Math.sin(x * 0.83 + z * 0.37) * Math.sin(z * 0.71 - x * 0.29) + 0.5 * Math.sin(x * 1.9 - z * 1.3) * Math.sin(z * 2.2 + x * 0.6);
    for (let i = 0; i <= NR; i++) {
      const r = R * (i / NR);
      for (let j = 0; j < NS; j++) {
        const a = (j / NS) * Math.PI * 2;
        const x = C.x + Math.cos(a) * r;
        const z = C.y + Math.sin(a) * r;
        const s = rise(r);
        // rough between the foot and the flat top, where he stands it is level; past the foot it sinks under
        const rough = 4 * s * (1 - s);
        let y = ground(x, z) + H * s + 0.55 * rough * lump(x, z) + 0.25 * rough * Math.sin(H * s * 2.6);
        // (and at the foot it lies a little under the drawn ground, which is flat between the grid's corners
        // where meshGround is curved, so no sliver of it shows through)
        y -= 0.35 * (1 - s) ** 3;
        if (r > RC) y -= 0.9 * ((r - RC) / (R - RC));
        positions.push(x, y, z);
        const rock = clamp01((s - 0.08) * 2.6); // (at the foot, where it meets the ground, the ground's own cover)
        const dry = clamp01((y - 18) / 30);
        splats.push((1 - rock) * (1 - dry), (1 - rock) * dry, 0, rock);
      }
    }
    const index = [];
    for (let i = 0; i < NR; i++) {
      for (let j = 0; j < NS; j++) {
        const a = i * NS + j;
        const b = i * NS + ((j + 1) % NS);
        const c = a + NS;
        const d = b + NS;
        index.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("splat", new THREE.Float32BufferAttribute(splats, 4));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const crest = new THREE.Mesh(geometry, garden.terrain.material);
    crest.receiveShadow = true;
    L.add(crest);
  }

  // ---- the stones of fire, the full ring, burning from within, as he left them
  const fireStones = createStonesOfFire({ center: C, radius: RS, count: COUNT, inner: true });
  L.add(fireStones);
  const fire = fireStones.userData.uniforms;
  const fireLight = fireStones.userData.light;
  const GLOW_GOLD = new THREE.Color(0xff6418);
  const GLOW_SULLEN = new THREE.Color(0x7a1004);
  const stonesAt = Array.from({ length: COUNT }, (_, i) => {
    const a = (i / COUNT) * Math.PI * 2;
    const x = C.x + Math.cos(a) * RS;
    const z = C.y + Math.sin(a) * RS;
    const s = glowSprite(0xff6418, 7, 0.4);
    s.position.set(x, ground(x, z) + 1.0, z);
    L.add(s);
    return { x, z, glow: s, drop: ground(x, z) - height(x, z) };
  });
  {
    const geo = fireStones.children.find((o) => o.isMesh).geometry;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = Math.atan2(pos.getZ(i) - C.y, pos.getX(i) - C.x);
      const k = ((Math.round(a / ((Math.PI * 2) / COUNT)) % COUNT) + COUNT) % COUNT;
      pos.setY(i, pos.getY(i) + stonesAt[k].drop);
    }
    pos.needsUpdate = true;
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
  }

  // ---- him
  const cherub = anointedCherub({ detail: phone ? "low" : "high" });
  L.add(cherub.group);
  const wingMat = cherub.group.getObjectByName("wing-up-left").children[0].children[0].material;
  const coverMat = cherub.group.getObjectByName("wing-cover-left").children[0].children[0].material;
  const sardius = cherub.stoneAnchors[0].userData.gem.material; // the first of the nine (Ezekiel 28:13)

  // the halo he stands in, beating with the music; harsh and white in his pride
  const halo = glowSprite(0xffd890, 30, 0);
  halo.material.fog = false;
  L.add(halo);
  const HALO_GOLD = new THREE.Color(0xffd890);
  const HALO_WHITE = new THREE.Color(0xf2f6ff);
  // the light about him churning: glows that wheel about him, unsteady, warm going to ruddy
  const churn = [0xffb060, 0xff7a30, 0xffc890, 0xe05a24, 0xff9a48, 0xc84a1c].map((c, i) => {
    const s = glowSprite(c, 9 + (i % 3) * 3, 0);
    s.material.fog = false;
    L.add(s);
    return { s, a: i * 1.05, r: 4 + (i % 3) * 1.6, h: 3 + ((i * 2.3) % 9), w: 0.5 + 0.17 * i };
  });
  const motePoints = motes(phone ? 220 : 420, 37);
  L.add(motePoints);
  const mu = motePoints.material.uniforms;

  // a soft dark band where the caption sits, so the words read over the gold and the glare
  const veilDir = new THREE.Vector3();
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uAmount: { value: 0 }, uAt: { value: 0.5 }, uWidth: { value: 0.14 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vUv; uniform float uAmount, uAt, uWidth; void main() { float d = (vUv.y - uAt) / uWidth; gl_FragColor = vec4(0.02, 0.012, 0.005, 0.6 * uAmount * exp(-d * d)); }",
      transparent: true, depthTest: false, depthWrite: false, fog: false,
    }),
  );
  veil.renderOrder = 999;
  veil.frustumCulled = false;
  L.add(veil);

  // where he is, and which way he faces, at rel
  const restYaw = Math.atan2(F.x, F.y);
  const where = (rel) => {
    const k = along(rel) * CLIMB;
    const x = P0.x - F.x * k;
    const z = P0.y - F.y * k;
    // he turns from facing out to face the crest, climbs, and on the top turns back to face out again (both
    // turns through the side the view is on, so his face is seen as he turns)
    const yaw = restYaw + Math.PI * (sramp(rel, 10.9, 12.3) - sramp(rel, 20.4, 21.7));
    return { x, z, y: crestAt(x, z), yaw, k };
  };

  const here = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const sunWhite = new THREE.Color(1, 1, 1);
  const sunSullen = new THREE.Color(1, 0.62, 0.42);

  L.onUpdate((state) => {
    const { rel, time, pixelRatio, reducedMotion, camera } = state;
    const level = pipesAt(rel);
    const m = beatLight(time, level, reducedMotion) * (1 - faltered(rel)); // (the dropped beat: no pulse at all)
    const pride = prideAt(rel);
    const d = defiled(rel);
    const sullen = sullenAt(rel);
    const ch = churning(rel);
    const me = where(rel);
    const T = reducedMotion ? rel * 0.6 : time; // the churn's clock

    // ---- the view, keyed about him
    here.set(me.x, me.y, me.z);
    const base = rig.apply(camera, rel, time, reducedMotion ? 0 : 0.6);
    camPos.copy(base.position).add(here);
    camLook.copy(base.target).add(here);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    keepAbove(camera, 1.6);
    if (Math.hypot(camera.position.x - C.x, camera.position.z - C.y) < RC) camera.position.y = Math.max(camera.position.y, crestAt(camera.position.x, camera.position.z) + 1.6);
    const toSun = Math.max(0, camera.getWorldDirection(veilDir).dot(state.atmosphere.sunDir));
    const close = 1 - sramp(rel, 5.0, 7.2);
    garden.update(state, lerp(0.3, 0.15, close) * (1 - 0.5 * toSun));

    // ---- him: the music in him, then pride, then the light of him gone wrong
    cherub.group.position.set(me.x, me.y - 0.05, me.z);
    cherub.group.rotation.y = me.yaw;
    const walk = me.k / STRIDE; // the stride from how far up he is: rel alone
    cherub.set({ show: 1, time, glory: 1 - 0.35 * d, pride, music: 0.8 * m, walk, reducedMotion, pixelRatio });
    // the first sign: the sardius goes dark for a moment
    const dark = sardiusDark(rel);
    sardius.emissiveIntensity *= 1 - 0.94 * dark;
    sardius.color.multiplyScalar(1 - 0.85 * dark);
    // the feathers: lit, not mirrors of the sky, and in pride white-gold, harsh, but not burned out to white
    wingMat.envMapIntensity = lerp(0.55, 0.35, Math.max(pride, toSun));
    wingMat.roughness = Math.max(wingMat.roughness, lerp(0.32, 0.26, pride));
    wingMat.color.multiplyScalar(lerp(0.85, 0.78, pride) * (1 - 0.25 * toSun));
    // his own light: unsteady in the churn, colder and harder in pride, close by held down
    const flick = reducedMotion ? 1 : 1 + ch * 0.35 * Math.sin(time * 7.3) * Math.sin(time * 3.1 + 1.2);
    cherub.light.intensity *= (1 - 0.5 * close) * flick * (1 + 0.6 * pride) * (1 - 0.4 * d);
    cherub.light.color.setRGB(1, lerp(0.75, 0.95, pride), lerp(0.44, 0.92, pride));
    // the sun: whiter and harder as his brightness turns, lower and ruddy when the sanctuaries are defiled
    const sun = state.atmosphere.sun;
    sun.color.lerp(sunWhite, 0.7 * pride * (1 - d)).lerp(sunSullen, 0.5 * d);
    sun.intensity *= lerp(0.8, 0.95, pride) * (1 - 0.5 * toSun) * (1 - 0.35 * d) * (1 - 0.4 * close);
    coverMat.envMapIntensity = lerp(0.4, 0.25, close);
    coverMat.roughness = Math.min(1, coverMat.roughness + 0.12 * close);

    // the halo: warm with the beat, in pride white, tighter, harder
    halo.position.set(me.x, me.y + 8.5, me.z).addScaledVector(new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)), 2.5);
    halo.material.color.copy(HALO_GOLD).lerp(HALO_WHITE, pride);
    halo.material.opacity = ((0.05 + 0.1 * m) * (1 - pride) + 0.11 * pride * (1 - 0.6 * d)) * (1 - 0.7 * close);
    halo.scale.setScalar((30 - 13 * pride) * (1 + (reducedMotion ? 0 : 0.08 * m)));

    // the light about him churns: glows wheel round him, unsteady, ruddy
    churn.forEach((c, i) => {
      const a = c.a + T * c.w * (i % 2 ? 1 : -1) + 0.8 * Math.sin(T * 0.9 + i * 1.7);
      const rr = c.r * (1 + 0.25 * Math.sin(T * 1.3 + i));
      c.s.position.set(me.x + Math.cos(a) * rr, me.y + c.h + 1.5 * Math.sin(T * 0.7 + i * 2.1), me.z + Math.sin(a) * rr);
      const fl = reducedMotion ? 0.8 : 0.65 + 0.35 * Math.sin(T * (2.3 + i * 0.4) + i);
      c.s.material.opacity = ch * 0.42 * fl * (1 - 0.6 * close);
      c.s.visible = c.s.material.opacity > 0.005;
    });
    // the motes drawn in to his midst
    mu.uT.value = reducedMotion ? rel * 0.9 : time;
    mu.uAmount.value = drawn(rel) * (phone ? 1.2 : 1);
    mu.uCenter.value.set(me.x, me.y, me.z);
    mu.uMidst.value = 6.6;
    mu.uPixelRatio.value = pixelRatio;
    mu.uSize.value = phone ? 1.3 : 1.0;
    motePoints.visible = mu.uAmount.value > 0.005;

    // ---- the stones of fire: they beat with the music, dim and redden, and at the last burn sullen
    const heat = lerp(lerp(1.45, 0.42, sramp(rel, 6, 10)), 0.17, defiled(rel));
    fire.uHeat.value = heat * (1 + 0.3 * m);
    fire.uWhite.value = 0.15 * (1 - sullen);
    fire.uTime.value = reducedMotion ? 0 : time;
    fire.uFlare.value.set(me.x, me.z, 7.5, 0.25 * (1 - sullen));
    for (const s of stonesAt) {
      s.glow.material.color.copy(GLOW_GOLD).lerp(GLOW_SULLEN, sullen);
      s.glow.material.opacity = Math.min(1, lerp(0.42, 0.5, sullen) * (1 + 0.5 * m) * (1 + 0.6 * d));
      s.glow.scale.setScalar(7 * (1 + 0.5 * d));
    }
    fireLight.position.set(C.x + F.x * (RS - 1.5), ground(C.x + F.x * (RS - 1.5), C.y + F.y * (RS - 1.5)) + 1.6, C.y + F.y * (RS - 1.5));
    fireLight.color.setRGB(1, lerp(0.6, 0.22, sullen), lerp(0.31, 0.08, sullen));
    fireLight.intensity = lerp(10, 6, sullen) * (1 + 0.6 * m);

    // ---- the words, over a dark band
    veil.position.copy(camera.position).addScaledVector(camera.getWorldDirection(veilDir), 0.3);
    veil.quaternion.copy(camera.quaternion);
    const vh = 2 * 0.3 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    veil.scale.set(vh * Math.max(3, camera.aspect * 1.5), vh * 1.05, 1);
    const on = pulse(rel, 1.1, 1.9, 30.6, 31.4);
    veil.material.uniforms.uAmount.value = on * Math.min(1, 0.5 + 0.3 * close + 0.45 * pride * (1 - d) + 0.2 * ch);
    veil.material.uniforms.uWidth.value = phone ? 0.2 : 0.15;
    veil.visible = veil.material.uniforms.uAmount.value > 0.01;

    // ---- the grade: harsh, cold and bleached in pride, a flash of glare on the crest; sullen at the last
    const sp = spike(rel);
    const harsh = pride * (1 - d);
    return {
      grade: {
        bloom: (lerp(0.12, 0.2, harsh) + 0.05 * m + 0.26 * sp) * (1 - 0.5 * toSun) * (1 - 0.4 * close),
        threshold: lerp(1.25, 1.1, harsh) - 0.1 * sp,
        saturation: lerp(1.06, 0.86, harsh) * (1 - 0.12 * d) + 0.06 * d,
        exposure: (1.0 + 0.04 * m + 0.1 * harsh + 0.1 * sp) * (1 - 0.1 * toSun) * (1 - 0.12 * d),
        tint: [lerp(1, 0.96, harsh) * (1 + 0.04 * d), lerp(1, 0.99, harsh) * (1 - 0.05 * d), lerp(1, 1.06, harsh) * (1 - 0.1 * d)],
      },
    };
  });
  return L;
}
