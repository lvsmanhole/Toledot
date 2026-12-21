// Created (Ezekiel 28:13, 28:15). First light on the mountain of God, above the sea of mist, in the garden
// the Journey shows as Eden. Light gathers above the stones of fire and comes down; motes of it are drawn
// together onto a form, and he is made out of it: "in the day that thou wast created." He is seen whole, in
// full light and from a distance, and the view holds. At "the workmanship of thy tabrets and of thy pipes"
// the music begins, and the light beats with it (seen with the sound off too): his metal and stones, the
// halo behind him, the stones of fire, and a ring of light going out over the ground on each stroke. Only
// then does the view come nearer. God is never given a form: the making is only light.
//
// He stands at F, beside the river, facing the morning sun; the view comes from that side. All state comes
// from rel and time.

import * as THREE from "three";

import { BEAT, music } from "../../audio.js";
import { anointedCherub } from "../../kit/cherub.js";
import { glowSprite, glowTexture, lerp, pulse, sramp } from "../../kit/common.js";
import { pillar } from "../../kit/effects.js";
import { createLandscape } from "../../kit/landscape.js";
import { createStonesOfFire, height } from "../../kit/mountain.js";
import { rng } from "../../engine/noise.js";
import { gardenOfGod, keepAbove } from "../garden-of-god.js";

const F = new THREE.Vector2(16, -8); // where he is made, in the midst of the stones of fire
const D = new THREE.Vector2(0.9, 0.44).normalize(); // from him toward the view (and the morning sun)
const turn = (v, a) => new THREE.Vector2(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));
const from = (dir, d, y) => [F.x + dir.x * d, y, F.y + dir.y * d];

// the light of the music: the beat itself; with reduced motion the same beat, softer and on a steady glow
const beatLight = (time, level, reducedMotion) => (reducedMotion ? 0.2 * level + 0.5 * music(time, level) : music(time, level));

