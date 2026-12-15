// Scene modules of the Anointed Cherub page, loaded on demand like the Journey's (see ../../scenes/index.js).

export const MODULES = {
  prologue: () => import("./prologue.js").then((m) => m.create),
  created: () => import("./created.js").then((m) => m.create),
  garden: () => import("./garden.js").then((m) => m.create),
  covering: () => import("./covering.js").then((m) => m.create),
  iniquity: () => import("./iniquity.js").then((m) => m.create),
  castout: () => import("./castout.js").then((m) => m.create),
};
