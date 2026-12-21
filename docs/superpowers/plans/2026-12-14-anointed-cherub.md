# The Anointed Cherub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a third page, `/cherub/`, that shows Satan before and after his fall through God's words in Ezekiel 28–31, carried through to Revelation 20. Slice 1 is planned in detail here: the page, the prologue, and the cherub (scenes 1–5).

**Architecture:** This is a third Vite entry on the Journey engine, set up the same way as the Revelation page:
- `runDirector({ story, modules, … })` runs the page.
- The story is `journey/src/cherub/story.js` and its scenes are `journey/src/cherub/scenes/*.js`.
- The mountain of God is taken out of `scenes/eden.js` into a shared kit, so Eden and this page are the same place.
- The anointed cherub is built in code by extending `kit/cherub.js`, with no generated model in slice 1.

**Tech Stack:** Three.js 0.186, Vite 8, `node --test`, the KJV vpl text in `journey/.cache/kjv/eng-kjv_vpl.txt`.

**Spec:** `docs/superpowers/specs/2026-12-14-anointed-cherub-design.md`

## Global Constraints

- All work is on the branch `cherub`. Commit with `git -c user.name=tailo -c user.email=tailormade.gibson@gmail.com commit …`. Never push: pushing deploys, and the user decides when.
- Every message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Every scripture caption is exact KJV text, using "…" for omissions. It is checked by `tests/storyline-checks.mjs` against `tests/fixtures/kjv.json`.
- The page states its premise once, in the opening note (spec, The reading). Nothing else on the page interprets.
- God is never given a form. Words the text puts in Satan's mouth use the `voice: "his"` caption style (Task 1).
- The nine stones and the gold always appear in the order of Ezekiel 28:13: sardius, topaz, diamond, beryl, onyx, jasper, sapphire, emerald, carbuncle, gold.
- The audience is all ages. Nothing gory, and no cartoon devil (no red skin, horns, pitchfork).
- The Journey and Revelation pages must behave exactly as before. `npm test` stays green, and the Eden and Chebar cherubim look unchanged.
- Phones: one scene in memory, and at most **330k** visible triangles per scene at 390×844 with `?m=1&q=low`.
- Headless screenshots follow the memory rules: small `q=low` batches, `?nogate`, `window.__journey.jumpTo(u, false)`, and `browse stop` after each batch.

## Review Focus

1. **Reduced motion** (`prefers-reduced-motion`). The cherub's walk, the wing beat and the fall must hold still or cross-fade, never jump. Task 3 tests `set()` with `reducedMotion=true`.
2. **Sound off.** Every beat carried by the tabrets and pipes must also be visible: the light pulses with the music. Task 4 tests that `music()` returns a visual level even when muted.
3. **A deep link into the middle of a scene** (`#u=` inside `castout`). State must come from `rel` only, never from accumulated frames, so the cherub isn't half-burned in the wrong place. Task 3 tests that `set()` is pure in its inputs.
4. **The phone budget with the Eden terrain.** The mountain mesh plus the cherub must stay under 330k triangles. Each scene task measures its count.
5. **The Journey's Eden after the extraction.** Heights, stone colours and the stones of fire must be unchanged. Task 2 snapshots them.

---

## Slice 1 (detailed): the page and the cherub

### Task 1: The page, its story and its tests

**Files:**
- Create: `journey/cherub/index.html`, copied from `journey/revelation/index.html`. Change:
  - the title: "The Anointed Cherub · Toledot";
  - the description;
  - the mark-sub: "The Anointed Cherub";
  - the gate kicker: "Ezekiel 28–31";
  - the gate title: `Thou art the anointed cherub<br><em>that covereth</em>`;
  - the script: `/src/cherub/main.js`;
  - the skip link: "Skip to the words".
- Create: `journey/src/cherub/main.js`, the same shape as `src/revelation/main.js`, with header `"Ezekiel 28–31"` and `endCard(BUILT_SLICES)`.
- Create: `journey/src/cherub/story.js`
- Create: `journey/src/cherub/scenes/index.js`
- Modify: `journey/vite.config.js`. Add `cherub: "cherub/index.html"` to `rollupOptions.input`.
- Modify: `journey/scripts/kjv-fixture.mjs`. Import `CAPTIONS as CHERUB` and include it in `want`.
- Modify: `journey/tests/kjv-refs.mjs`, only if a book used is missing (Isaiah, Ezekiel and Revelation are already present).
- Modify: `journey/src/director.js`, but only if `voice: "his"` needs a class hook. Captions get `class="cap cap-his"`, styled in the shared CSS as italic in a warm ember colour.
- Test: `journey/tests/cherub.test.mjs`

