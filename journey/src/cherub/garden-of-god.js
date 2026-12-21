// The garden of God on the holy mountain (Ezekiel 28:13-14), as the Journey's Eden shows it: the same heights,
// river, precious stones on its banks, the groves and the sea of mist below the mountain (Genesis 2:6). The
// cherub page's scenes build it into their landscape and add their own set pieces.

import * as THREE from "three";

import { music } from "../audio.js";
import { glowSprite } from "../kit/common.js";
import { DROP, RIM, height, riverX, createJewels, createStonesOfFire, createTerrain, createWater } from "../kit/mountain.js";
import { createBlades, createTrees, scatterPlants } from "../kit/vegetation.js";
import { NOISE, fbm2, rng } from "../engine/noise.js";

// the mist below the mountain, as in the Journey's Eden
function mistSea() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0.88, 0.86, 0.8) }, uOpacity: { value: 0.85 } },
    vertexShader: /* glsl */ `varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      uniform vec3 uColor;
      varying vec3 vWorld;
      ${NOISE}
      void main() {
        vec2 p = vWorld.xz * 0.0024;
        float n = fbm(vec3(p + vec2(uTime * 0.004, uTime * 0.002), uTime * 0.01)) * 0.5 + 0.5;
        float m = fbm(vec3(p * 3.1 - uTime * 0.006, 4.0)) * 0.5 + 0.5;
        float a = smoothstep(0.32, 0.7, n * 0.75 + m * 0.35);
        a *= smoothstep(260.0, 520.0, length(vWorld.xz));
        gl_FragColor = vec4(uColor * (0.85 + 0.25 * m), a * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(3200, 64).rotateX(-Math.PI / 2), material);
  mesh.position.y = -DROP + 120;
  mesh.renderOrder = 1;
  return mesh;
}

const segDist = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax;
  const dz = bz - az;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (ax + dx * k), z - (az + dz * k));
};

/**
 * Builds the garden into landscape L. clear: [[x, z, r]] kept free of trees and plants; sight: [[a, b, r]]
 * corridors (a, b as [x, z]) kept free of trees, so the view to the cherub is open; grass: [x, z, r], where
 * the grass grows thick (the view works there). returns { update(state, fogScale) }, to be called from the
 * scene's onUpdate; fogScale thins the haze for a view from far off.
 */
/** the terrain grid for a quality: the one count that createTerrain, meshGround and createCrest all share */
export function terrainSegments(ctx) {
  return ctx.mobile ? 120 : ctx.quality === "low" ? 170 : 280;
}

export function gardenOfGod(L, ctx, { clear = [], sight = [], grass: lawn = null } = {}) {
  const low = ctx.quality === "low";
  const phone = Boolean(ctx.mobile);
  const terrain = createTerrain(terrainSegments(ctx), ctx.quality);
  const water = createWater();
  const mist = mistSea();
  const jewels = createJewels(low || phone, rng(55));
  L.add(terrain);
  L.add(water);
  L.add(mist);
  L.add(jewels);

  const open = (x, z) => !clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r) && !sight.some(([a, b, r]) => segDist(x, z, a, b) < r);
  const onMountain = (x, z) => {
    const h0 = height(x, z);
    return h0 > 0.8 && h0 < 40 && Math.hypot(x, z) < RIM - 8 && Math.abs(x - riverX(z)) > 9 && open(x, z);
  };
  const place = (r) => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (RIM - 8);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    return onMountain(x, z) ? [x, z] : null;
  };
  // "every tree that is pleasant to the sight" (Genesis 2:9): the Journey's groves, in its kinds and tints
  const groves = [
    createTrees({ count: phone ? 12 : low ? 30 : 60, place, height, kind: "broadleaf", random: rng(101), size: [5, 9] }),
    createTrees({ count: phone ? 10 : low ? 25 : 50, place, height, kind: "olive", random: rng(202), size: [4, 7] }),
    createTrees({ count: phone ? 8 : low ? 20 : 45, place, height, kind: "broadleaf", random: rng(203), size: [7, 12], tint: [0.85, 1.05, 0.75] }),
  ];
  for (const g of groves) L.add(g.group);
  const near = (r) => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 90;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    return height(x, z) > 0.8 && Math.abs(x - riverX(z)) > 6 && !clear.some(([cx, cz, rr]) => Math.hypot(x - cx, z - cz) < rr) ? [x, z] : null;
  };
  L.add(scatterPlants({ count: low ? 70 : 180, place: near, height, random: rng(29) }));
  // the grass of the garden, thick where the view works, as in the Journey's Eden
  const grass = lawn
    ? createBlades({
      count: phone ? 24000 : low ? 50000 : 110000,
      place: (r) => {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * lawn[2];
        const x = lawn[0] + Math.cos(a) * d;
        const z = lawn[1] + Math.sin(a) * d;
        return Math.abs(x - riverX(z)) > 5.5 ? [x, z] : null;
      },
      height, kind: "grass", random: rng(31), minH: 0.6,
    })
    : null;
  if (grass) L.add(grass.mesh);

  const sky = new THREE.Color();
  return {
    terrain, water, mist, jewels,
    update({ time, wind, atmosphere, reducedMotion }, fogScale = 1) {
      atmosphere.fog.density *= fogScale;
      // with reduced motion the trees and grass hold still
      for (const g of groves) g.update({ time: reducedMotion ? 0 : time, wind: reducedMotion ? 0 : wind });
      if (grass) grass.update({ time: reducedMotion ? 0 : time, wind: reducedMotion ? 0 : wind, fog: atmosphere.fog });
      const t = reducedMotion ? 0 : time;
      mist.material.uniforms.uTime.value = t;
      mist.material.uniforms.uColor.value.copy(atmosphere.fog.color).lerp(new THREE.Color(1, 0.98, 0.92), 0.55);
      const wm = water.material.uniforms;
      wm.uTime.value = t;
      wm.fogDensity.value = atmosphere.fog.density;
      wm.uSun.value.copy(atmosphere.sunDir);
      wm.uSky.value.copy(sky.copy(atmosphere.fog.color).lerp(new THREE.Color(0.62, 0.72, 0.8), 0.6));
    },
  };
}

/** Keeps the camera above the mountain's ground. */
export function keepAbove(camera, margin = 1.4) {
  const g = height(camera.position.x, camera.position.z) + margin;
  if (camera.position.y < g) camera.position.y = g;
}

// ---- the drawn ground, shared by the summit scenes

// the grid of createTerrain (a coarse grid out at the rim, coarser on phones): returns (x, z, f), f at the
// corners of the triangle of the grid holding (x, z), interpolated across it as the GPU draws it; f gives a
// number or an array of numbers. (PlaneGeometry splits each cell from its (x0, z1) corner to its (x1, z0).)
function meshLerp(segments) {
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
  // p + (q - p)·u + (r - p)·v
  const tri = (p, q, r, u, v) => (typeof p === "number" ? p + (q - p) * u + (r - p) * v : p.map((w, k) => w + (q[k] - w) * u + (r[k] - w) * v));
  return (x, z, f) => {
    const [x0, x1, fx] = cell(x);
    const [z0, z1, fz] = cell(z);
    return fx + fz <= 1 ? tri(f(x0, z0), f(x1, z0), f(x0, z1), fx, fz) : tri(f(x1, z1), f(x0, z1), f(x1, z0), 1 - fx, 1 - fz);
  };
}

// the ground as the terrain mesh draws it, so his feet stand on what is seen
export function meshGround(segments) {
  const at = meshLerp(segments);
  return (x, z) => at(x, z, height);
}

// the terrain's own cover at a point (grass, dry grass, wet, rock), as createTerrain paints its vertices
function groundSplat(x, z) {
  const h = height(x, z);
  const e = 0.6;
  const slope = Math.hypot(height(x + e, z) - h, height(x, z + e) - h) / e;
  const dry = Math.min(1, Math.max(0, (h - 18) / 30 + fbm2(x * 0.02, z * 0.02, 3, 41) * 0.3));
  const rock = Math.min(1, Math.max(0, (slope - 0.35) * 2.2 + fbm2(x * 0.05, z * 0.05, 3, 23) * 0.6)) + Math.min(1, Math.max(0, (h - 150) / 40));
  const wet = Math.min(1, Math.max(0, (0.6 - h) / 1.6));
  const rest = Math.max(0, 1 - rock - wet);
  return [rest * (1 - dry), rest * dry, wet, rock];
}

// ---- the summit of the holy mountain (Ezekiel 28:14), shared by the covering and iniquity scenes

export const C = new THREE.Vector2(-152, 60); // the summit, on the western rim of the garden
export const F = new THREE.Vector2(0.95, 0.31).normalize(); // he faces the morning sun, as in the garden
export const RW = 15; // the loop he walks
export const RS = 22; // the ring of the stones of fire
export const COUNT = 24;
export const P0 = new THREE.Vector2(C.x + F.x * RW, C.y + F.y * RW); // where he stands
export const turn = (v, a) => new THREE.Vector2(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));

/** The light of the music: the beat itself; with reduced motion the same beat, softer and on a steady glow. */
export const beatLight = (time, level, reducedMotion) => (reducedMotion ? 0.2 * level + 0.5 * music(time, level) : music(time, level));

// the crest of the summit: a tor of the mountain's own rock within the ring, its top at the ring's centre, the
// highest ground of the holy mountain; its foot is inside the loop he walks (RC < RW)
export const CREST = { RC: 13.5, TOP: 2.4, H: 5.6 };
const crestRise = (r) => {
  const s = Math.min(1, Math.max(0, (CREST.RC - r) / (CREST.RC - CREST.TOP)));
  return s * s * (3 - 2 * s);
};

/** The ground as drawn with the crest on it (segments: the terrain's grid), where his feet stand. */
export function crestGround(segments) {
  const ground = meshGround(segments);
  return (x, z) => ground(x, z) + CREST.H * crestRise(Math.hypot(x - C.x, z - C.y));
}

/**
 * The crest, in the terrain's own material, on the ground as drawn (segments: the terrain's grid). Its flanks
 * are rock; toward its foot its cover becomes the ground's own, and it lies just under the drawn ground, so it
 * rises out of the mountain without an edge. returns { mesh, at(x, z) } (at: the height of the ground, crest
 * included, where his feet stand).
 */
export function createCrest(segments, material, { phone = false } = {}) {
  const ground = meshGround(segments);
  const grid = meshLerp(segments);
  const { RC, H } = CREST;
  const at = crestGround(segments);
  const NR = phone ? 22 : 34;
  const NS = phone ? 44 : 80;
  const R = RC + 0.8;
  const positions = [];
  const sinks = [];
  const blend = [];
  const splats = [];
  // the terrain's own shading normal (its vertex normals average the faces round each corner of its grid)
  const E = 3;
  const groundNormal = (x, z) => {
    const v = new THREE.Vector3(height(x - E, z) - height(x + E, z), 2 * E, height(x, z - E) - height(x, z + E));
    return v.normalize().toArray();
  };
  const lump = (x, z) => Math.sin(x * 0.83 + z * 0.37) * Math.sin(z * 0.71 - x * 0.29) + 0.5 * Math.sin(x * 1.9 - z * 1.3) * Math.sin(z * 2.2 + x * 0.6);
  const smooth01 = (a, b, t) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  for (let i = 0; i <= NR; i++) {
    const r = R * (i / NR);
    for (let j = 0; j < NS; j++) {
      const a = (j / NS) * Math.PI * 2;
      const x = C.x + Math.cos(a) * r;
      const z = C.y + Math.sin(a) * r;
      const s = crestRise(r);
      // rough between the foot and the flat top (where he stands it is level)
      const rough = 4 * s * (1 - s);
      let y = ground(x, z) + H * s + 0.55 * rough * lump(x, z) + 0.25 * rough * Math.sin(H * s * 2.6);
      positions.push(x, y, z);
      // at the foot it lies a little under the drawn ground, and past the foot it sinks away, so it rises out of
      // the ground with no edge or sliver showing (the sinking is applied after the shading normals are found,
      // and at the foot those become the ground's own, so no dark rim of shading shows where it meets the ground)
      sinks.push(0.3 * (1 - s) ** 3 + (r > RC ? 0.6 * ((r - RC) / (R - RC)) : 0));
      blend.push(smooth01(0.04, 0.4, s), ...grid(x, z, groundNormal));
      // its cover: the ground's own at the foot, as the terrain paints it there, going to rock up the flanks
      const own = grid(x, z, groundSplat);
      const k = smooth01(0.12, 0.6, s);
      const rock = [0.05, 0.4, 0, 0.55]; // (a weathered rock, as the mountain's own slopes)
      splats.push(...own.map((v, n) => v * (1 - k) + rock[n] * k));
    }
  }
  const index = [];
  for (let i = 0; i < NR; i++) {
    for (let j = 0; j < NS; j++) {
      const a = i * NS + j;
      const b = i * NS + ((j + 1) % NS);
      index.push(a, a + NS, b, b, a + NS, b + NS);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("splat", new THREE.Float32BufferAttribute(splats, 4));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position;
  const nor = geometry.attributes.normal;
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const [k, gx, gy, gz] = blend.slice(i * 4, i * 4 + 4);
    n.fromBufferAttribute(nor, i).multiplyScalar(k).add(new THREE.Vector3(gx, gy, gz).multiplyScalar(1 - k)).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
    pos.setY(i, pos.getY(i) - sinks[i]);
  }
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return { mesh, at };
}

/**
 * The stones of fire, a full ring on the summit (Ezekiel 28:14), burning from within, each set on the ground as
 * drawn (the kit sets them on height()), each with its glow. Adds them to L. returns { fire (the fire's
 * uniforms), light (the stones' light), stonesAt: [{ x, z, glow }], mesh (the stones, one mesh; its
 * attribute `stone` is each vertex's stone, 0 to COUNT - 1, for a scene that puts them out one by one) }.
 */
export function summitStones(L, ground) {
  const fireStones = createStonesOfFire({ center: C, radius: RS, count: COUNT, inner: true });
  L.add(fireStones);
  const stonesAt = Array.from({ length: COUNT }, (_, i) => {
    const a = (i / COUNT) * Math.PI * 2;
    const x = C.x + Math.cos(a) * RS;
    const z = C.y + Math.sin(a) * RS;
    const s = glowSprite(0xff6418, 7, 0.4);
    s.position.set(x, ground(x, z) + 1.0, z);
    L.add(s);
    return { x, z, glow: s, drop: ground(x, z) - height(x, z) };
  });
  const geo = fireStones.children.find((o) => o.isMesh).geometry;
  const pos = geo.attributes.position;
  const which = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i) - C.y, pos.getX(i) - C.x);
    const k = ((Math.round(a / ((Math.PI * 2) / COUNT)) % COUNT) + COUNT) % COUNT;
    pos.setY(i, pos.getY(i) + stonesAt[k].drop);
    which[i] = k;
  }
  geo.setAttribute("stone", new THREE.BufferAttribute(which, 1));
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return { fire: fireStones.userData.uniforms, light: fireStones.userData.light, stonesAt, mesh: fireStones.children.find((o) => o.isMesh) };
}
