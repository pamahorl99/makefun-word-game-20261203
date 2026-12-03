// Paints the game state into the page's DOM: title, play, round-clear, paused
// and game-over screens, the ladder, the guess tiles, the timer and the
// on-screen keyboard. The engine owns the state; this file only shows it.

import { LOW_TIME_SECONDS, TOTAL_ROUNDS } from './config.js';
import { SCREEN_CLEAR, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './engine.js';

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function el(id) { return document.getElementById(id); }

function tileRow(word, opts = {}) {
  const row = document.createElement('div');
  row.className = 'tiles' + (opts.cls ? ` ${opts.cls}` : '');
  [...word].forEach((ch, i) => {
    const tile = document.createElement('span');
    tile.className = 'tile' + (opts.changedAt === i ? ' changed' : '') + (opts.goldenAt === i ? ' golden' : '');
    tile.textContent = ch.toUpperCase();
    row.appendChild(tile);
  });
  return row;
}

export function createRenderer(sound) {
  const screens = {
    [SCREEN_TITLE]: el('screen-title'),
    [SCREEN_PLAY]: el('screen-play'),
    [SCREEN_CLEAR]: el('screen-clear'),
    [SCREEN_PAUSED]: el('screen-paused'),
    [SCREEN_OVER]: el('screen-over'),
  };
  const status = el('status');
  let lastScreen = null;
  let lastFeedback = '';

  function showScreen(name) {
    if (name === lastScreen) return;
    lastScreen = name;
    for (const [key, node] of Object.entries(screens)) {
      node.classList.toggle('hidden', key !== name);
    }
  }

  function buildKeyboard(onKey) {
    const board = el('keyboard');
    board.innerHTML = '';
    KEY_ROWS.forEach((row, ri) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'key-row';
      if (ri === 2) {
        const enter = document.createElement('button');
        enter.className = 'key wide';
        enter.textContent = 'ENTER';
        enter.addEventListener('click', () => onKey('enter'));
        rowEl.appendChild(enter);
      }
      for (const ch of row) {
        const key = document.createElement('button');
        key.className = 'key';
        key.textContent = ch.toUpperCase();
        key.dataset.key = ch;
        key.addEventListener('click', () => onKey(ch));
        rowEl.appendChild(key);
      }
      if (ri === 2) {
        const back = document.createElement('button');
        back.className = 'key wide';
        back.textContent = '⌫';
        back.addEventListener('click', () => onKey('backspace'));
        rowEl.appendChild(back);
      }
      board.appendChild(rowEl);
    });
  }

  function drawTitle(game) {
    el('title-best').textContent = game.best > 0 ? `Best score: ${game.best}` : 'No best score yet — set one!';
  }

  function drawPlay(api, game) {
    const r = game.round;
    el('hud-round').textContent = `Round ${r.number} of ${TOTAL_ROUNDS} · ${r.label}`;
    el('hud-score').textContent = String(game.score);
    el('hud-best').textContent = String(game.best);
    const mult = r.streak >= 6 ? 3 : r.streak >= 3 ? 2 : 1;
    const combo = el('hud-combo');
    combo.textContent = r.streak > 0 ? `Combo x${mult} · ${r.streak} in a row` : 'Combo —';
    combo.classList.toggle('hot', mult > 1);

    const secs = Math.ceil(r.secondsLeft);
    const bar = el('timer-fill');
    bar.style.width = `${(r.secondsLeft / r.secondsTotal) * 100}%`;
    bar.classList.toggle('low', secs <= LOW_TIME_SECONDS);
    el('timer-text').textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    el('golden-letter').textContent = r.golden.toUpperCase();
    el('hint-count').textContent = `Hints used: ${r.hintsUsed}`;

    // The ladder: START on top, the rungs the player built, TARGET at the bottom.
    const ladder = el('ladder');
    ladder.innerHTML = '';
    const startRow = document.createElement('div');
    startRow.className = 'rung start';
    startRow.appendChild(tileRow(r.start, { cls: 'start-row' }));
    const startTag = document.createElement('span');
    startTag.className = 'rung-tag';
    startTag.textContent = 'START';
    startRow.appendChild(startTag);
    ladder.appendChild(startRow);
    for (const rung of r.rungs) {
      const row = document.createElement('div');
      row.className = 'rung';
      row.appendChild(tileRow(rung.word, { changedAt: rung.changedAt }));
      const tag = document.createElement('span');
      tag.className = 'rung-tag';
      tag.textContent = `+${rung.points}${rung.golden ? ' ★' : ''}`;
      row.appendChild(tag);
      ladder.appendChild(row);
    }
    const targetRow = document.createElement('div');
    targetRow.className = 'rung target';
    targetRow.appendChild(tileRow(r.target, { cls: 'target-row' }));
    const targetTag = document.createElement('span');
    targetTag.className = 'rung-tag';
    targetTag.textContent = 'TARGET';
    targetRow.appendChild(targetTag);
    ladder.appendChild(targetRow);
    ladder.scrollTop = ladder.scrollHeight;

    // The guess tiles: filled letters, then empty slots.
    const guessRow = el('guess-tiles');
    guessRow.innerHTML = '';
    for (let i = 0; i < r.length; i += 1) {
      const tile = document.createElement('span');
      tile.className = 'tile big' + (i < game.guess.length ? ' filled' : '');
      tile.textContent = (game.guess[i] ?? '').toUpperCase();
      guessRow.appendChild(tile);
    }
    guessRow.classList.remove('shake');

    // Feedback line under the tiles.
    const fb = el('feedback');
    fb.textContent = game.feedback.text;
    fb.className = `feedback ${game.feedback.kind}`;
    if (game.feedback.text !== lastFeedback) {
      status.textContent = game.feedback.text;
      if (game.feedback.kind === 'error') {
        // Restart the shake animation on the guess tiles.
        guessRow.classList.remove('shake');
        void guessRow.offsetWidth;
        guessRow.classList.add('shake');
      }
      lastFeedback = game.feedback.text;
    }

    // Golden letters in the on-screen keyboard glow.
    for (const key of document.querySelectorAll('#keyboard .key[data-key]')) {
      key.classList.toggle('golden-key', key.dataset.key === r.golden);
    }
  }

  function drawClear(game) {
    const r = game.round;
    el('clear-title').textContent = r.number >= TOTAL_ROUNDS ? 'Final round cleared!' : `Round ${r.number} cleared!`;
    el('clear-bonus').textContent = `+${r.clearBonus} points  ·  ${r.number >= TOTAL_ROUNDS ? 'that was the last ladder' : 'next ladder is ' + (r.number === 1 ? '5 letters' : '5 letters, faster clock')}`;
    el('clear-score').textContent = `Score: ${game.score}`;
  }

  function drawOver(game) {
    el('over-title').textContent = game.roundsCleared >= TOTAL_ROUNDS ? 'You climbed every ladder!' : "Time's up!";
    el('over-score').textContent = String(game.score);
    el('over-best').textContent = `Best: ${game.best}` + (game.newBest ? '  ★ NEW BEST!' : '');
    el('over-stats').textContent =
      `${game.roundsCleared} of ${TOTAL_ROUNDS} rounds cleared · ${game.totalRungs} rungs climbed · best combo ${game.bestStreak} in a row`;
    const recap = el('over-ladder');
    recap.innerHTML = '';
    const r = game.round;
    if (r) {
      // The final rung IS the target when the round was cleared: show it once.
      const words = [r.start, ...r.rungs.map(x => x.word)];
      if (words[words.length - 1] !== r.target) words.push(r.target);
      for (const w of words) recap.appendChild(tileRow(w, { cls: 'mini-row' }));
    }
  }

  return {
    buildKeyboard,
    draw(api, game) {
      showScreen(game.screen);
      if (game.screen === SCREEN_TITLE) drawTitle(game);
      else if (game.screen === SCREEN_PLAY) drawPlay(api, game);
      else if (game.screen === SCREEN_CLEAR) drawClear(game);
      else if (game.screen === SCREEN_OVER) drawOver(game);
      else if (game.screen === SCREEN_PAUSED) drawPlay(api, game);
    },
  };
}
