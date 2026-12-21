// In Eden, the garden of God (Ezekiel 28:13). The garden the Journey shows, its river, groves and the mist
// below the mountain, and him within it, beside the river in the morning. At "every precious stone was thy
// covering" the view comes close to his breast, where the nine stones are set in gold in three rows of three,
// and goes along them in the order the text names them, left to right and top to bottom: sardius, topaz,
// diamond; beryl, onyx, jasper; sapphire, emerald, carbuncle. Each stone brightens as the view passes, its
// name just above it; then the gold of the setting shines, last, as the text ends "and gold".
//
// He stands at G, facing the view and the morning sun; the river runs behind him. All state comes from rel
// and time; the stones' brightness after set() is a function of rel alone.

import * as THREE from "three";

import { music } from "../../audio.js";
import { anointedCherub } from "../../kit/cherub.js";
import { lerp, sramp } from "../../kit/common.js";
import { createLandscape } from "../../kit/landscape.js";
import { STONE_NAMES, createStonesOfFire, height } from "../../kit/mountain.js";
import { gardenOfGod, keepAbove } from "../garden-of-god.js";

const G = new THREE.Vector2(10, -6); // where he stands, beside the river
const D = new THREE.Vector2(0.95, 0.31).normalize(); // from him toward the view
const turn = (v, a) => new THREE.Vector2(v.x * Math.cos(a) - v.y * Math.sin(a), v.x * Math.sin(a) + v.y * Math.cos(a));

// when the view is at each stone: three to a caption (14.5-19.5, 20.5-25.5, 26.5-34), in the text's order
const STONE_AT = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => 15.3 + Math.floor(i / 3) * 6 + (i % 3) * 1.7);
const GOLD_AT = [31.4, 33.2];
const focusOf = (rel, i) => Math.exp(-(((rel - STONE_AT[i]) / 0.8) ** 2));

// a stone's name, in the text's own word, as a small label beside it
function nameLabel(text) {
  const size = 72;
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  const font = `italic 500 ${size}px "Cormorant Garamond", Georgia, serif`;
  g.font = font;
  canvas.width = Math.ceil(g.measureText(text).width + size);
  canvas.height = Math.ceil(size * 1.5);
  g.font = font;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.shadowColor = "rgba(0,0,0,0.95)";
  g.shadowBlur = size * 0.35;
  g.lineWidth = size * 0.09;
  g.strokeStyle = "rgba(28,16,6,0.85)";
  g.strokeText(text, canvas.width / 2, canvas.height / 2);
  g.shadowBlur = 0;
  g.fillStyle = "#fffaf0";
  g.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
  sprite.userData.aspect = canvas.width / canvas.height;
  sprite.renderOrder = 10;
  return sprite;
}

