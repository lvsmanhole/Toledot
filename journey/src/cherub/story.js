// The Anointed Cherub: Ezekiel 28 to 31 as one scroll, about the king of Tyre, the Pharaoh of Egypt and the one
// behind them, before and after his fall. Scripture is quoted from the King James Version; tests check every
// caption against the KJV text. Built in four slices (see SLICES); BUILT_SLICES says how many are made.
// There are no years.

import { envelope, layout } from "../storyline.js";

export const UNIT_VH = 18;

/** Slices of the page. `required` is every verse that slice must show (refsOf form). Only built slices are tested. */
export const SLICES = [
  {
    name: "The cherub",
    scenes: ["prologue", "created", "garden", "covering", "iniquity", "castout"],
    required: ["EZE 28:1", "EZE 28:2", "EZE 28:5", "EZE 28:6", ...range("EZE 28:", 11, 19)],
  },
  { name: "The dragon", scenes: ["dragon", "hooks", "wilderness", "day"], required: ["EZE 29:3", "EZE 29:4", "EZE 29:5", "EZE 29:9", "EZE 30:3", "EZE 30:18"] },
  { name: "The cedar", scenes: ["cedar", "birds", "felled"], required: range("EZE 31:", 2, 13) },
  {
    name: "The pit",
    scenes: ["pit", "deceiver", "bound", "lake"],
    required: [...range("EZE 31:", 14, 18), "EZE 28:8", ...range("ISA 14:", 12, 15), "REV 12:9", ...range("REV 20:", 1, 3), ...range("REV 20:", 7, 10)],
  },
];

function range(prefix, a, b) {
  return Array.from({ length: b - a + 1 }, (_, i) => `${prefix}${a + i}`);
}

/** Slices built so far. */
export const BUILT_SLICES = 1;

/** The end card: the verdict of Ezekiel 28:19 when all four slices are made, until then how far the page goes. */
export function endCard(built) {
  if (built >= 4) return { kicker: "Never any more", line: "thou shalt be a terror, and never shalt thou be any more. — Ezekiel 28:19" };
  return { kicker: "To be continued", line: "The anointed cherub is shown here, cast out of the mountain of God. The dragon, the cedar and the pit are being made." };
}

const L = { light: [1, 0.97, 0.9], dark: [0, 0, 0], night: [0.02, 0.03, 0.05], gold: [0.95, 0.78, 0.45], fire: [1, 0.45, 0.12] };
const t = (kind, width = 2) => ({ kind: kind === "cloud" ? "cloud" : "fade", color: L[kind] ?? L.dark, width });

// caption helpers: v = verse, h = monumental title, n = note (no scripture), his = his own words (styled as his)
const v = (from, to, text, ref, kicker) => ({ from, to, style: "verse", text, ref, kicker });
const h = (from, to, text, ref, note) => ({ from, to, style: "title", text, ref, note });
const n = (from, to, text, kicker) => ({ from, to, style: "note", text, kicker });
const his = (from, to, text, ref) => ({ from, to, style: "verse", voice: "his", text, ref });

const E = "Ezekiel";

