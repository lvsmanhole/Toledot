import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import * as cherub from "../src/cherub/story.js";
import { refsOf } from "./kjv-refs.mjs";
import { checkStory } from "./storyline-checks.mjs";

const kjv = JSON.parse(readFileSync(new URL("./fixtures/kjv.json", import.meta.url), "utf8"));

test("cherub story", (t) => checkStory(t, cherub, kjv));

test("the page has no years", () => assert.ok(cherub.SCENES.every((s) => s.years === null)));

test("every verse a built slice requires is covered", () => {
  const covered = new Set(cherub.SCENES.flatMap((s) => s.covers.flatMap(refsOf)));
  const missing = cherub.SLICES.slice(0, cherub.BUILT_SLICES).flatMap((s) => s.required).filter((r) => !covered.has(r));
  assert.deepEqual(missing, []);
});

test("built slices name only scenes that exist, in story order", () => {
  const index = new Map(cherub.SCENES.map((s, i) => [s.id, i]));
  let last = -1;
  for (const slice of cherub.SLICES.slice(0, cherub.BUILT_SLICES)) {
    for (const id of slice.scenes) {
      assert.ok(index.has(id), `${slice.name}: scene ${id} does not exist`);
      assert.ok(index.get(id) > last, `${slice.name}: scene ${id} is out of story order`);
      last = index.get(id);
    }
  }
});

test("the opening note states the premise before any scripture", () => {
  const first = cherub.CAPTIONS.findIndex((c) => c.style === "note");
  assert.ok(first >= 0 && first <= 1);
  assert.match(cherub.CAPTIONS[first].text, /anointed cherub/);
});

test("his words are styled as his", () => {
  const his = cherub.CAPTIONS.filter((c) => /I am a God/.test(c.text));
  assert.ok(his.length > 0, "no caption gives his words");
  for (const c of his) assert.equal(c.voice, "his");
});

test("the end card names how far the page is built, and gives 28:19 only when all four slices are", () => {
  assert.match(cherub.endCard(1).line, /cherub/i);
  assert.doesNotMatch(cherub.endCard(1).line, /never shalt thou be any more/);
  assert.match(cherub.endCard(4).line, /Ezekiel 28:19/);
});
