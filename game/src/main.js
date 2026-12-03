// Boot and the one loop: the engine advances in real time, the renderer paints
// what is there, and the best score is kept in localStorage between visits.
//
// ?seed=N fixes the ladders and golden letters. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { createGame } from './engine.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const sound = createSound();
const api = createGame(seed);
const game = api.game;
const renderer = createRenderer(sound);
const input = createInput(api, sound);
renderer.buildKeyboard((value) => input.onKey(value));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

game.best = readBest();
let bestSaved = false;

function runShot(name) {
  const screen = stageShot(name, api);
  if (screen === 'over') {
    // The staged game beat the previous best: keep it, as a real game would.
    if (game.newBest) saveBest(game.best);
  }
  let painted = 0;
  function paint() {
    renderer.draw(api, game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    api.tick(dt);
    if (game.lowTick) {
      game.lowTick = false;
      sound.tick();
    }
    if (game.screen === 'over' && game.newBest && !bestSaved) {
      bestSaved = true;
      saveBest(game.best);
    }
    if (game.screen === 'title') bestSaved = false;
    renderer.draw(api, game);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
