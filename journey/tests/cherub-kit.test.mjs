// The living creature stays as it was for the Journey; the anointed cherub is covered with the nine stones,
// and its set() is pure in its inputs, so a deep link lands on the same picture.
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

globalThis.document ??= { baseURI: "http://localhost/" };
const { livingCreature, anointedCherub } = await import("../src/kit/cherub.js");
const { STONE_NAMES } = await import("../src/kit/mountain.js");

// total vertices of livingCreature() with no options, taken at c9685e0 before the options were added
const VERTEX_SNAPSHOT = 13339;

const vertices = (group) => {
  let n = 0;
  group.traverse((o) => { if (o.geometry) n += o.geometry.attributes.position.count; });
  return n;
};

const STATE = { show: 1, time: 3.7, glory: 0.8, pride: 0.3, burn: 0, ash: 0, walk: 0.25, music: 0.4, reducedMotion: false, pixelRatio: 1 };

function snapshot(group) {
  group.updateMatrixWorld(true);
  const out = [];
  group.traverse((o) => {
    out.push(Array.from(o.matrixWorld.elements));
    const mats = o.material ? [].concat(o.material) : [];
    for (const m of mats) {
      out.push([m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness]);
    }
  });
  return out;
}

test("livingCreature() with no options is today's creature", () => {
  assert.equal(vertices(livingCreature().group), VERTEX_SNAPSHOT);
});

test("the Journey's creatures keep their shape", () => {
  assert.equal(vertices(livingCreature({ scale: 1.6, wheelSide: 1, wingsJoin: 1.4, seed: 11 }).group), VERTEX_SNAPSHOT);
  assert.equal(vertices(livingCreature({ scale: 1.25, wheelSide: -1, seed: 7 }).group), VERTEX_SNAPSHOT);
});

test("wheel: false drops the wheel", () => {
  assert.ok(vertices(livingCreature({ wheel: false }).group) < VERTEX_SNAPSHOT);
});

test("the stone anchors are the nine stones of Ezekiel 28:13, in order", () => {
  const c = anointedCherub();
  assert.equal(c.stoneAnchors.length, 9);
  assert.deepEqual(c.stoneAnchors.map((a) => a.name), STONE_NAMES);
});

test("the stones read left to right, top to bottom", () => {
  const c = anointedCherub();
  c.set(STATE);
  c.group.updateMatrixWorld(true);
  const p = c.stoneAnchors.map((a) => a.position);
  for (let r = 0; r < 3; r++) {
    assert.ok(p[r * 3].x < p[r * 3 + 1].x && p[r * 3 + 1].x < p[r * 3 + 2].x, `row ${r} left to right`);
    if (r) assert.ok(p[r * 3].y < p[(r - 1) * 3].y, `row ${r} below row ${r - 1}`);
  }
});

test("set() is pure in its inputs", () => {
  const c = anointedCherub();
  const s = { ...STATE, burn: 0.5 };
  c.set(s);
  const a = snapshot(c.group);
  c.set(s);
  assert.deepEqual(snapshot(c.group), a);
  // and it does not depend on where it came from
  const d = anointedCherub();
  d.set({ ...STATE, ash: 1 });
  d.set({ ...STATE, pride: 1, time: 9 });
  d.set(s);
  assert.deepEqual(snapshot(d.group), a);
});

test("with reduced motion the wings hold still", () => {
  const c = anointedCherub();
  const wings = () => {
    const out = [];
    c.group.traverse((o) => { if (o.name.startsWith("wing")) out.push(o.rotation.toArray().slice(0, 3)); });
    return out;
  };
  c.set({ ...STATE, reducedMotion: true, time: 1 });
  const a = wings();
  assert.equal(a.length, 4);
  c.set({ ...STATE, reducedMotion: true, time: 7.3 });
  assert.deepEqual(wings(), a);
});

test("in ashes the stones are dark", () => {
  const c = anointedCherub();
  c.set({ ...STATE, ash: 1 });
  let stones = 0;
  for (const a of c.stoneAnchors) {
    const gem = a.userData.gem;
    assert.ok(gem, `${a.name} has its gem`);
    assert.equal(gem.material.emissiveIntensity, 0, a.name);
    stones++;
  }
  assert.equal(stones, 9);
});

test("laid on the ground, he lies low and the nine fall about his midst on the ground", () => {
  const c = anointedCherub();
  const box = () => { c.group.updateMatrixWorld(true); const b = new THREE.Box3(); c.group.traverse((o) => { if (o.isMesh && !o.material.isShaderMaterial && o.visible) b.expandByObject(o, true); }); return b; };
  c.set({ ...STATE, lie: 1 });
  const lying = box();
  assert.ok(lying.max.y < 2.2 * 2.2, `lying, he is low (${lying.max.y.toFixed(2)})`);
  assert.ok(lying.min.y > -0.5, `and not sunk in the ground (${lying.min.y.toFixed(2)})`);
  c.set({ ...STATE, lie: 1, ash: 1 });
  let z = 0;
  for (const a of c.stoneAnchors) {
    const p = a.userData.gem.position;
    assert.ok(Math.abs(p.y) < 0.1, `${a.name} on the ground`);
    z += p.z / 9;
  }
  assert.ok(z < -1.5, `about his midst, not his feet (${z.toFixed(2)})`);
});

// a digest of the cherub's world matrices and materials, burning, taken at dc6e598 before lie and embers
// were added
const BURN_DIGEST = 93.032714959;
const digest = (group) => {
  group.updateMatrixWorld(true);
  let a = 0;
  let n = 0;
  group.traverse((o) => {
    o.matrixWorld.elements.forEach((e) => { a += e * ((n++ % 97) + 1) * 1e-3; });
    for (const m of [].concat(o.material ?? [])) a += (m.color?.getHex() ?? 0) * 1e-9 + (m.emissive?.getHex() ?? 0) * 1e-9 + (m.emissiveIntensity ?? 0) + (m.roughness ?? 0) + (m.metalness ?? 0);
  });
  return a;
};

test("standing (lie 0, the default) he is as he was before he could be laid down", () => {
  const s = { ...STATE, burn: 0.5 };
  const d = anointedCherub();
  d.set(s);
  assert.ok(Math.abs(digest(d.group) - BURN_DIGEST) < 1e-6, `default: ${digest(d.group).toFixed(9)}`);
  const e = anointedCherub();
  e.set({ ...s, lie: 0 });
  assert.ok(Math.abs(digest(e.group) - BURN_DIGEST) < 1e-6, `lie 0: ${digest(e.group).toFixed(9)}`);
});