export const SCENES = [
  // ---------------------------------------------------------------- I. The Anointed Cherub (Ezekiel 28)
  {
    id: "prologue", module: "prologue", length: 26, enter: null, years: null,
    covers: [`${E} 28:1`, `${E} 28:2`, `${E} 28:11`, `${E} 28:12`], creatures: [],
    acts: [{ label: "I", title: "The Anointed Cherub", at: 0 }],
    captions: [
      n(1, 5, "God spoke through Ezekiel against the king of Tyre and the Pharaoh of Egypt. In those words he described another: the anointed cherub in Eden, who fell."),
      v(5.5, 11.5, "The word of the LORD came again unto me, saying,", `${E} 28:1`),
      his(12, 16.5, "I am a God, I sit in the seat of God, in the midst of the seas", `${E} 28:2`),
      v(17, 20.5, "yet thou art a man, and not God", `${E} 28:2`),
      h(21, 25.5, "Son of man, take up a lamentation upon the king of Tyrus", `${E} 28:12`),
    ],
  },
  {
    id: "created", module: "created", length: 22, enter: t("light", 2), years: null,
    covers: [`${E} 28:13`, `${E} 28:15`], creatures: [],
    captions: [
      v(3, 9, "in the day that thou wast created.", `${E} 28:13`),
      v(10.5, 19, "the workmanship of thy tabrets and of thy pipes was prepared in thee", `${E} 28:13`),
    ],
  },
  {
    id: "garden", module: "garden", length: 36, enter: t("light", 1.5), years: null,
    covers: [`${E} 28:13`], creatures: [],
    captions: [
      h(2.5, 7.5, "Thou hast been in Eden the garden of God", `${E} 28:13`),
      v(8.5, 13.5, "every precious stone was thy covering,", `${E} 28:13`),
      v(14.5, 19.5, "the sardius, topaz, and the diamond,", `${E} 28:13`),
      v(20.5, 25.5, "the beryl, the onyx, and the jasper,", `${E} 28:13`),
      v(26.5, 34, "the sapphire, the emerald, and the carbuncle, and gold", `${E} 28:13`),
    ],
  },
  {
    id: "covering", module: "covering", length: 34, enter: t("gold", 1.5), years: null,
    covers: [`${E} 28:12`, `${E} 28:14`, `${E} 28:15`], creatures: [],
    captions: [
      v(2.5, 8, "Thou sealest up the sum, full of wisdom, and perfect in beauty.", `${E} 28:12`),
      h(9, 15, "Thou art the anointed cherub that covereth; and I have set thee so", `${E} 28:14`),
      v(16, 25, "thou wast upon the holy mountain of God; thou hast walked up and down in the midst of the stones of fire.", `${E} 28:14`),
      v(26, 32.5, "Thou wast perfect in thy ways from the day that thou wast created,", `${E} 28:15`),
    ],
  },
  {
    id: "iniquity", module: "iniquity", length: 32, enter: t("dark", 1), years: null,
    covers: [`${E} 28:15`, `${E} 28:16`, `${E} 28:17`, `${E} 28:5`, `${E} 28:6`, `${E} 28:18`], creatures: [],
    captions: [
      v(1.5, 5, "till iniquity was found in thee.", `${E} 28:15`),
      v(5.5, 10.5, "By the multitude of thy merchandise they have filled the midst of thee with violence, and thou hast sinned", `${E} 28:16`),
      v(11, 15, "thine heart is lifted up because of thy riches", `${E} 28:5`),
      v(15.5, 21, "Thine heart was lifted up because of thy beauty, thou hast corrupted thy wisdom by reason of thy brightness", `${E} 28:17`),
      v(21.5, 25.5, "thou hast set thine heart as the heart of God", `${E} 28:6`),
      v(26, 31, "Thou hast defiled thy sanctuaries by the multitude of thine iniquities, by the iniquity of thy traffick", `${E} 28:18`),
    ],
  },
  {
    id: "castout", module: "castout", length: 36, enter: t("fire", 1), years: null,
    covers: [`${E} 28:16`, `${E} 28:17`, `${E} 28:18`, `${E} 28:19`], creatures: [],
    captions: [
      v(1.5, 6.5, "therefore I will cast thee as profane out of the mountain of God", `${E} 28:16`),
      v(7, 12.5, "and I will destroy thee, O covering cherub, from the midst of the stones of fire.", `${E} 28:16`),
      v(13, 19.5, "I will cast thee to the ground, I will lay thee before kings, that they may behold thee.", `${E} 28:17`),
      v(20, 28, "therefore will I bring forth a fire from the midst of thee, it shall devour thee, and I will bring thee to ashes upon the earth", `${E} 28:18`),
      h(28.5, 35, "All they that know thee among the people shall be astonished at thee", `${E} 28:19`),
    ],
  },
];

export const { LENGTH, ACTS, CAPTIONS, TRANSITIONS, locate, yearAt } = layout(SCENES);
export { envelope };