**Interfaces:**
- Produces, from `src/cherub/story.js`:
  - `SCENES`, `LENGTH`, `ACTS`, `CAPTIONS`, `TRANSITIONS`, `locate`, `yearAt` and `envelope`, as in `src/revelation/story.js`, via `layout(SCENES)`.
  - `SLICES`: an array of `{ name, scenes: string[], required: string[] }`. `required` lists the KJV references (as `refsOf` gives them, e.g. `"EZE 28:13"`) that slice must show.
  - `BUILT_SLICES: number`, which is 1 after this slice.
  - `endCard(built: number) -> { kicker, line }`.
  - Caption helpers `v`, `h` and `n` as in Revelation, plus `his(from, to, text, ref)`, which gives `{ style: "verse", voice: "his", … }`.
- Each scene object has `covers: string[]` (refs in `refsOf` form, e.g. `"Ezekiel 28:13"`) and `years: null`.

- [ ] **Step 1: Write the failing test** in `tests/cherub.test.mjs`.

```js
import * as cherub from "../src/cherub/story.js";
import { refsOf } from "./kjv-refs.mjs";
test("cherub story", (t) => checkStory(t, cherub, kjv));
test("the page has no years", () => assert.ok(cherub.SCENES.every((s) => s.years === null)));
test("every verse a built slice requires is covered", () => {
  const covered = new Set(cherub.SCENES.flatMap((s) => s.covers.flatMap(refsOf)));
  const missing = cherub.SLICES.slice(0, cherub.BUILT_SLICES).flatMap((s) => s.required).filter((r) => !covered.has(r));
  assert.deepEqual(missing, []);
});
test("built slices name only scenes that exist, in story order", () => { /* each slice's scenes are in SCENES, in order */ });
test("the opening note states the premise before any scripture", () => {
  const first = cherub.CAPTIONS.findIndex((c) => c.style === "note");
  assert.ok(first >= 0 && first <= 1);
  assert.match(cherub.CAPTIONS[first].text, /anointed cherub/);
});
test("his words are styled as his", () => {
  for (const c of cherub.CAPTIONS.filter((c) => /I am a God/.test(c.text))) assert.equal(c.voice, "his");
});
test("the end card names how far the page is built, and gives 28:19 only when all four slices are", () => {
  assert.match(cherub.endCard(1).line, /cherub/i);
  assert.doesNotMatch(cherub.endCard(1).line, /never shalt thou be any more/);
  assert.match(cherub.endCard(4).line, /Ezekiel 28:19/);
});
```

- [ ] **Step 2: Run it.**
  - Command: `node --test tests/cherub.test.mjs`
  - Expected: FAIL, because the module `../src/cherub/story.js` doesn't exist.

- [ ] **Step 3: Write `src/cherub/story.js`** with all four `SLICES` and their `required` refs:
  - **slice 1, "The cherub":** EZE 28:1, 2, 5, 6, 11–19.
  - **slice 2, "The dragon":** EZE 29:3, 4, 5, 9, 30:3, 30:18.
  - **slice 3, "The cedar":** EZE 31:2–13.
  - **slice 4, "The pit":** EZE 31:14–18, 28:8, ISA 14:12–15, REV 12:9, 20:1–3, 20:7–10.

  Write the six slice-1 scenes with the captions below (lengths are a starting point and the builder may rebalance them). Set the acts as `[{ label: "I", title: "The Anointed Cherub", at: 0 }]` on `prologue`; the later slices add "II The Dragon", "III The Cedar" and "IV The Pit". Also write `scenes/index.js` with lazy imports of the six modules. Each module is a stub that returns `createLandscape(ctx, { sky: () => "night", camera: [[0, [0, 5, 20], [0, 5, 0], 50]] })`, which later tasks replace.

