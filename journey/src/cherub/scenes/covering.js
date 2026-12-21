// The anointed cherub that covereth (Ezekiel 28:12, 28:14-15). The height of his glory, on the summit of the
// holy mountain of God, the highest hill on the rim of the garden, with the sea of mist far below. The music
// is at its height and the light beats with it (seen with the sound off too).
//
//   "perfect in beauty": a slow orbit, rising to his head, its four faces seen at three-quarter.
//   "the anointed cherub that covereth": his two great wings open forward and spread over the view, as the
//     cherubim's wings over the mercy seat (Exodus 25:20); the light comes through them.
//   "the holy mountain of God": the view pulls back and up: the summit above the mist.
//   "walked up and down in the midst of the stones of fire": he walks a full loop within a ring of 24 stones
//     of fire, and each stone flares as he passes. The longest beat.
//   "perfect in thy ways": he stands where he began, and all is still.
//
// All state comes from rel and time: where he is on the loop, his stride and the stones' flare are functions
// of rel, so a deep link into the walk shows what scrolling to it shows.

import * as THREE from "three";

import { music } from "../../audio.js";
import { anointedCherub } from "../../kit/cherub.js";
import { glowSprite, lerp, pulse, sramp } from "../../kit/common.js";
import { createLandscape } from "../../kit/landscape.js";
import { createStonesOfFire, height } from "../../kit/mountain.js";
import { gardenOfGod, keepAbove } from "../garden-of-god.js";

const C = new THREE.Vector2(-152, 60); // the summit, on the western rim of the garden
const F = new THREE.Vector2(0.95, 0.31).normalize(); // he faces the morning sun, as in the garden
const RW = 15; // the loop he walks
const RS = 22; // the ring of the stones of fire
const COUNT = 24;
const A0 = Math.atan2(F.y, F.x); // where he stands on the loop: on the side toward the sun, facing out
const P0 = new THREE.Vector2(C.x + F.x * RW, C.y + F.y * RW);
const turn = (v, a) => new THREE.Vector2(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));

// the walk: from rel W0 to W1, once round, setting out and coming to rest gently
const W0 = 17.6;
const W1 = 25.6;
const STRIDE = 2.6; // ground covered in one stride cycle (world units)
function along(rel) {
  const t = Math.min(1, Math.max(0, (rel - W0) / (W1 - W0)));
  const a = 0.12;
  const v = 1 / (1 - a);
  if (t < a) return (v * t * t) / (2 * a);
  if (t > 1 - a) return 1 - (v * (1 - t) * (1 - t)) / (2 * a);
  return v * (t - a / 2);
}
const angleAt = (rel) => A0 + Math.PI * 2 * along(rel);

// the light of the music: the beat itself; with reduced motion the same beat, softer and on a steady glow
const beatLight = (time, level, reducedMotion) => (reducedMotion ? 0.2 * level + 0.5 * music(time, level) : music(time, level));

// the ground as the terrain mesh draws it (a coarse grid out at the rim, coarser on phones), so his feet stand
// on what is seen: the grid of createTerrain, interpolated between its corners
function meshGround(segments) {
  const HALF = 1100;
  const warp = (g) => HALF * (0.3 * g + 0.7 * g * g * g);
  const unwarp = (w) => {
    let g = w / (HALF * 0.3);
    g = Math.max(-1, Math.min(1, g));
    for (let i = 0; i < 12; i++) g -= (warp(g) - w) / (HALF * (0.3 + 2.1 * g * g));
    return g;
  };
  const cell = (w) => {
    const f = ((unwarp(w) + 1) / 2) * segments;
    const i = Math.max(0, Math.min(segments - 1, Math.floor(f)));
    const g0 = -1 + (2 * i) / segments;
    const g1 = -1 + (2 * (i + 1)) / segments;
    const w0 = warp(g0);
    const w1 = warp(g1);
    return [w0, w1, (w - w0) / (w1 - w0)];
  };
  return (x, z) => {
    const [x0, x1, fx] = cell(x);
    const [z0, z1, fz] = cell(z);
    const a = height(x0, z0) * (1 - fx) + height(x1, z0) * fx;
    const b = height(x0, z1) * (1 - fx) + height(x1, z1) * fx;
    return a * (1 - fz) + b * fz;
  };
}

