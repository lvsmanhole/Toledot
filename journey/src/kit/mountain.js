// The mountain of God, shared by Eden and the cherub page: "Eden the garden of God ... the holy mountain of
// God" (Ezekiel 28:13-14). Its heights, the river and its four heads, the nine stones and the stones of fire.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { NOISE, fbm2, rng } from "../engine/noise.js";
import { TERRAIN_LAYERS, splatMaterial } from "./surface.js";

const smooth = (x) => x * x * (3 - 2 * x);
const CLEARING = new THREE.Vector2(0, -12);

export const STONE_NAMES = ["sardius", "topaz", "diamond", "beryl", "onyx", "jasper", "sapphire", "emerald", "carbuncle"];
/** the line of the stones-of-fire shader a scene may extend (castout.js puts each stone out); one string, so they cannot drift */
export const FIRE_EMISSIVE = "totalEmissiveRadiance = heat * h * 2.4;";
export const GOLD = [0.88, 0.66, 0.23];

const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const riverX = (z) => 22 * Math.sin(z * 0.015) - 4 * Math.sin(z * 0.041);
export const RIM = 175; // the edge of the mountain-top garden
export const SPRING = new THREE.Vector2(riverX(-150), -150); // where the river rises
export const PART = new THREE.Vector2(riverX(132), 132); // where it parts into four heads
export const DROP = 430; // how far the mountain falls to the lands below
// the four heads, fanning out from the parting point and down the mountain (Genesis 2:11-14)
export const HEADS = [
  { name: "Pison", angle: 0.55, seed: 1 },
  { name: "Gihon", angle: 1.2, seed: 2 },
  { name: "Hiddekel", angle: 1.85, seed: 3 },
  { name: "Euphrates", angle: 2.5, seed: 4 },
].map((r) => ({ ...r, dir: new THREE.Vector2(Math.cos(r.angle), Math.sin(r.angle)) }));
export const HEAD_LEN = 1300;
const headWiggle = (head, s) => 26 * Math.sin(s * 0.009 + head.seed * 1.7) * smooth(clamp01(s / 90));
export const headWidth = (s) => 4.5 + s * 0.016;
/** Distance from (x, z) to a head's centreline, and how far along it the nearest point lies. */
export function headNear(head, x, z) {
  const dx = x - PART.x;
  const dz = z - PART.y;
  const s = dx * head.dir.x + dz * head.dir.y;
  if (s < 0 || s > HEAD_LEN) return null;
  const side = -dx * head.dir.y + dz * head.dir.x;
  return { s, d: Math.abs(side - headWiggle(head, s)) };
}
export function headPoint(head, s, out = new THREE.Vector2()) {
  const w = headWiggle(head, s);
  return out.set(PART.x + head.dir.x * s - head.dir.y * w, PART.y + head.dir.y * s + head.dir.x * w);
}
// the mountain falls away beyond the rim
const fallAt = (r) => smooth(clamp01((r - RIM) / 320));
// how far along each head its carved bed reaches: through the rim hills to the brink
for (const head of HEADS) {
  const v = new THREE.Vector2();
  head.brink = 0;
  for (let s = 0; s < 400; s += 1) if (headPoint(head, s, v).length() > RIM + 18) { head.brink = s; break; }
}

function baseHeight(x, z) {
  const n = fbm2(x * 0.011, z * 0.011, 5, 3);
  let h = 1.6 + n * 9;
  const d = Math.abs(x - riverX(z));
  h += smooth(clamp01((d - 18) / 130)) * (10 + 8 * fbm2(x * 0.02, z * 0.02, 4, 9));
  const r = Math.hypot(x, z);
  // low hills along the rim of the garden, then the long fall to the lowlands
  h += smooth(clamp01((r - 110) / 60)) * (1 - smooth(clamp01((r - RIM) / 30))) * (8 + 10 * fbm2(x * 0.03, z * 0.03, 3, 5));
  const f = fallAt(r);
  h -= f * DROP;
  h += f * 70 * fbm2(x * 0.004, z * 0.004, 5, 17);
  const c = 1 - smooth(clamp01((Math.hypot(x - CLEARING.x, z - CLEARING.y) - 24) / 34));
  return h * (1 - c) + (1.5 + n * 0.8) * c;
}

export function height(x, z) {
  let h = baseHeight(x, z);
  // the river of the garden, from its spring to the parting
  const along = smooth(clamp01((z - SPRING.y + 4) / 10)) * (1 - smooth(clamp01((z - PART.y - 2) / 8)));
  if (along > 0) {
    const d = Math.abs(x - riverX(z));
    const channel = (1 - smooth(clamp01((d - 3.5) / 5))) * along;
    h = h * (1 - channel) + -1.8 * channel;
  }
  // the spring's pool
  const sp = 1 - smooth(clamp01((Math.hypot(x - SPRING.x, z - SPRING.y) - 6) / 6));
  h = h * (1 - sp) + -1.8 * sp;
  // the pool where the river parts
  const pp = 1 - smooth(clamp01((Math.hypot(x - PART.x, z - PART.y) - 16) / 14));
  h = h * (1 - pp) + Math.min(h, -1.2) * pp;
  // the four heads, carved while they cross the garden (beyond the rim they run on the surface)
  for (const head of HEADS) {
    const k = headNear(head, x, z);
    if (!k || k.s > head.brink + 12) continue;
    const w = headWidth(k.s);
    const channel = (1 - smooth(clamp01((k.d - w * 0.5) / 11))) * (1 - smooth(clamp01((k.s - head.brink) / 14)));
    h = h * (1 - channel) + Math.min(h, -1.2) * channel;
  }
  return h;
}

