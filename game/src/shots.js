// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh game with the seeded ladders, so the frame is what
// a short game really looks like and the same seed always gives the same frame.
// start: the title screen with the how-to-play panel.
// play: mid-round one, two rungs climbed, a third word half typed, 58 s left.
// end: a whole game played to the end through the solution paths, on the
// game-over screen with the final score.

import { SCREEN_OVER, SCREEN_PLAY } from './engine.js';

function submitWord(api, word) {
  api.game.guess = word;
  return api.submitGuess();
}

export function stageShot(name, api) {
  const game = api.game;
  if (name === 'play') {
    api.startGame();
    const path = game.round.solution;
    submitWord(api, path[1]);
    submitWord(api, path[2]);
    // A third word half typed, and most of the round still on the clock.
    game.guess = path[3].slice(0, 3);
    game.round.secondsLeft = 58;
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    game.best = 120; // a previous best, so this run sets a new one
    api.startGame();
    while (game.screen !== SCREEN_OVER) {
      if (game.screen === SCREEN_PLAY) {
        const path = game.round.solution;
        const current = api.currentWord();
        const at = path.indexOf(current);
        submitWord(api, path[at + 1]);
      } else {
        api.advance();
      }
    }
    return SCREEN_OVER;
  }
  return 'title';
}
