// Stub for the "covering" scene: a night landscape, to be replaced by the built scene.

import { createLandscape } from "../../kit/landscape.js";

export function create(ctx) {
  return createLandscape(ctx, { sky: () => "night", camera: [[0, [0, 5, 20], [0, 5, 0], 50], [20, [0, 5, 18], [0, 5, 0], 50]] });
}