export function create(ctx) {
  const phone = Boolean(ctx.mobile);
  const low = ctx.quality === "low";
  const ground = meshGround(phone ? 120 : low ? 170 : 280);
  const y0 = ground(P0.x, P0.y);
  const yC = ground(C.x, C.y);
  const far = phone ? 1.3 : 1; // a phone's frame is narrow: the close views stand a little farther off

  // views of him where he stands: a = angle off his front, d = distance, lift = eye height, look = height looked at
  const view = (u, a, d, lift, look, fov) => {
    const dir = turn(F, a);
    return [u, [P0.x + dir.x * d, y0 + lift, P0.y + dir.y * d], [P0.x, y0 + look, P0.y], fov];
  };
  // close views of his head (at 10.7): a little below it, looking lower, so it stands above the words
  const face = (u, a, d, look = 9.1) => view(u, a, d * far, 10.4, look, 34);
  const hill = (u, a, d, lift, look, fov) => {
    const dir = turn(F, a);
    return [u, [C.x + dir.x * d, yC + lift, C.y + dir.y * d], [C.x, yC + look, C.y], fov];
  };
  // the following view in the walk: outside the ring, a little ahead of him, above
  const follower = (a, y, out = new THREE.Vector3()) => {
    const ca = a + 0.4;
    const cx = C.x + Math.cos(ca) * 60;
    const cz = C.y + Math.sin(ca) * 60;
    return out.set(cx, Math.max(ground(cx, cz) + 3, y + 12), cz);
  };
  const end = follower(A0 + Math.PI * 2, y0);
  const below = phone ? -7 : -3.5; // (a phone's caption is taller: he stands higher above it)
  const walkEnd = [W1, [end.x, end.y, end.z], [P0.x, y0 + below, P0.y], 46];
  // his head is at about 10.5 above his feet, the breastplate at 6.6, the up wings reach to 14.7
  const keys = [
    // perfect in beauty: from afar, then once round him close, past all four faces (Ezekiel 1:10), his head
    // in the upper part of the frame and the words below it: the man and the lion on his right, the lion,
    // the eagle behind, the ox on his left, and between the words the man and the ox, close
    view(0, -0.5, 38, 6.5, 5.2, 45),
    face(2.2, 0.75, 10.5),
    face(3.5, 1.57, 10),
    face(4.5, 2.2, 10.5),
    face(5.4, 2.9, 11), // (between the up wings, which hide the head from farther round)
    face(6.3, 3.9, 10.5),
    face(7.2, 4.71, 10),
    face(8.2, 5.53, 9.6, 10.1),
    face(8.9, 5.63, 9.8, 10.1),
    // the anointed cherub that covereth: beneath the wings as they open over the view
    ...(phone
      ? [view(10.6, 0.24, 10.5, 3.6, 11.5, 60), view(12.6, 0.06, 8.6, 2.4, 13.4, 64), view(14.6, -0.02, 8.3, 2.2, 13.6, 64)]
      : [view(10.6, 0.28, 11.5, 4.2, 10, 52), view(12.6, 0.08, 10, 3.2, 11.4, 58), view(14.6, -0.02, 9.6, 3.0, 11.6, 58)]),
    // the holy mountain of God: back and up, the summit above the mist
    hill(17.0, 0.5, 115, 52, -16, 42),
    hill(18.6, 0.56, 118, 54, -16, 42),
    // (the walk: a following view, below, takes over from here; this is where it leaves him)
    walkEnd,
    // perfect in thy ways: where he began, still
    view(27.6, -0.18, 36, 6.2, 2.2, 44),
    view(34, -0.12, 35, 6.2, 2.2, 44),
  ];

  const pipes = 1; // the music at its height
  const L = createLandscape(ctx, {
    terrain: null,
    water: null,
    sky: () => "morning",
    wind: () => 0.35,
    camera: keys,
    grade: () => ({ bloom: 0.2, threshold: 1.15, saturation: 1.06, exposure: 1.0 }),
    audio: (rel) => ({
      drone: 0.1,
      shimmer: 0.35 + 0.15 * pulse(rel, 9, 11, 14, 16),
      wind: 0.18 + 0.12 * pulse(rel, 15, 17, 19, 21),
      water: 0,
      birds: 0.08,
      pipes,
    }),
  });

  // the garden, with the summit kept clear of trees, and the views to it open
  const sight = [
    [[P0.x, P0.y], keys[0][1], 12],
    [[P0.x, P0.y], keys[1][1], 12],
    [[C.x, C.y], keys.find((k) => k[0] === 17)[1], 20],
    [[P0.x, P0.y], keys[keys.length - 1][1], 12],
  ].map(([a, p, r]) => [a, [p[0], p[2]], r]);
  const garden = gardenOfGod(L, ctx, { clear: [[C.x, C.y, 64]], sight }); // (the walk's view goes round at 60)

  // the stones of fire, a full ring on the summit (Ezekiel 28:14), burning from within
  const fireStones = createStonesOfFire({ center: C, radius: RS, count: COUNT, inner: true });
  L.add(fireStones);
  const fire = fireStones.userData.uniforms;
  const fireLight = fireStones.userData.light; // it goes with him, among the stones nearest him
  const stonesAt = Array.from({ length: COUNT }, (_, i) => {
    const a = (i / COUNT) * Math.PI * 2;
    const x = C.x + Math.cos(a) * RS;
    const z = C.y + Math.sin(a) * RS;
    const s = glowSprite(0xff6418, 7, 0.4);
    s.position.set(x, ground(x, z) + 1.0, z);
    L.add(s);
    return { x, z, glow: s, drop: ground(x, z) - height(x, z) };
  });
  // the kit sets each stone on height(); here each sits on the ground as the coarse mesh draws it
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

  // the anointed cherub
  const cherub = anointedCherub({ detail: phone ? "low" : "high" });
  L.add(cherub.group);
  const upWings = ["wing-up-left", "wing-up-right"].map((name) => cherub.group.getObjectByName(name));
  const wingMat = upWings[0].children[0].children[0].material;
  // his two great wings opened forward and on high, over the view (Exodus 25:20): from up-and-out, swung
  // forward about the shoulder, so their undersides are toward the view and the sun is on their backs
  const dUp = new THREE.Vector3(0.62, 0.78, -0.12).normalize();
  // (a phone's tall frame: they open less wide and more forward, so they spread over the top of it)
  const dOpen = phone ? new THREE.Vector3(0.36, 0.5, 0.79).normalize() : new THREE.Vector3(0.5, 0.42, 0.76).normalize();
  const qOpen = new THREE.Quaternion().setFromUnitVectors(dUp, dOpen); // his left (+x); the right is mirrored
  const qOpenMirror = new THREE.Quaternion(qOpen.x, -qOpen.y, -qOpen.z, qOpen.w);
  const qIdentity = new THREE.Quaternion();
  const qWing = new THREE.Quaternion();
  const opening = (rel) => pulse(rel, 9.4, 12.2, 15.0, 16.8);

  // the light that comes through the wings: a glow high behind them, seen at their edges and between feathers
  const through = glowSprite(0xffe4b0, 26, 0);
  through.material.fog = false;
  L.add(through);
  // the halo he stands in, beating with the music
  const halo = glowSprite(0xffd890, 30, 0);
  halo.material.fog = false;
  L.add(halo);

  // a soft dark band where the caption sits, so the words read over the gold
  const veilDir = new THREE.Vector3();
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uAmount: { value: 0 }, uAt: { value: 0.5 }, uWidth: { value: 0.14 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vUv; uniform float uAmount, uAt, uWidth; void main() { float d = (vUv.y - uAt) / uWidth; gl_FragColor = vec4(0.02, 0.012, 0.005, 0.55 * uAmount * exp(-d * d)); }",
      transparent: true, depthTest: false, depthWrite: false, fog: false,
    }),
  );
  veil.renderOrder = 999;
  veil.frustumCulled = false;
  L.add(veil);
  const captionOn = (rel) => pulse(rel, 2.2, 3, 7.6, 8.4) + pulse(rel, 8.8, 9.6, 14.6, 15.4) + pulse(rel, 15.8, 16.6, 24.6, 25.4) + pulse(rel, 25.8, 26.6, 32, 33);

  // where he is, and which way he faces, at rel
  const at = new THREE.Vector2();
  const where = (rel) => {
    const a = angleAt(rel);
    at.set(C.x + Math.cos(a) * RW, C.y + Math.sin(a) * RW);
    // he turns from facing out to the way he goes, and at the end back again
    const goYaw = Math.atan2(-Math.sin(a), Math.cos(a)); // the tangent (-sin a, cos a), as atan2(x, z)
    const restYaw = Math.atan2(F.x, F.y);
    let d = goYaw - restYaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const k = sramp(rel, W0 - 0.9, W0 + 0.2) * (1 - sramp(rel, W1 - 0.2, W1 + 0.9));
    return { x: at.x, z: at.y, y: ground(at.x, at.y), yaw: restYaw + d * k, a };
  };

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const walkPos = new THREE.Vector3();
  const walkLook = new THREE.Vector3();

  L.onUpdate((state) => {
    const { rel, time, pixelRatio, reducedMotion, camera } = state;
    const m = beatLight(time, pipes, reducedMotion);
    const still = sramp(rel, 26.5, 29); // perfect in thy ways: all comes to rest
    const open = opening(rel);
    const me = where(rel);

    // ---- the view: the keyed views, and during the walk a view that goes with him, a little ahead
    const drift = reducedMotion ? 0 : 0.6 * (1 - still);
    const base = L.rig.apply(camera, rel, time, drift);
    camPos.copy(base.position);
    camLook.copy(base.target);
    const follow = sramp(rel, 18.4, 20.4) * (1 - sramp(rel, 25.0, 27.4));
    if (follow > 0) {
      follower(me.a, me.y, walkPos);
      walkLook.set(me.x, me.y + below, me.z); // (below his feet: he stands above the words)
      camPos.lerp(walkPos, follow);
      camLook.lerp(walkLook, follow);
      camera.position.copy(camPos);
      camera.lookAt(camLook);
    }
    keepAbove(camera, 1.6);
    // looking toward the sun (in the walk, on the far side of the loop), the haze and the sun on the gold
    // are held down, so he is seen against the light and not lost in its glare
    const toSun = Math.max(0, camera.getWorldDirection(veilDir).dot(state.atmosphere.sunDir));
    const close = pulse(rel, 6, 7.8, 9.2, 10.2) + pulse(rel, 10.2, 11.5, 14.6, 16);
    garden.update(state, lerp(0.3, 0.12, close) * (1 - 0.5 * toSun));

    // ---- him: in full glory, the music in him
    cherub.group.position.set(me.x, me.y - 0.05, me.z);
    cherub.group.rotation.y = me.yaw;
    const walk = (along(rel) * Math.PI * 2 * RW) / STRIDE; // the stride from where he is on the loop: rel alone
    for (const w of upWings) w.rotation.set(0, 0, 0); // (set() turns them about z only; the opening is ours)
    cherub.set({ show: 1, time, glory: 1, music: 0.8 * m, walk, reducedMotion, pixelRatio });
    upWings.forEach((w, i) => {
      w.rotation.z *= 1 - still; // the wingbeat stills
      qWing.copy(qIdentity).slerp(i === 0 ? qOpen : qOpenMirror, open);
      w.quaternion.premultiply(qWing);
    });
    // opened over the view, the feathers are lit from within and from behind, not mirrors of the sky
    wingMat.emissiveIntensity += 0.22 * open * (1 + 0.6 * m);
    // (and close by, or seen against the sun, the sun does not glint white on them)
    const soft = Math.max(open, close);
    wingMat.envMapIntensity = lerp(0.55, 0.3, Math.max(soft, toSun));
    wingMat.roughness = Math.min(1, wingMat.roughness + 0.08 + 0.14 * open);
    wingMat.emissiveIntensity *= 1 - 0.5 * close;
    // and the sun on the gold is held down a little, so it reads as gold, not white
    wingMat.color.multiplyScalar(0.85 * (1 - 0.25 * toSun));
    state.atmosphere.sun.intensity *= lerp(0.8, 0.5, soft) * (1 - 0.5 * toSun);
    cherub.light.intensity *= 1 - 0.55 * close;

    // the light behind the open wings, high over him and beyond them from the view
    through.position.set(me.x - F.x * 4, me.y + 15, me.z - F.y * 4);
    through.material.opacity = open * (0.42 + 0.18 * m);
    through.visible = open > 0.01;
    halo.position.set(me.x, me.y + 8.5, me.z).addScaledVector(new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)), 2.5);
    halo.material.opacity = (0.05 + 0.1 * m) * (1 - 0.7 * open) * (1 - 0.6 * close);
    halo.scale.setScalar(30 * (1 + (reducedMotion ? 0 : 0.08 * m)));

    // ---- the stones of fire beat with the music, and flare as he passes
    const aloft = pulse(rel, 15.5, 17, 18.6, 20.2); // seen from far off, the ring shows by its glow
    const walking = sramp(rel, W0 - 0.5, W0 + 0.5) * (1 - sramp(rel, W1, W1 + 1.5));
    // in the full day the stones burn hotter than in the garden's morning, ember-orange to gold, never white
    fire.uHeat.value = 1.45 * (1 + 0.3 * m);
    fire.uWhite.value = 0.15;
    fire.uTime.value = reducedMotion ? 0 : time;
    fire.uFlare.value.set(me.x, me.z, 7.5, 0.4 + 1.0 * walking);
    for (const s of stonesAt) {
      const d = Math.hypot(s.x - me.x, s.z - me.z);
      const near = Math.exp(-((d / 7.5) ** 2));
      s.glow.material.opacity = Math.min(1, (0.42 + 0.35 * aloft) * (1 + 0.5 * m) + near * (0.25 + 0.5 * walking));
      s.glow.scale.setScalar(7 * (1 + 1.0 * aloft) * (1 + 0.45 * near * walking));
    }
    // the stones' light goes with him, among the stones nearest him, low
    const ox = C.x + Math.cos(me.a) * (RS - 1.5);
    const oz = C.y + Math.sin(me.a) * (RS - 1.5);
    fireLight.position.set(ox, ground(ox, oz) + 1.6, oz);
    fireLight.intensity = 10 * (1 + 0.6 * m) + 30 * walking;

    // ---- the words over the gold
    veil.position.copy(camera.position).addScaledVector(camera.getWorldDirection(veilDir), 0.3);
    veil.quaternion.copy(camera.quaternion);
    const vh = 2 * 0.3 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    veil.scale.set(vh * Math.max(3, camera.aspect * 1.5), vh * 1.05, 1); // (wider than any frame)
    // (the title is tall, its reference far below the middle: a deeper, wider band under it)
    const titled = pulse(rel, 8.8, 9.6, 14.6, 15.4);
    veil.material.uniforms.uAmount.value = Math.min(1, captionOn(rel)) * Math.min(1, 0.45 + 0.4 * close + 0.3 * titled);
    veil.material.uniforms.uWidth.value = 0.14 + 0.12 * titled;
    veil.visible = veil.material.uniforms.uAmount.value > 0.01;

    return {
      grade: {
        bloom: (lerp(0.16, 0.08, Math.max(close, open)) + 0.05 * m * (1 - still)) * (1 - 0.5 * toSun),
        threshold: lerp(1.2, 1.35, Math.max(close, open)),
        exposure: (1.0 + 0.05 * m) * (1 - 0.1 * toSun),
      },
    };
  });
  return L;
}