export function createTerrain(segments, quality) {
  // a wide plane whose grid is fine in the garden and coarse over the lands far below
  const HALF = 1100;
  const geometry = new THREE.PlaneGeometry(2, 2, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const warp = (g) => HALF * (0.3 * g + 0.7 * g * g * g);
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, warp(pos.getX(i)), 0, warp(pos.getZ(i)));
  const splat = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = height(x, z);
    pos.setY(i, h);
    const e = 0.6;
    const slope = Math.hypot(height(x + e, z) - h, height(x, z + e) - h) / e;
    const dry = Math.min(1, Math.max(0, (h - 18) / 30 + fbm2(x * 0.02, z * 0.02, 3, 41) * 0.3));
    const rock = Math.min(1, Math.max(0, (slope - 0.35) * 2.2 + fbm2(x * 0.05, z * 0.05, 3, 23) * 0.6)) + Math.min(1, Math.max(0, (h - 150) / 40));
    const wet = Math.min(1, Math.max(0, (0.6 - h) / 1.6));
    const rest = Math.max(0, 1 - rock - wet);
    splat.set([rest * (1 - dry), rest * dry, wet, rock], i * 4);
  }
  geometry.setAttribute("splat", new THREE.BufferAttribute(splat, 4));
  geometry.computeVertexNormals();
  const set = TERRAIN_LAYERS.garden;
  const mesh = new THREE.Mesh(geometry, splatMaterial({ layers: set.layers, tints: set.tints, quality }));
  mesh.receiveShadow = true;
  return mesh;
}

