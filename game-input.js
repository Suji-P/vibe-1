function loop(timestamp) {
  const dt = Math.min(0.033, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  update(dt);
  draw();
  updateHud();
  requestAnimationFrame(loop);
}

function handlePrimaryAction() {
  if (state === "stageclear") {
    continueStage();
    return;
  }

  startGame();
}

function bindHoldButton(button, code) {
  const press = (event) => {
    event.preventDefault();
    keys.add(code);
  };
  const release = (event) => {
    event.preventDefault();
    keys.delete(code);
  };

  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", "Enter", "ShiftLeft", "ShiftRight", "KeyX", "KeyA", "KeyD"].includes(event.code)) {
    event.preventDefault();
  }

  if (event.repeat) return;

  if (event.code === "Enter" && state !== "playing") {
    handlePrimaryAction();
    return;
  }

  if (event.code === "KeyX") {
    useBomb();
    return;
  }

  if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
    dash();
    return;
  }

  keys.add(event.code);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

startButton.addEventListener("click", handlePrimaryAction);
fireButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  keys.add("Space");
  firePlayer();
});
fireButton.addEventListener("pointerup", () => keys.delete("Space"));
fireButton.addEventListener("pointercancel", () => keys.delete("Space"));
fireButton.addEventListener("pointerleave", () => keys.delete("Space"));

bombButton.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  useBomb();
});

bindHoldButton(leftButton, "ArrowLeft");
bindHoldButton(rightButton, "ArrowRight");

setOverlay("Press Enter to start", "Start");
player = createPlayer();
createStars();
theme = themeForWave(wave);
spawnWave();
updateHud();
requestAnimationFrame(loop);