| id | length | enter | covers | captions (exact KJV; `…` marks omissions) |
|---|---|---|---|---|
| `prologue` | 26 | null | Ezekiel 28:1, 28:2, 28:11, 28:12 | `n` the opening note: "God spoke through Ezekiel against the king of Tyre and the Pharaoh of Egypt. In those words he described another: the anointed cherub in Eden, who fell." · "The word of the LORD came again unto me, saying," (28:1) · `his` "I am a God, I sit in the seat of God, in the midst of the seas" (28:2) · "yet thou art a man, and not God" (28:2) · `h` "Son of man, take up a lamentation upon the king of Tyrus" (28:12) |
| `created` | 22 | `t("light", 2)` | Ezekiel 28:13, 28:15 | "in the day that thou wast created." (28:13) · "the workmanship of thy tabrets and of thy pipes was prepared in thee" (28:13) |
| `garden` | 36 | `t("light", 1.5)` | Ezekiel 28:13 | `h` "Thou hast been in Eden the garden of God" · "every precious stone was thy covering," · then one caption per pair of stones as the camera passes them: "the sardius, topaz, and the diamond," · "the beryl, the onyx, and the jasper," · "the sapphire, the emerald, and the carbuncle, and gold" (all 28:13) |
| `covering` | 34 | `t("gold", 1.5)` | Ezekiel 28:12, 28:14, 28:15 | "Thou sealest up the sum, full of wisdom, and perfect in beauty." (28:12) · `h` "Thou art the anointed cherub that covereth; and I have set thee so" (28:14) · "thou wast upon the holy mountain of God; thou hast walked up and down in the midst of the stones of fire." (28:14) · "Thou wast perfect in thy ways from the day that thou wast created," (28:15) |
| `iniquity` | 32 | `t("dark", 1)` | Ezekiel 28:15, 28:16, 28:17, 28:5, 28:6, 28:18 | "till iniquity was found in thee." (28:15) · "By the multitude of thy merchandise they have filled the midst of thee with violence, and thou hast sinned" (28:16) · "thine heart is lifted up because of thy riches" (28:5) · "Thine heart was lifted up because of thy beauty, thou hast corrupted thy wisdom by reason of thy brightness" (28:17) · "thou hast set thine heart as the heart of God" (28:6) · "Thou hast defiled thy sanctuaries by the multitude of thine iniquities, by the iniquity of thy traffick" (28:18) |
| `castout` | 36 | `t("fire", 1)` | Ezekiel 28:16, 28:17, 28:18, 28:19 | "therefore I will cast thee as profane out of the mountain of God" (28:16) · "and I will destroy thee, O covering cherub, from the midst of the stones of fire." (28:16) · "I will cast thee to the ground, I will lay thee before kings, that they may behold thee." (28:17) · "therefore will I bring forth a fire from the midst of thee, it shall devour thee, and I will bring thee to ashes upon the earth" (28:18) · `h` "All they that know thee among the people shall be astonished at thee" (28:19) |

  `endCard(1)` returns `{ kicker: "To be continued", line: "The anointed cherub is shown here, cast out of the mountain of God. The dragon, the cedar and the pit are being made." }`. `endCard(4)` returns `{ kicker: "Never any more", line: "thou shalt be a terror, and never shalt thou be any more. — Ezekiel 28:19" }`.

- [ ] **Step 4: Refresh the fixture.**
  - Command: `node scripts/kjv-fixture.mjs .cache/kjv/eng-kjv_vpl.txt`
  - Expected: "wrote N verses", where N is larger than before.
- [ ] **Step 5: Run the tests.**
  - Command: `node --test tests/cherub.test.mjs`
  - Expected: PASS.
  - Then run `npm test`. Expected: all pass.
- [ ] **Step 6: Check the page loads.**
  - Command: `npm run build`
  - Expected: `site/cherub/index.html` exists.
  - Load `http://127.0.0.1:8765/cherub/?nogate` from `py -3.11 -m http.server 8765 -d ../site` and check that the stubs scroll with captions.
- [ ] **Step 7: Commit:** "cherub: the page, its story and the slice-1 captions".

### Task 2: The mountain of God as a shared kit

**Files:**
- Create: `journey/src/kit/mountain.js`
- Modify: `journey/src/scenes/eden.js`. Import from the kit instead of defining locally. No behaviour change.
- Test: `journey/tests/mountain.test.mjs`

