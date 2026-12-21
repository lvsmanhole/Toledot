// The garden of God on the holy mountain (Ezekiel 28:13-14), as the Journey's Eden shows it: the same heights,
// river, precious stones on its banks, the groves and the sea of mist below the mountain (Genesis 2:6). The
// cherub page's scenes build it into their landscape and add their own set pieces.

import * as THREE from "three";

import { DROP, RIM, height, riverX, createJewels, createTerrain, createWater } from "../kit/mountain.js";
import { createBlades, createTrees, scatterPlants } from "../kit/vegetation.js";
import { NOISE, rng } from "../engine/noise.js";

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
export function gardenOfGod(L, ctx, { clear = [], sight = [], grass: lawn = null } = {}) {
  const low = ctx.quality === "low";
  const phone = Boolean(ctx.mobile);
  const terrain = createTerrain(phone ? 120 : low ? 170 : 280, ctx.quality);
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

// the ground as the terrain mesh draws it (a coarse grid out at the rim, coarser on phones), so his feet stand
// on what is seen: the grid of createTerrain, interpolated between its corners
export function meshGround(segments) {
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
