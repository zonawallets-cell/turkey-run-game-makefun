// Keyboard + mouse input. Space / Up / W jumps, Down / S ducks, P pauses,
// R restarts, M mutes, Enter starts. A mouse click jumps too, and clicks the
// on-screen buttons on the title and end screens.
export function createInput(canvas, onAction) {
  const keys = { jump: false, duck: false };
  let jumpQueued = false;

  function pressJump() {
    jumpQueued = true;
    onAction('jump');
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const k = event.key;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      event.preventDefault();
      pressJump();
      keys.jump = true;
    } else if (k === 'ArrowDown' || k === 's' || k === 'S') {
      event.preventDefault();
      keys.duck = true;
      onAction('duck');
    } else if (k === 'p' || k === 'P') {
      onAction('pause');
    } else if (k === 'r' || k === 'R') {
      onAction('restart');
    } else if (k === 'm' || k === 'M') {
      onAction('mute');
    } else if (k === 'Enter') {
      onAction('enter');
    }
  }

  function onKeyUp(event) {
    const k = event.key;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') keys.jump = false;
    if (k === 'ArrowDown' || k === 's' || k === 'S') keys.duck = false;
  }

  function onPointer(event) {
    event.preventDefault();
    pressJump();
    onAction('click', { x: event.offsetX, y: event.offsetY });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    keys,
    takeJump() {
      const j = jumpQueued;
      jumpQueued = false;
      return j;
    },
  };
}
