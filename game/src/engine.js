// Ladder Rush: the rules and the state, with no DOM in it.
// A round gives a START word and a TARGET word of the same length. The player
// types a word that changes exactly ONE letter of the word they are on and is
// a real word in the dictionary; that word becomes the next rung of the ladder.
// Reach the TARGET before the clock runs out to clear the round.
//
// The twist on the classic word ladder: every round has a golden letter —
// any rung that uses it pays a bonus — and valid rungs in a row build a combo
// multiplier, so the fastest, boldest climbers score the most.

import {
  CLEAR_HOLD_SECONDS, CLEAR_PER_SECOND, CLEAR_POINTS, GOLDEN_BONUS,
  HINT_COST, LOW_TIME_SECONDS, ROUNDS, RUNG_POINTS, TOTAL_ROUNDS, comboMultiplier,
} from './config.js';
import { LADDERS4, LADDERS5, WORDS4, WORDS5 } from './words.js';
import { createRandom, pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CLEAR = 'clear';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const DICT = new Set((`${WORDS4} ${WORDS5}`).split(' '));

/** How many letters two same-length words differ in. */
export function letterDiff(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
}

/** The shortest path from `from` to `to` through the dictionary, or null. */
export function shortestPath(from, to) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (let i = 0; i < cur.length; i += 1) {
      for (let c = 97; c <= 122; c += 1) {
        const ch = String.fromCharCode(c);
        if (ch === cur[i]) continue;
        const next = cur.slice(0, i) + ch + cur.slice(i + 1);
        if (!DICT.has(next) || prev.has(next)) continue;
        prev.set(next, cur);
        if (next === to) {
          const path = [to];
          let step = to;
          while (prev.get(step) !== null) { step = prev.get(step); path.unshift(step); }
          return path;
        }
        queue.push(next);
      }
    }
  }
  return null;
}