export function create(ctx) {
  const phone = Boolean(ctx.mobile);
  const y0 = height(G.x, G.y);

  // the cherub first, so the camera can be laid along his stones
  const cherub = anointedCherub({ detail: phone ? "low" : "high" });
  cherub.group.position.set(G.x, y0 - 0.05, G.y);
  cherub.group.rotation.y = Math.atan2(D.x, D.y);
  cherub.set({ show: 1, time: 0, glory: 1 });
  cherub.group.updateMatrixWorld(true);
  const stones = cherub.stoneAnchors.map((anchor) => {
    const at = anchor.getWorldPosition(new THREE.Vector3());
    const out = anchor.getWorldDirection(new THREE.Vector3()); // the stone's face
    return { anchor, at, out, gem: anchor.userData.gem };
  });
  const plate = stones[4].at.clone(); // the middle stone, the onyx
  const plateOut = stones[4].out.clone();

  // the view at a stone: the stone in the upper third of the frame, clear of the caption
  // (a phone's portrait frame is taller in angle than a desktop's, so it looks a little lower)
  const near = phone ? 1.8 : 2.6;
  const below = phone ? 0.26 : 0.17;
  const at = (p, out, d, b = below) => [[p.x + out.x * d, p.y + 0.1 * d, p.z + out.z * d], [p.x, p.y - b * d, p.z]];
  const key = (u, [pos, look], fov) => [u, pos, look, fov];
  const wide = (dir, d, lift, lookLift, u, fov) => {
    const x = G.x + dir.x * d;
    const z = G.y + dir.y * d;
    return [u, [x, height(x, z) + lift, z], [G.x, y0 + lookLift, G.y], fov];
  };
  const keys = [
    // the garden, and him within it
    wide(D, 84, 6, -12, 0, 50),
    wide(turn(D, -0.16), 66, 5, -9, 7.5, 50),
    // every precious stone was thy covering: to his breast
    wide(turn(D, -0.05), 21, 5, 2.5, 10.6, 48),
    key(13.6, at(plate, plateOut, near * 3.4), 44),
    // along the stones, one by one
    ...stones.map((s, i) => key(STONE_AT[i], at(s.at, s.out, near), 42)),
    // and gold: the whole setting
    key(GOLD_AT[1], at(plate, plateOut, near * 3.3, below * 0.6), 42),
    key(36, at(plate, plateOut, near * 3.6), 44),
  ];

  const pipes = 0.5;
  const L = createLandscape(ctx, {
    terrain: null,
    water: null,
    sky: () => [[0.5, "morning"], [0.5, "golden"]],
    wind: () => 0.25,
    camera: keys,
    grade: () => ({ bloom: 0.26, threshold: 0.95, saturation: 1.04, exposure: 1.0 }),
    audio: (rel) => ({
      drone: 0.12,
      shimmer: 0.2 + 0.25 * sramp(rel, 9, 14),
      wind: 0.1,
      water: 0.45 * (1 - 0.6 * sramp(rel, 8, 13)),
      birds: 0.45 * (1 - 0.6 * sramp(rel, 8, 13)),
      pipes,
    }),
  });

  const sight = keys.slice(0, 3).map(([, p]) => [[G.x, G.y], [p[0], p[2]], 10]);
  const garden = gardenOfGod(L, ctx, { clear: [[G.x, G.y, 12]], sight, grass: [G.x + D.x * 24, G.y + D.y * 24, 36] });
  // the stones of fire about the spring, as in the Journey's Eden
  const fireStones = createStonesOfFire({ inner: true });
  const fireFire = fireStones.userData.uniforms;
  L.add(fireStones);
  L.add(cherub.group);

  const veilDir = new THREE.Vector3();
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { uAmount: { value: 0 }, uAt: { value: phone ? 0.55 : 0.5 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 vUv; uniform float uAmount, uAt; void main() { float d = (vUv.y - uAt) / 0.13; gl_FragColor = vec4(0.02, 0.012, 0.005, 0.62 * uAmount * exp(-d * d)); }",
      transparent: true, depthTest: false, depthWrite: false, fog: false,
    }),
  );
  veil.renderOrder = 999;
  veil.frustumCulled = false;
  L.add(veil);

  const labels = stones.map((s, i) => {
    const sprite = nameLabel(STONE_NAMES[i]);
    const h = phone ? 0.13 : 0.12;
    sprite.scale.set(h * sprite.userData.aspect, h, 1);
    sprite.renderOrder = 1000; // over the caption's veil
    // just above its stone, a little in front of the plate (over the row already passed)
    sprite.position.copy(s.at).add(new THREE.Vector3(0, 0.27, 0)).addScaledVector(s.out, 0.14);
    L.add(sprite);
    return sprite;
  });

  L.onUpdate((state) => {
    const { rel, time, pixelRatio, reducedMotion, camera } = state;
    const close = sramp(rel, 9, 13.6);
    // the view's slow drift is a metre or so: in the close view, a few centimetres
    L.rig.apply(camera, rel, time, reducedMotion ? 0 : lerp(1, 0.04, close));
    keepAbove(camera, 1.6);
    garden.update(state, lerp(0.6, 0.15, close)); // little haze between the eye and his breast
    fireFire.uTime.value = reducedMotion ? 0 : time;
    // a soft dark band where the caption sits, in the close views, so it reads over the gold
    veil.position.copy(camera.position).addScaledVector(camera.getWorldDirection(veilDir), 0.3);
    veil.quaternion.copy(camera.quaternion);
    const vh = 2 * 0.3 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    veil.scale.set(vh * camera.aspect * 1.05, vh * 1.05, 1);
    veil.material.uniforms.uAmount.value = close;
    veil.visible = close > 0.01;

    // the music still sounds in him, softer; seen in his light with the sound off
    const m = (reducedMotion ? 0.2 * pipes + 0.5 * music(time, pipes) : music(time, pipes)) * 0.6;
    cherub.set({ show: 1, time, glory: 1, music: m, reducedMotion, pixelRatio });

    // each stone brightens as the view passes it; the gold shines last, and with it all nine
    const gold = sramp(rel, GOLD_AT[0], GOLD_AT[1]) * (1 - 0.4 * sramp(rel, 34.5, 36));
    stones.forEach((s, i) => {
      const f = focusOf(rel, i) * close;
      // (kept below white, so each keeps its own colour)
      s.gem.material.emissiveIntensity *= 0.6 + 0.5 * f + 0.4 * gold;
      s.gem.scale.setScalar(1 + 0.2 * f);
      labels[i].material.opacity = Math.min(1, f * 1.5) * (1 - gold);
      labels[i].visible = labels[i].material.opacity > 0.01;
    });
    // in the close view the setting is held low, so the captions read over it and the stones' colours stand
    // out; then the gold shines, last
    cherub.gold.emissiveIntensity = cherub.gold.emissiveIntensity * (1 - 0.75 * close) + 0.3 * gold;
    cherub.gold.envMapIntensity = lerp(0.7, 0.4, close) + 0.4 * gold;

    // his own light, softer in the close view, so it does not glare on the metal above the stones
    cherub.light.intensity *= 1 - 0.75 * close;
    return { grade: { bloom: lerp(0.26, 0.1, close) + 0.03 * gold, threshold: lerp(0.95, 1.3, close), exposure: 1.0 + 0.04 * m } };
  });
  return L;
}