**Interfaces:**
- Produces, from `kit/mountain.js`, moved verbatim out of `eden.js`:
  - `height(x, z) -> number`
  - `riverX(z) -> number`
  - `SPRING: Vector2`, `PART: Vector2`, `RIM`, `DROP`, `HEADS`, `headPoint`, `headWidth`
  - `STONES: [r,g,b][]` (nine, in 28:13 order)
  - `STONE_NAMES = ["sardius","topaz","diamond","beryl","onyx","jasper","sapphire","emerald","carbuncle"]`
  - `GOLD = [0.88, 0.66, 0.23]`
  - `createStonesOfFire({ center?: Vector2 = SPRING, radius?: number = 15, count?: number = 12 }) -> Group`. Its `userData` is `{ mat, light }`.
  - `createJewels(low, random) -> Group`
  - `createTerrain(segments, quality)` and `createWater()`, if moving them keeps eden.js working without other changes.

- [ ] **Step 1: Write the failing test.**
  - `mountain.test.mjs` imports `kit/mountain.js`.
  - It asserts `height` at five sample points equals the snapshot values. Take them from the current `eden.js` export before moving, and paste them in as literals.
  - It asserts `STONE_NAMES.length === 9 && STONES.length === 9`.
  - It asserts `createStonesOfFire().children.length === 2` with the defaults.
- [ ] **Step 2: Run it.**
  - Command: `node --test tests/mountain.test.mjs`
  - Expected: FAIL, because the module isn't found.
- [ ] **Step 3: Move the code into the kit,** and make `eden.js` import it. Keep `export { height }` in eden.js if anything imports it (`git grep "scenes/eden.js"`).
- [ ] **Step 4: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
  - Build, then take a headless screenshot of the Journey at `#u=60` and `#u=92` (Eden and the gate cherubim) and compare it with the same shots from `main`. They should be visually identical.
- [ ] **Step 5: Commit:** "kit: the mountain of God shared by Eden and the cherub page".

### Task 3: The anointed cherub

**Files:**
- Modify: `journey/src/kit/cherub.js`
- Test: `journey/tests/cherub-kit.test.mjs`

**Interfaces:**
- Consumes: `STONES`, `STONE_NAMES` and `GOLD` from `kit/mountain.js`.
- Produces:
  - `livingCreature(opts)` gains the options `stones = false`, `pose = "ezekiel"`, which takes `"ezekiel" | "covering"`, and `wheel = true`. The defaults must give exactly today's creature.
  - `anointedCherub({ scale = 2.2, seed = 11 }) -> { group, stoneAnchors: Object3D[9], set(state) }`, where `state` is:
    - `show: 0..1`
    - `time`
    - `glory: 0..1`, the brightness and music shimmer
    - `pride: 0..1`, where brightness turns harsh: emissive toward white-gold, the stones' glow sharpening
    - `burn: 0..1`, fire from his midst: `flame()` instances rising from the torso, and the metal darkening to char
    - `ash: 0..1`, where he collapses to a low, grey, matte heap and the stones go dark and scatter
    - `walk: 0..1`, the phase along a walking loop; the scene moves the group itself
    - `music: 0..1`, the pulse level from Task 4
    - `reducedMotion`
    - `pixelRatio`

  `set` is pure in these inputs. It keeps no state between frames except for the lightning's random timer, which it inherits.