export function createGame(seed) {
  const random = createRandom(seed);
  // Ladder picks are shuffled once per game so no round repeats a ladder.
  const deck4 = [...LADDERS4];
  const deck5 = [...LADDERS5];
  for (let i = deck4.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck4[i], deck4[j]] = [deck4[j], deck4[i]];
  }
  for (let i = deck5.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck5[i], deck5[j]] = [deck5[j], deck5[i]];
  }

  const game = {
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    roundsCleared: 0,
    bestStreak: 0,
    totalRungs: 0,
    round: null, // the round in progress: { number, start, target, ... }
    guess: '',
    feedback: { kind: 'info', text: 'Type a word, then press Enter.' },
    lastRung: null, // { word, points, golden, changedAt } for the latest rung
    newBest: false,
  };

  function startRound(number) {
    const spec = ROUNDS[number - 1];
    const ladder = spec.length === 4 ? deck4[number - 1] : deck5[number - 2];
    const golden = ladder.t[Math.floor(random() * ladder.t.length)];
    game.round = {
      number,
      label: spec.label,
      length: spec.length,
      start: ladder.s,
      target: ladder.t,
      solution: ladder.path,
      golden,
      secondsLeft: spec.seconds,
      secondsTotal: spec.seconds,
      rungs: [],
      used: new Set([ladder.s]),
      streak: 0,
      hintsUsed: 0,
      clearBonus: 0,
      clearHold: 0,
    };
    game.guess = '';
    game.lastRung = null;
    game.feedback = { kind: 'info', text: `Climb from ${ladder.s.toUpperCase()} to ${ladder.t.toUpperCase()} — change one letter at a time.` };
  }

  function currentWord() {
    const r = game.round;
    return r.rungs.length === 0 ? r.start : r.rungs[r.rungs.length - 1].word;
  }

  function setFeedback(kind, text) {
    game.feedback = { kind, text };
  }

  function addScore(points) {
    game.score = Math.max(0, game.score + points);
  }

  function finishRound() {
    const r = game.round;
    const timeBonus = Math.ceil(r.secondsLeft) * CLEAR_PER_SECOND;
    r.clearBonus = CLEAR_POINTS + timeBonus;
    addScore(r.clearBonus);
    game.roundsCleared += 1;
    game.screen = SCREEN_CLEAR;
    r.clearHold = CLEAR_HOLD_SECONDS;
    game.guess = '';
    game.lastRung = null;
    setFeedback('ok', `Round clear! +${r.clearBonus} points (${CLEAR_POINTS} + ${timeBonus} time bonus).`);
  }

  function endGame() {
    game.screen = SCREEN_OVER;
    game.newBest = game.score > game.best;
    if (game.newBest) game.best = game.score;
  }

  return {
    game,
    currentWord,
    startGame() {
      game.score = 0;
      game.roundsCleared = 0;
      game.bestStreak = 0;
      game.totalRungs = 0;
      game.newBest = false;
      startRound(1);
      game.screen = SCREEN_PLAY;
    },
    toTitle() {
      game.screen = SCREEN_TITLE;
      game.round = null;
      game.guess = '';
    },
    /** Advance from the round-clear banner to the next round, or the end. */
    advance() {
      if (game.screen !== SCREEN_CLEAR) return;
      if (game.round.number >= TOTAL_ROUNDS) endGame();
      else {
        startRound(game.round.number + 1);
        game.screen = SCREEN_PLAY;
      }
    },
    pause() {
      if (game.screen === SCREEN_PLAY) {
        game.screen = SCREEN_PAUSED;
        setFeedback('info', 'Paused — press P or Resume to keep climbing.');
      }
    },
    resume() {
      if (game.screen === SCREEN_PAUSED) game.screen = SCREEN_PLAY;
    },
    addLetter(ch) {
      if (game.screen !== SCREEN_PLAY) return;
      const r = game.round;
      if (game.guess.length < r.length) game.guess += ch;
    },
    deleteLetter() {
      if (game.screen !== SCREEN_PLAY) return;
      game.guess = game.guess.slice(0, -1);
    },
    /** Pop the last rung off the ladder (the undo button). */
    undoRung() {
      if (game.screen !== SCREEN_PLAY) return false;
      const r = game.round;
      if (r.rungs.length === 0) {
        setFeedback('error', 'Nothing to undo yet — the ladder starts at ' + r.start.toUpperCase() + '.');
        return false;
      }
      const popped = r.rungs.pop();
      r.used.delete(popped.word);
      r.streak = 0;
      game.guess = '';
      setFeedback('info', `Took back ${popped.word.toUpperCase()}. Back on ${currentWord().toUpperCase()}.`);
      return true;
    },
    /** Reveal the next word on a shortest path to the target. Costs points. */
    useHint() {
      if (game.screen !== SCREEN_PLAY) return null;
      const r = game.round;
      const path = shortestPath(currentWord(), r.target);
      if (!path || path.length < 2) {
        setFeedback('error', 'No hint from here — undo a rung and try another way up.');
        return null;
      }
      const next = path[1];
      r.hintsUsed += 1;
      addScore(-HINT_COST);
      setFeedback('hint', `Hint (−${HINT_COST} pts): try ${next.toUpperCase()} next.`);
      return next;
    },
    submitGuess() {
      if (game.screen !== SCREEN_PLAY) return 'ignored';
      const r = game.round;
      const guess = game.guess.toLowerCase();
      const cur = currentWord();
      if (guess.length < r.length) {
        setFeedback('error', `Too short — ${r.length} letters. ${r.length - guess.length} more to go.`);
        return 'invalid';
      }
      if (guess === cur) {
        setFeedback('error', `That's the word you're on — change exactly ONE letter of ${cur.toUpperCase()}.`);
        return 'invalid';
      }
      if (r.used.has(guess)) {
        setFeedback('error', `${guess.toUpperCase()} is already a rung on this ladder.`);
        return 'invalid';
      }
      const diff = letterDiff(guess, cur);
      if (diff !== 1) {
        setFeedback('error', `${guess.toUpperCase()} changes ${diff} letters — change exactly ONE letter of ${cur.toUpperCase()}.`);
        return 'invalid';
      }
      if (!DICT.has(guess)) {
        setFeedback('error', `${guess.toUpperCase()} isn't in the dictionary — try another word.`);
        return 'invalid';
      }
      // A valid rung.
      r.streak += 1;
      game.bestStreak = Math.max(game.bestStreak, r.streak);
      game.totalRungs += 1;
      const mult = comboMultiplier(r.streak);
      let points = RUNG_POINTS * mult;
      const golden = guess.includes(r.golden);
      if (golden) points += GOLDEN_BONUS;
      addScore(points);
      let changedAt = -1;
      for (let i = 0; i < guess.length; i += 1) if (guess[i] !== cur[i]) changedAt = i;
      r.rungs.push({ word: guess, points, golden, changedAt });
      r.used.add(guess);
      game.lastRung = r.rungs[r.rungs.length - 1];
      game.guess = '';
      if (guess === r.target) {
        setFeedback('ok', `${guess.toUpperCase()}! You reached the top — ${points} pts for the last rung.`);
        finishRound();
        return 'clear';
      }
      const bits = [`${guess.toUpperCase()}! +${points} pts`];
      if (golden) bits.push(`golden letter ${r.golden.toUpperCase()}!`);
      if (mult > 1) bits.push(`combo x${mult}`);
      bits.push(`${r.target.toUpperCase()} is ${shortestPath(guess, r.target)?.length - 1 ?? '?'} rungs away.`);
      setFeedback('ok', bits.join(' · '));
      return 'valid';
    },
    /** Advance the clock; called once per frame while playing. */
    tick(dt) {
      const r = game.round;
      if (game.screen === SCREEN_PLAY && r) {
        const before = Math.ceil(r.secondsLeft);
        r.secondsLeft = Math.max(0, r.secondsLeft - dt);
        const after = Math.ceil(r.secondsLeft);
        if (after !== before && after <= LOW_TIME_SECONDS && after > 0) game.lowTick = true;
        if (r.secondsLeft <= 0) {
          game.guess = '';
          setFeedback('error', `Time! The ladder stopped at ${currentWord().toUpperCase()} — ${r.target.toUpperCase()} was the top.`);
          endGame();
        }
      } else if (game.screen === SCREEN_CLEAR && r) {
        r.clearHold -= dt;
        if (r.clearHold <= 0) this.advance();
      }
    },
  };
}
