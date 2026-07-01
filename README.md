# Galaga Upgrade

`Galaga Upgrade` is a browser-based canvas shooter inspired by classic arcade space games.
The player controls a ship, clears enemy formations, collects power-ups, and fights boss waves.

## Project Structure

- `index.html` - Entry point with the game screen, HUD, overlay, and mobile controls
- `game.js` - Game state, wave generation, collision handling, score tracking, and power-up logic
- `game-render.js` - Canvas rendering for the background, player, enemies, boss, bullets, and effects
- `game-input.js` - Keyboard and touch input bindings plus the game loop bootstrap
- `style.css` - Layout, HUD, canvas, overlay, and responsive styling

## How to Run

1. Open `index.html` in a browser.
2. Press `Enter` or click `Start` to begin.

No build step or dependency install is required.

## Controls

- `ArrowLeft` / `A` - Move left
- `ArrowRight` / `D` - Move right
- `Space` - Fire
- `Shift` - Dash
- `X` - Use bomb

On mobile, use the touch buttons at the bottom of the screen.

## Gameplay Notes

- The HUD shows score, wave, lives, combo, weapon level, shield, bombs, and bonus multiplier
- The HUD also shows the current stage out of 3
- Enemy formations become more aggressive as waves progress
- Every 5th wave is a boss wave
- The game ends after Stage 3 is cleared
- Power-ups can upgrade weapons, grant shields, increase speed, add lives, and restore bombs

## Files at a Glance

- `index.html` loads the three game scripts in order: `game.js`, `game-render.js`, `game-input.js`
- `game.js` initializes the game, spawns waves, and advances state
- `game-render.js` draws the entire scene on the canvas
- `game-input.js` starts the loop and wires controls to game actions