Build notes (the builder's call within these):
- The nine stones are set in gold on the breast in three rows of three, in the 28:13 order, reading left to right and top to bottom. This is the order the camera follows in `garden`. Each anchor's `name` is its stone name.
- `pose: "covering"` spreads all four wings wide and forward over the space in front, like the cherubim over the mercy seat.
- `wheel: false` drops the wheel. The anointed cherub walks, and only the Chebar and Eden cherubim keep their wheels. The four faces, the calf's feet and the hands stay.
- Gold and gem materials sit alongside bronze. In glory, the bronze takes a bright gold tint, so he reads as the greatest and brightest, not as the fearsome bronze angels.

- [ ] **Step 1: Write the failing tests.**
  - `livingCreature()` with no options has the same total vertex count as a literal snapshot taken before editing.
  - `anointedCherub().stoneAnchors.map((a) => a.name)` deep-equals `STONE_NAMES`.
  - Calling `set({...s, burn: 0.5})` twice with the same input leaves the same world matrices and material colours: purity, which a deep link needs.
  - With `reducedMotion: true`, two different `time` values leave the wing rotations equal.
  - With `ash: 1`, every stone's emissive intensity is 0.
- [ ] **Step 2: Run it.**
  - Command: `node --test tests/cherub-kit.test.mjs`
  - Expected: FAIL.
- [ ] **Step 3: Implement the options and `anointedCherub`** in `kit/cherub.js`.
- [ ] **Step 4: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
  - Take a headless screenshot of the Chebar scene and compare it with `main`. It should be unchanged.
- [ ] **Step 5: Commit:** "kit: the anointed cherub, covered with the nine stones in gold".

### Task 4: The tabrets and pipes

**Files:**
- Modify: `journey/src/audio.js`. Add `"pipes"` to `LAYERS`, synthesized as a frame drum pulse (the tabret) under a breathy double-reed melody (the pipes) in a fixed mode, looping every 8 bars.
- Modify: `journey/tests/audio.test.mjs`

**Interfaces:**
- Produces:
  - the `pipes` level, which scenes return in `audio(rel)`;
  - `export function music(time: number, level: number) -> number`, in 0..1. It gives the drum's pulse envelope at `time`, scaled by `level`. It is pure and does not depend on whether sound is on, so scenes use it to pulse the cherub's light when the visitor has sound off.

- [ ] **Step 1: Write the failing tests.**
  - `LAYERS.includes("pipes")`.
  - `music(t, 0) === 0` for every t.
  - `music` with level 1 over one bar peaks at 4 beats or more and stays within [0, 1].
  - It is deterministic: the same t gives the same value.
- [ ] **Step 2: Run it.**
  - Command: `node --test tests/audio.test.mjs`
  - Expected: FAIL.
- [ ] **Step 3: Implement the layer and `music()`.**
- [ ] **Step 4: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
  - Listen in `npm run dev` with sound on, at one of the stub scenes after setting its `audio` to `{ pipes: 1 }` temporarily.
- [ ] **Step 5: Commit:** "audio: the tabrets and pipes".

### Task 5: Prologue: the word of the LORD, and Tyre

**Files:**
- Modify: `journey/src/cherub/scenes/prologue.js`

**Interfaces:**
- Consumes:
  - `createLandscape`, `crowd`, `createTrees`, `placers` and `smoke`, all as used in `scenes/chebar.js`;
  - the `island` builder from `src/revelation/kit/island.js` if it suits Tyre, or else a small procedural walled island city.

Staging:
- **Rel 0–8, Chebar at night.** It uses the Chebar scene's river and willows, a reduced crowd of captives, and Ezekiel standing apart. When "The word of the LORD came" appears, there is a stillness, and the wind drops.
- **Rel 8–17, Tyre.** The view flies over a dark sea to the island city "in the midst of the seas": a walled island, harbour moles, a few ships, and a royal light on its height. The `his` caption sits over the king's height, and "yet thou art a man" follows as the light shrinks.
- **Rel 17–26, the lamentation.** At "take up a lamentation", the camera leaves Tyre and rises through cloud. The transition into `created` is light.
- `audio`: water and wind, then wind falling away, then a low drone.

- [ ] **Step 1: Build the scene.**
- [ ] **Step 2: Take headless screenshots** at rel 4, 12 and 22 on desktop and at 390×844 `?m=1&q=low`. Record the phone triangle count, which must be ≤ 330k (scratchpad `shots.sh`).
- [ ] **Step 3: Check that each caption's subject is on screen** while it shows. Check the console for errors (none expected).
- [ ] **Step 4: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
- [ ] **Step 5: Commit:** "cherub: the prologue, the word of the LORD and Tyre in the midst of the seas".

### Task 6: Created, in the garden

**Files:**
- Modify: `journey/src/cherub/scenes/created.js` and `journey/src/cherub/scenes/garden.js`

**Interfaces:**
- Consumes:
  - from `kit/mountain.js`: `height`, `createTerrain`, `createWater`, `createStonesOfFire`, `createJewels`, `STONE_NAMES` and `SPRING`;
  - `anointedCherub` (Task 3);
  - `music` and the `pipes` layer (Task 4).

Staging:
- **`created`.** First light on the mountain of God, above the sea of mist, in the same terrain as the Journey's Eden. Light gathers above the stones of fire and he is formed out of it, `show` going from 0 to 1 with `glory` rising. At "the workmanship of thy tabrets and of thy pipes", the music begins (`pipes` 0 → 1) and the light pulses with `music()`.
- **First sight (spec, Decided by the user): wonder before fear.** He is seen whole, in full light, from a distance, and the camera comes nearer only after the music begins.
- **`garden`.** The garden (river, trees, mist) and him within it.
  - At "every precious stone was thy covering", the camera comes close to his breast.
  - It passes the stones in order, one pair-caption at a time. Each stone brightens as the camera passes, and the gold setting shines last.
  - Optionally, a small label with each stone's name sits beside it as it passes (the builder's call). If used, labels use exactly the `STONE_NAMES` text.

