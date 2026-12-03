// Keyboard and button input for Ladder Rush. The physical keyboard types the
// guess (letters, Backspace, Enter), H asks for a hint, U undoes a rung, P or
// Escape pauses; Space / Enter / click start the game, advance a cleared round
// and restart after game over. Buttons on screen do the same for mouse players.

export function createInput(api, sound) {
  const game = api.game;

  function confirm() {
    if (game.screen === 'title') { sound.click(); api.startGame(); }
    else if (game.screen === 'clear') { sound.click(); api.advance(); }
    else if (game.screen === 'over') { sound.click(); api.startGame(); }
    else if (game.screen === 'paused') { sound.click(); api.resume(); }
    else if (game.screen === 'play') {
      const result = api.submitGuess();
      if (result === 'valid' || result === 'clear') sound.good();
      else if (result === 'invalid') sound.bad();
      if (result === 'clear') sound.clear();
    }
  }

  function onKey(value) {
    if (value === 'enter') { confirm(); return; }
    if (value === 'backspace') {
      if (game.screen === 'play') { api.deleteLetter(); sound.click(); }
      return;
    }
    if (game.screen === 'play' && /^[a-z]$/.test(value)) {
      api.addLetter(value);
      sound.click();
    }
  }

  function onPhysicalKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'enter' || key === ' ') { event.preventDefault(); confirm(); return; }
    if (key === 'backspace') { event.preventDefault(); onKey('backspace'); return; }
    if (key === 'escape' || key === 'p') {
      if (game.screen === 'play') api.pause();
      else if (game.screen === 'paused') api.resume();
      return;
    }
    if (key === 'h') {
      if (game.screen === 'play') {
        const hint = api.useHint();
        if (hint) sound.click();
        else sound.bad();
      }
      return;
    }
    if (key === 'u') {
      if (game.screen === 'play') {
        if (api.undoRung()) sound.click();
        else sound.bad();
      }
      return;
    }
    if (/^[a-z]$/.test(key)) onKey(key);
  }

  document.addEventListener('keydown', onPhysicalKey);

  // Buttons wired by id in the page.
  const wire = (id, fn) => {
    const node = document.getElementById(id);
    if (node) node.addEventListener('click', fn);
  };
  wire('btn-start', () => { sound.click(); api.startGame(); });
  wire('btn-hint', () => { const hint = api.useHint(); if (hint) sound.click(); else sound.bad(); });
  wire('btn-undo', () => { if (api.undoRung()) sound.click(); else sound.bad(); });
  wire('btn-pause', () => api.pause());
  wire('btn-resume', () => { sound.click(); api.resume(); });
  wire('btn-quit', () => { sound.click(); api.toTitle(); });
  wire('btn-next', () => { sound.click(); api.advance(); });
  wire('btn-again', () => { sound.click(); api.startGame(); });
  wire('btn-title', () => { sound.click(); api.toTitle(); });
  wire('btn-sound', (event) => {
    const on = sound.toggle();
    event.currentTarget.textContent = on ? '🔊 Sound on' : '🔇 Sound off';
  });

  return { onKey };
}