export function createWater() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSky: { value: new THREE.Color(0.6, 0.7, 0.8) },
      uDeep: { value: new THREE.Color(0.03, 0.08, 0.09) },
      uSun: { value: new THREE.Vector3(0, 0.2, -1) },
      fogColor: { value: new THREE.Color() },
      fogDensity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSky, uDeep, uSun;
      varying vec3 vWorld;
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        vec2 p = vWorld.xz * 0.18;
        float flow = uTime * 0.6;
        float nx = snoise(vec3(p.x, p.y + flow, uTime * 0.2)) + 0.5 * snoise(vec3(p * 2.7, uTime * 0.35));
        float nz = snoise(vec3(p.x + 7.0, p.y + flow, uTime * 0.2));
        vec3 n = normalize(vec3(nx * 0.12, 1.0, nz * 0.12));
        vec3 v = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec3 col = mix(uDeep, uSky, 0.25 + 0.75 * fres);
        float spec = pow(max(dot(reflect(-uSun, n), v), 0.0), 120.0);
        col += vec3(1.0, 0.9, 0.7) * spec * 2.5;
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }
    `,
    fog: true,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(RIM - 3, 96), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0;
  return mesh;
}

// ------------------------------------------------------------------ gold, bdellium, onyx, every precious stone
// Genesis 2:11-12; Ezekiel 28:13: sardius, topaz, diamond, beryl, onyx, jasper, sapphire, emerald, carbuncle
export const STONES = [
  [0.75, 0.08, 0.06], [0.95, 0.72, 0.18], [0.95, 0.97, 1.0], [0.42, 0.85, 0.75], [0.1, 0.09, 0.1],
  [0.62, 0.24, 0.14], [0.1, 0.24, 0.92], [0.04, 0.66, 0.26], [0.62, 0.02, 0.1],
];
export function createJewels(low, random) {
  const group = new THREE.Group();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const col = new THREE.Color();
  const v3 = new THREE.Vector3();
  const sc = new THREE.Vector3();
  // precious stones on the banks of the river and in its shallows; each catches the light a little
  const n = low ? 260 : 700;
  const gemMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.2, envMapIntensity: 2 });
  gemMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\ntotalEmissiveRadiance += vColor * 0.45;\n#endif",
    );
  };
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), gemMat, n);
  let k = 0;
  for (let tries = 0; k < n && tries < n * 30; tries++) {
    const z = SPRING.y + random() * (PART.y - SPRING.y);
    const side = random() < 0.5 ? -1 : 1;
    const x = riverX(z) + side * (2.5 + random() * 6);
    const y = height(x, z);
    if (y < -1.4) continue;
    const s = 0.6 + random() * 1.4;
    m.compose(v3.set(x, Math.max(y, -0.15) + 0.04 * s, z), q.setFromEuler(e.set(random() * 6, random() * 6, random() * 6)), sc.set(s, s * (0.8 + random() * 0.6), s));
    gems.setMatrixAt(k, m);
    gems.setColorAt(k, col.setRGB(...STONES[Math.floor(random() * STONES.length)]));
    k++;
  }
  gems.count = k;
  group.add(gems);
  // the gold of Havilah in the bed of the Pison where it leaves the garden, and bdellium, pale as resin
  const gold = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: 0xe0a83a, metalness: 1, roughness: 0.22 }), low ? 150 : 400);
  const bdellium = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8d9a8, roughness: 0.15 }), low ? 60 : 160);
  const pison = HEADS[0];
  const v = new THREE.Vector2();
  for (const mesh of [gold, bdellium]) {
    for (let i = 0; i < mesh.count; i++) {
      const s = random() * 80;
      headPoint(pison, s, v);
      const w = headWidth(s) * 0.5;
      const x = v.x + (random() - 0.5) * 2 * w;
      const z = v.y + (random() - 0.5) * 2 * w;
      const k2 = 0.5 + random() * 1.3;
      m.compose(v3.set(x, Math.max(height(x, z), -1.7) + 0.05, z), q.setFromEuler(e.set(random() * 6, random() * 6, random() * 6)), sc.set(k2, k2 * 0.7, k2));
      mesh.setMatrixAt(i, m);
    }
  }
  group.add(gold, bdellium);
  return group;
}

// Stones that burn from within (inner: true, the cherub page): dark stone, its cracks and hollows glowing
// ember-orange to white-hot, flickering with uniforms.uTime (a scene holds it at 0 for reduced motion);
// uniforms.uHeat scales the fire.
function innerFireMaterial() {
  // uFlare (x, z, radius, amount): a stone burns brighter where something passes near it (0 = none);
  // uWhite: how far the hottest cracks go to white (1 = all the way; less keeps them ember-orange to gold)
  const uniforms = { uTime: { value: 0 }, uHeat: { value: 1 }, uFlare: { value: new THREE.Vector4(0, 0, 1, 0) }, uWhite: { value: 1 } };
  const mat = new THREE.MeshStandardMaterial({ color: 0x17100c, roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveIntensity: 1 });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFire;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFire = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vFire;\nuniform float uTime, uHeat, uWhite;\nuniform vec4 uFlare;\n${NOISE}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec3 p = vFire * 1.7;
          float n = snoise(p + vec3(0.0, uTime * 0.12, 0.0)) * 0.6 + snoise(p * 2.3 - vec3(uTime * 0.07)) * 0.4;
          float vein = 1.0 - smoothstep(0.02, 0.16, abs(n)); // the cracks, where the fire shows
          vein = max(vein, 0.06 + 0.06 * n); // and a faint heat through the stone
          float flick = 0.85 + 0.15 * sin(uTime * 3.1 + vFire.x * 2.0 + vFire.z * 1.3) * sin(uTime * 1.7 + vFire.y * 3.0);
          float h = vein * flick * uHeat;
          float fd = length(vFire.xz - uFlare.xy) / uFlare.z;
          h *= 1.0 + uFlare.w * exp(-fd * fd);
          vec3 heat = mix(vec3(0.6, 0.08, 0.01), vec3(1.0, 0.42, 0.08), smoothstep(0.1, 0.6, h));
          heat = mix(heat, vec3(1.0, 0.86, 0.62), smoothstep(0.7, 1.0, h) * uWhite);
          ${FIRE_EMISSIVE}
        }`);
  };
  mat.customProgramCacheKey = () => "stones-of-fire-inner";
  return { mat, uniforms };
}

// the stones of fire about the spring where the river goes out of Eden (Ezekiel 28:14, 16)
export function createStonesOfFire({ center = SPRING, radius = 15, count = 12, inner = false } = {}) {
  const group = new THREE.Group();
  const fire = inner ? innerFireMaterial() : null;
  const mat = inner ? fire.mat : new THREE.MeshStandardMaterial({ color: 0x3a1a0a, roughness: 0.5, emissive: 0xff7a2a, emissiveIntensity: 2.2 });
  const geos = [];
  const r = rng(28);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const g = new THREE.DodecahedronGeometry(0.9 + r() * 0.5, inner ? 1 : 0);
    g.scale(1, 0.8 + r() * 0.5, 1);
    const x = center.x + Math.cos(a) * radius;
    const z = center.y + Math.sin(a) * radius;
    g.translate(x, height(x, z) + 0.5, z);
    geos.push(g);
  }
  const stones = new THREE.Mesh(mergeGeometries(geos), mat);
  const light = new THREE.PointLight(0xff9a50, 60, 70, 1.4);
  light.position.set(center.x, height(center.x, center.y + radius) + 6, center.y);
  group.add(stones, light);
  group.userData = inner ? { mat, light, uniforms: fire.uniforms } : { mat, light };
  return group;
}