- [ ] **Step 1: Build `created`, then screenshot it.** Take shots at rel 3, 10 and 18, on desktop and on a phone. Phone triangles must be ≤ 330k.
- [ ] **Step 2: Build `garden`, then screenshot it.** Take one shot per stone caption. Check that the stones read in order, left to right and top to bottom, on a phone too.
- [ ] **Step 3: Check sound and motion.**
  - Sound off: the music pulse is still visible in the light.
  - Reduced motion: emulate `prefers-reduced-motion` and check that nothing jumps.
- [ ] **Step 4: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
- [ ] **Step 5: Commit:** "cherub: created, and covered with every precious stone in Eden".

### Task 7: The anointed cherub that covereth

**Files:**
- Modify: `journey/src/cherub/scenes/covering.js`

**Interfaces:**
- Consumes: Tasks 2–4.

Staging:
- **"Perfect in beauty".** A slow orbit, with full `glory` and the music at its height.
- **"The anointed cherub that covereth".** The wings open into the covering pose and spread over the camera, like the cherubim over the mercy seat. The light comes through them.
- **"The holy mountain of God".** The view pulls back to show the summit above the clouds.
- **"Walked up and down in the midst of the stones of fire".** He walks a loop among a full ring of stones of fire on the summit. Use `createStonesOfFire({ radius: 22, count: 24 })` at the summit point. `walk` cycles, and the stones flare as he passes. This is the longest beat.
- **"Perfect in thy ways".** He stands still, with a final, complete stillness of glory before the next scene.

- [ ] **Step 1: Build the scene.** Take screenshots at each caption on desktop and on a phone. Phone triangles must be ≤ 330k.
- [ ] **Step 2: Deep-link to the middle of the walk** (`#u=` at the midpoint of the walk). Check that the pose matches what continuous scrolling to that point shows.
- [ ] **Step 3: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
- [ ] **Step 4: Commit:** "cherub: the anointed cherub that covereth, among the stones of fire".

### Task 8: Iniquity found

**Files:**
- Modify: `journey/src/cherub/scenes/iniquity.js`

Staging:
- **"Till iniquity was found in thee".** It must be subtle: one stone (the first, sardius) flickers dark for a moment, and the music drops a beat (`pipes` dips).
- **Merchandise and violence.** This is symbolic, not a market. The light around him churns, and the stones of fire beneath dim and redden.
- **"Lifted up because of thy beauty … corrupted thy wisdom by reason of thy brightness".** `pride` goes from 0 to 1 as he climbs toward the summit's crest. The light turns harsh and white, and bloom spikes (`grade`).
- **"Set thine heart as the heart of God".** He stands highest, and the camera is below him looking up.
- **"Defiled thy sanctuaries".** The stones of fire go from gold to a sullen red, and the music falls silent.

- [ ] **Step 1: Build the scene.** Take screenshots at each caption on desktop and on a phone. Phone triangles must be ≤ 330k.
- [ ] **Step 2: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
- [ ] **Step 3: Commit:** "cherub: iniquity found, the heart lifted up".

### Task 9: Cast out of the mountain of God

**Files:**
- Modify: `journey/src/cherub/scenes/castout.js`

Staging:
- **"Cast thee as profane out of the mountain of God".** A force with no figure, light from above, casts him from the summit. He falls past the rim and down the mountain's face, through the sea of mist.
- **"Destroy thee … from the midst of the stones of fire".** A cut back to the summit, where the ring of stones goes dark one by one.
- **"Cast thee to the ground, I will lay thee before kings".** He lies on a dark plain. Distant ranks of kings (instanced crowds, robed and crowned with simple circlets) stand at a distance and look on. The king of Tyre is among them, nearest, the echo.
- **"Fire from the midst of thee … ashes upon the earth".** `burn` goes from 0 to 1, then `ash` from 0 to 1. The fire comes from within, never from outside, and leaves a grey heap with scattered, dark stones. Embers drift.
- **"All they that know thee … shall be astonished at thee".** The kings withdraw. Dusk falls.
- Then the end card, from `endCard(1)`.

