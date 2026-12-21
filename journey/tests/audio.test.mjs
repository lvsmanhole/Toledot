import assert from "node:assert/strict";
import { test } from "node:test";

import { LAYERS, music, thunderClaps } from "../src/audio.js";

test("the trumpet, many waters and thunder are layers", () => {
  for (const name of ["trumpet", "waters", "thunder"]) assert.ok(LAYERS.includes(name), name);
});

test("each rise of the thunder level above one half is one clap", () => {
  const levels = [0, 0.6, 0.9, 0.2, 0.7, 0.1, 0.55, 0.56, 0];
  let prev = 0;
  let claps = 0;
  for (const v of levels) { claps += thunderClaps(prev, v); prev = v; }
  assert.equal(claps, 3);
});

test("the tabrets and pipes are a layer", () => {
  assert.ok(LAYERS.includes("pipes"));
});

test("music() is silent at level 0", () => {
  for (let t = 0; t < 20; t += 0.037) assert.equal(music(t, 0), 0);
});

test("music() pulses at least four times a bar, within 0..1, and is deterministic", () => {
  const bar = (60 / 84) * 4;
  const v = [];
  for (let t = 0; t < bar; t += 0.005) v.push(music(t + 100 * bar - 0.0025, 1));
  let peaks = 0;
  for (let i = 1; i < v.length; i++) if (v[i] > v[i - 1] + 0.2) peaks++; // each stroke is a sudden rise
  assert.ok(peaks >= 4, `peaks ${peaks}`);
  for (const x of v) assert.ok(x >= 0 && x <= 1);
  assert.equal(music(3.3, 0.8), music(3.3, 0.8));
  assert.ok(music(1.0, 0.5) <= 0.5);
});