export function create(ctx) {
  const low = ctx.quality === "low";
  const y0 = height(F.x, F.y);
  const ground = (dir, d, lift) => from(dir, d, height(F.x + dir.x * d, F.y + dir.y * d) + lift);
  // while a caption shows, he stands in the upper half of the frame, the caption below him
  const keys = [
    // first light: from far off, the top of the mountain above the sea of mist
    [0, from(D, 340, 130), [F.x, y0 - 12, F.y], 50],
    [2.6, from(D, 190, 52), [F.x, y0 - 13, F.y], 50],
    // he is formed: seen whole, from a distance, and the view holds
    [4.6, ground(D, 72, 2.6), [F.x, y0 - 10, F.y], 50],
    [10.5, ground(turn(D, 0.03), 68, 2.6), [F.x, y0 - 9, F.y], 50],
    // after the music begins, nearer
    [16, ground(turn(D, 0.14), 52, 2.4), [F.x, y0 - 5, F.y], 51],
    [22, ground(turn(D, 0.26), 41, 2.2), [F.x, y0 - 3.5, F.y], 52],
  ];
  const pipesAt = (rel) => sramp(rel, 10.2, 11.6);
  const formed = (rel) => sramp(rel, 5, 9);
  const gather = (rel) => pulse(rel, 1.6, 4.6, 7, 9.6);
  const afar = (rel) => 1 - sramp(rel, 1.5, 4.5);

  const L = createLandscape(ctx, {
    terrain: null,
    water: null,
    sky: (rel) => {
      const k = sramp(rel, 1, 12);
      return [[1 - k, "dawn"], [0.75 * k, "morning"], [0.25 * k, "golden"]];
    },
    wind: () => 0.18,
    camera: keys,
    grade: () => ({ threshold: 1.0, saturation: 1.12 }),
    audio: (rel) => ({
      drone: 0.22 - 0.1 * pipesAt(rel),
      shimmer: 0.2 + 0.35 * gather(rel) + 0.15 * formed(rel),
      wind: 0.08,
      water: 0.12,
      birds: 0.15 * sramp(rel, 12, 18),
      pipes: pipesAt(rel),
    }),
  });

  // the garden, kept open between the view and him
  const sight = keys.slice(2).map(([, p]) => [[F.x, F.y], [p[0], p[2]], 15]);
  const garden = gardenOfGod(L, ctx, { clear: [[F.x, F.y, 17]], sight, grass: [F.x + D.x * 34, F.y + D.y * 34, 40] });

  // the stones of fire about the place where he is made (Ezekiel 28:14)
  // dark stone burning from within, ember-orange to white-hot in its cracks
  const fireStones = createStonesOfFire({ center: F, radius: 8.5, count: 12, inner: true });
  L.add(fireStones);
  const fireFire = fireStones.userData.uniforms;
  const fireLight = fireStones.userData.light;
  // (the kit puts its light at the middle of the ring, at breast height: here he stands there, and it lit
  // his covering wings from a hand's breadth as a white-hot column; it sits low among the stones behind
  // him instead, so it warms the stones and his back, not his front)
  fireLight.position.set(F.x - D.x * 8.5, height(F.x - D.x * 8.5, F.y - D.y * 8.5) + 1.2, F.y - D.y * 8.5);
  // each stone of fire in its own warm glow
  const embers = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const x = F.x + Math.cos(a) * 8.5;
    const z = F.y + Math.sin(a) * 8.5;
    const s = glowSprite(0xff7a28, 4.2, 0.5);
    s.position.set(x, height(x, z) + 0.9, z);
    L.add(s);
    return s;
  });

  // the anointed cherub, facing the view
  const cherub = anointedCherub({ detail: ctx.mobile ? "low" : "high" });
  cherub.group.position.set(F.x, y0 - 0.05, F.y);
  cherub.group.rotation.y = Math.atan2(D.x, D.y);
  L.add(cherub.group);
  cherub.set({ show: 1, time: 0, glory: 1 });
  cherub.group.updateMatrixWorld(true);

  // ---------------------------------------------------------------- the light that gathers
  const above = new THREE.Vector3(F.x, y0 + 9, F.y);
  const shaft = pillar({ radius: 4.5, height: 260, color: [1, 0.88, 0.66], gain: 0.55, soft: 0.35 });
  shaft.position.set(F.x, y0, F.y);
  L.add(shaft);
  const core = glowSprite(0xfff3dc, 10, 0);
  core.position.copy(above);
  core.material.fog = false;
  L.add(core);
  const bloomGlow = glowSprite(0xffe2a8, 30, 0);
  bloomGlow.position.copy(above);
  bloomGlow.material.fog = false;
  L.add(bloomGlow);
  // the halo he stands in once he is made, beating with the music
  const halo = glowSprite(0xffd890, 34, 0);
  halo.position.set(F.x, y0 + 8.5, F.y).addScaledVector(new THREE.Vector3(-D.x, 0, -D.y), 2);
  halo.material.fog = false;
  L.add(halo);
  // the light he is made in, from the side the view is on, far enough off to light him evenly
  const formLight = new THREE.PointLight(0xffe6b8, 0, 90, 1.2);
  formLight.position.set(F.x + D.x * 22, y0 + 16, F.y + D.y * 22);
  L.add(formLight);

  // motes of light drawn together onto his form: each one ends on a point of him
  const N = low || ctx.mobile ? 900 : 2200;
  const surface = [];
  const v = new THREE.Vector3();
  cherub.group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.visible || o.material.isShaderMaterial) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) surface.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
  });
  const r = rng(61);
  const start = new Float32Array(N * 3);
  const target = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const s = surface[Math.floor(r() * surface.length)];
    target.set([s.x, s.y, s.z], i * 3);
    const a = r() * Math.PI * 2;
    const el = Math.acos(1 - r() * 1.3);
    const rad = 12 + r() * 30;
    start.set([above.x + Math.sin(el) * Math.cos(a) * rad, above.y + 6 + Math.cos(el) * rad * 0.8, above.z + Math.sin(el) * Math.sin(a) * rad], i * 3);
    seed[i] = r();
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(target, 3));
  moteGeo.setAttribute("start", new THREE.BufferAttribute(start, 3));
  moteGeo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const moteMat = new THREE.ShaderMaterial({
    uniforms: { uGather: { value: 0 }, uOpacity: { value: 0 }, uTime: { value: 0 }, uPixelRatio: { value: 1 }, uAxis: { value: new THREE.Vector2(F.x, F.y) }, uMap: { value: glowTexture() } },
    vertexShader: /* glsl */ `
      attribute vec3 start;
      attribute float seed;
      uniform float uGather, uTime, uPixelRatio;
      uniform vec2 uAxis;
      varying float vA;
      void main() {
        // each mote sets out a little after the last and arrives on its point of him
        float e = clamp((uGather - seed * 0.35) / 0.65, 0.0, 1.0);
        e = e * e * (3.0 - 2.0 * e);
        vec3 p = mix(start, position, e);
        // drawn in on a slow spiral round him
        float a = (1.0 - e) * (2.4 + seed * 1.5) + uTime * 0.15 * (1.0 - e);
        vec2 q = p.xz - uAxis;
        p.xz = uAxis + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
        vA = 0.35 + 0.65 * e;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPixelRatio * (40.0 + 50.0 * seed) * (1.0 - 0.55 * e) / -mv.z;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uOpacity;
      varying float vA;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.7) * t.rgb * 1.4, t.a * vA * uOpacity);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  L.add(motes);

  // a ring of light going out over the ground from him on each stroke of the tabret
  const ringMat = new THREE.ShaderMaterial({
    uniforms: { uPhase: { value: 0 }, uAmp: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uPhase, uAmp;
      varying vec2 vP;
      void main() {
        float d = length(vP);
        float r = 3.0 + uPhase * 34.0;
        float band = exp(-pow((d - r) / (0.8 + uPhase * 1.6), 2.0));
        float a = band * pow(1.0 - uPhase, 1.6) * uAmp * smoothstep(40.0, 24.0, d);
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.5) * a, a);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(84, 84), ringMat); // drawn in its own xy, laid flat
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(F.x, y0 + 0.25, F.y);
  ring.renderOrder = 2;
  L.add(ring);

  L.onUpdate((state) => {
    const { rel, time, pixelRatio, reducedMotion, camera } = state;
    keepAbove(camera, 1.6);
    garden.update(state, lerp(0.6, 0.3, afar(rel)));

    const g = gather(rel);
    const show = formed(rel);
    const glory = lerp(0.3, 1, sramp(rel, 5, 10.5));
    const pipes = pipesAt(rel);
    const m = beatLight(time, pipes, reducedMotion);

    // the light comes down and gathers above the stones of fire, then is drawn into him
    shaft.material.uniforms.uAmount.value = 0.85 * pulse(rel, 0.4, 3, 6, 9.5);
    shaft.material.uniforms.uTime.value = reducedMotion ? 0 : time;
    shaft.visible = rel < 9.6;
    const into = sramp(rel, 5.5, 8.5);
    core.material.opacity = g;
    core.scale.setScalar(lerp(4, 14, sramp(rel, 0.8, 4.5)) * (1 - 0.6 * into));
    bloomGlow.material.opacity = 0.55 * g;
    bloomGlow.scale.setScalar(lerp(16, 46, sramp(rel, 0.8, 5)) * (1 - 0.5 * into));
    moteMat.uniforms.uGather.value = sramp(rel, 1.6, 8.2);
    moteMat.uniforms.uOpacity.value = sramp(rel, 1.2, 2.6) * (1 - sramp(rel, 7.6, 9.6));
    moteMat.uniforms.uTime.value = reducedMotion ? 0 : time;
    moteMat.uniforms.uPixelRatio.value = pixelRatio;
    motes.visible = rel > 1 && rel < 9.8;

    // he is made, his glory rising; then the music in him
    cherub.set({ show, time, glory, music: m, reducedMotion, pixelRatio });
    halo.material.opacity = show * (0.05 + 0.03 * glory + 0.12 * m);
    halo.scale.setScalar(30 * (1 + (reducedMotion ? 0 : 0.1 * m)));
    formLight.intensity = 60 * g + show * (8 + 30 * m); // once he is made, his gold is lit by the day

    // the stones of fire answer the beat
    fireFire.uHeat.value = 0.75 * (1 + 0.35 * m) + 0.15 * g;
    fireFire.uTime.value = reducedMotion ? 0 : time; // the flicker holds still with reduced motion
    fireLight.intensity = 14 * (1 + 0.6 * m);
    for (const e of embers) e.material.opacity = 0.3 * (1 + 0.6 * m);

    // the ring on each stroke (none with reduced motion: the light alone carries the beat)
    const phase = ((time / BEAT) % 1 + 1) % 1;
    ringMat.uniforms.uPhase.value = phase;
    ringMat.uniforms.uAmp.value = reducedMotion ? 0 : 0.55 * pipes * show;
    ring.visible = !reducedMotion && pipes > 0.01;

    return { grade: { exposure: 1.0 + 0.05 * sramp(rel, 2, 7) + 0.06 * m, bloom: 0.24 + 0.14 * g + 0.1 * m, threshold: lerp(1.0, 1.25, show) } };
  });
  return L;
}