- [ ] **Step 1: Build the scene.** Take screenshots at each caption on desktop and on a phone. Phone triangles must be ≤ 330k.
- [ ] **Step 2: Deep-link to the middle of `burn`** and check it matches continuous scrolling.
- [ ] **Step 3: Run the tests.**
  - Command: `npm test`
  - Expected: PASS.
- [ ] **Step 4: Commit:** "cherub: cast out of the mountain of God, brought to ashes".

### Task 10: Links, and the slice check

**Files:**
- Modify: `journey/index.html`. Next to "Enter the Revelation" on the end card, add `<a class="btn" href="cherub/">The Anointed Cherub</a>`.
- Modify: `journey/src/story.js`. Add an `n()` note to the `chebar` scene after its last caption, if there's room; otherwise add it to the `bones` scene. Text: "In the years between, the word of the LORD came to Ezekiel about the anointed cherub in Eden. It is told on its own page, The Anointed Cherub."
- Modify: `journey/revelation/index.html`. Add a header link to `../cherub/`, but only if the header has room on a phone. Otherwise skip it.

- [ ] **Step 1: Run the tests.**
  - Command: `npm test`
  - Expected: PASS, with the Journey's caption timing still clear of transitions.
- [ ] **Step 2: Run the full slice.** Run `npm run build`, serve it, and take headless screenshots of every caption of `/cherub/` on desktop and at 390×844 `?m=1&q=low`. Record the maximum triangle count, which must be ≤ 330k. Check the console for errors (none expected). Check the Journey's end-card link.
- [ ] **Step 3: Check the slice against the spec.** Tick each bullet of spec scenes "Prologue" and 1–5 against the screenshots, and list any not met.
- [ ] **Step 4: Commit:** "cherub: slice 1, the anointed cherub, from the word of the LORD to the ashes".
- [ ] **Step 5: Report to the user** with the screenshots. Do not push.

---

## Slices 2–4 (outlined; each is planned in detail when the one before it is approved)

**Slice 2, the dragon (spec scenes 6–7):**
- **Scenes:** `dragon` (29:3–5, 29:9) and `dayofthelord` (30:3, 30:18).
- **Generating the dragon:**
  - The page gets its own creature manifest (`src/cherub/creatures.js`), using the Revelation `STYLE` and pipeline with `PRICES.ceiling = 10`. It keeps a separate spend ledger file, and the pipeline needs a `--page cherub` switch.
  - One model, `riverDragon`: "a vast scaled river creature lying in reeds, long jaws, no wings, no horns, nothing else in frame". It is approved in `review.html`.
  - The hooks in its jaws, the fish clinging to its scales, and the haul out of the river are built in code.
  - The wilderness is staged for all ages: birds circling and beasts at a distance.
- **Its mark:** the glint of the stones of fire in its scales, which goes out when it is cast onto the open field.

**Slice 3, the cedar (scenes 8–9):**
- **Scenes:** `cedar` (31:2–9) and `felled` (31:10–13).
- **The tree:** one hero cedar built in code with the vegetation kit's trunk and canopy builders, at a scale over 10× the largest scanned tree. Its top is in cloud, and the deep and rivers are at its root.
- **Around it:** fowls (instanced), beasts and nations in its shade (crowds), and the trees of Eden (cedar, fir, plane-as-"chestnut") on the same mountain as slice 1.
- **The felling:** a rig that drops its branches across mountains and valleys, and the nations walk out of its shadow.
- **Its mark:** the light of the stones of fire in its heartwood.

**Slice 4, the pit and the final judgement (scenes 10–11):**
- **Scenes:** `pit` (31:14–18, 28:8, Isaiah 14:12–15) and `judgement` (Revelation 12:9, 20:1–3, 20:7–10).
- **The descent:** through the earth to the nether parts, and the trees of Eden are comforted.
- **The angel:** the Revelation page's approved `angel` and `keys`, plus a chain built in code.
- **The dragon of Revelation 12:3/20:2:** shared with the Revelation page. If it has not yet been made there, it is generated here within the $10 ceiling, to the Revelation manifest's rules, so both pages use it.
- **The ending:** the lake of fire, then the end card `endCard(4)`, and `BUILT_SLICES = 4`.
