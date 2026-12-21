// The Anointed Cherub: Ezekiel 28 to 31. Same director as the Journey, no Chronicle.
import { runDirector } from "../director.js";
import { setLeafBase } from "../kit/vegetation.js";
import { MODULES } from "./scenes/index.js";
import * as story from "./story.js";

const card = story.endCard(story.BUILT_SLICES);
document.querySelector("#end .end-kicker").textContent = card.kicker;
document.querySelector("#end .end-line").textContent = card.line;

// the trees' leaves are in the site root's lib/, like everything else the library loads
setLeafBase("../lib/");
runDirector({ story, modules: MODULES, chronicle: null, libBase: "../lib/", header: "Ezekiel 28–31" });
