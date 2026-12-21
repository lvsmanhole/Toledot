// The mountain of God, shared by Eden and the cherub page: its heights, stones and stones of fire must not drift.
import test from "node:test";
import assert from "node:assert/strict";

globalThis.document ??= { baseURI: "http://localhost/" };
const { height, STONES, STONE_NAMES, GOLD, createStonesOfFire } = await import("../src/kit/mountain.js");

// snapshot taken from the original scenes/eden.js before the move
const SNAPSHOT = [
  [0, 0, -1.8],
  [10, -15, 1.6460835334447164],
  [-40, 60, 3.7752663504283253],
  [120, -130, 17.247643014693512],
  [300, 250, -321.3795298370455],
];

test("height matches the Eden snapshot", () => {
  for (const [x, z, h] of SNAPSHOT) assert.ok(Math.abs(height(x, z) - h) < 1e-9, `height(${x}, ${z})`);
});

test("nine stones in the order of Ezekiel 28:13, and gold", () => {
  assert.equal(STONE_NAMES.length, 9);
  assert.equal(STONES.length, 9);
  assert.deepEqual(STONE_NAMES, ["sardius", "topaz", "diamond", "beryl", "onyx", "jasper", "sapphire", "emerald", "carbuncle"]);
  assert.deepEqual(GOLD, [0.88, 0.66, 0.23]);
});

test("the stones of fire are a mesh and a light by default", () => {
  const g = createStonesOfFire();
  assert.equal(g.children.length, 2);
  assert.ok(g.userData.mat && g.userData.light);
});
