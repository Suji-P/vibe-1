const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const stageEl = document.getElementById("stage");
const waveEl = document.getElementById("wave");
const livesEl = document.getElementById("lives");
const comboEl = document.getElementById("combo");
const weaponEl = document.getElementById("weapon");
const shieldEl = document.getElementById("shield");
const bombsEl = document.getElementById("bombs");
const bonusEl = document.getElementById("bonus");
const overlay = document.getElementById("overlay");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");

const leftButton = document.getElementById("leftButton");
const rightButton = document.getElementById("rightButton");
const fireButton = document.getElementById("fireButton");
const bombButton = document.getElementById("bombButton");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const keys = new Set();
const STAGE_COUNT = 3;
const WAVE_PER_STAGE = 5;
const MAX_WAVE = STAGE_COUNT * WAVE_PER_STAGE;

const THEMES = [
  { skyTop: "#06101a", skyMid: "#0b1730", skyBottom: "#17101f", star: "#f4fbff", accent: "#49d9ff", enemyA: "#ff6b7f", enemyB: "#ffd26d" },
  { skyTop: "#120d08", skyMid: "#261312", skyBottom: "#32151a", star: "#fff4df", accent: "#ffd26d", enemyA: "#79ffb5", enemyB: "#ff8f5a" },
  { skyTop: "#07140f", skyMid: "#10251b", skyBottom: "#0f1e2b", star: "#eafff7", accent: "#79ffb5", enemyA: "#5dd7ff", enemyB: "#ffd26d" },
  { skyTop: "#0b1020", skyMid: "#12192f", skyBottom: "#1a1020", star: "#f8fbff", accent: "#ff5d78", enemyA: "#49d9ff", enemyB: "#ffcf66" },
];
const STAGE_THEMES = THEMES.slice(0, STAGE_COUNT);

const WEAPON_NAMES = ["LV1", "LV2", "LV3", "LV4"];
const POWERUP_LABELS = {
  weapon: "W",
  rapid: "R",
  shield: "S",
  speed: "V",
  life: "+",
  bomb: "B",
  bonus: "$",
};

let state = "ready";
let lastTime = 0;
let score = 0;
let wave = 1;
let lives = 3;
let comboCount = 0;
let comboTimer = 0;
let weaponLevel = 1;
let bombs = 1;
let fireCooldown = 0;
let bombCooldown = 0;
let dashCooldown = 0;
let rapidTimer = 0;
let shieldTimer = 0;
let shieldCharge = 0;
let speedTimer = 0;
let bonusTimer = 0;
let invulnTimer = 0;
let cameraShake = 0;
let waveDamageTaken = false;
let formationOffsetX = 0;
let formationOffsetY = 0;
let formationDirection = 1;
let theme = THEMES[0];

let player;
let playerBullets = [];
let enemyBullets = [];
let enemies = [];
let powerups = [];
let particles = [];
let stars = [];
let boss = null;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function themeForWave(currentWave) {
  const stageIndex = clamp(Math.floor((currentWave - 1) / WAVE_PER_STAGE), 0, STAGE_THEMES.length - 1);
  return STAGE_THEMES[stageIndex];
}

function stageForWave(currentWave) {
  return clamp(Math.floor((currentWave - 1) / WAVE_PER_STAGE) + 1, 1, STAGE_COUNT);
}

function bonusMultiplier() {
  return bonusTimer > 0 ? 1.5 : 1.0;
}

function createPlayer() {
  return {
    x: WIDTH / 2 - 24,
    y: HEIGHT - 88,
    width: 48,
    height: 44,
    speed: 430,
    facing: 0,
  };
}

function createStars() {
  stars = Array.from({ length: 110 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    size: rand(0.8, 2.2),
    speed: rand(20, 80),
    alpha: rand(0.25, 0.85),
    twinkle: rand(0, Math.PI * 2),
  }));
}

function updateHud() {
  scoreEl.textContent = String(score);
  stageEl.textContent = `${stageForWave(wave)} / ${STAGE_COUNT}`;
  waveEl.textContent = String(wave);
  livesEl.textContent = String(lives);
  comboEl.textContent = comboCount > 0 ? `${comboCount}x` : "0x";
  weaponEl.textContent = WEAPON_NAMES[weaponLevel - 1];
  shieldEl.textContent = shieldCharge > 0 || shieldTimer > 0 ? "ON" : "OFF";
  bombsEl.textContent = String(bombs);
  bonusEl.textContent = `x${bonusMultiplier().toFixed(1)}`;
}

function setOverlay(message, buttonText = "Start") {
  overlayText.textContent = message;
  startButton.textContent = buttonText;
}

function enterPlayingState() {
  state = "playing";
  overlay.classList.add("hidden");
}

function resetGame() {
  score = 0;
  wave = 1;
  lives = 3;
  comboCount = 0;
  comboTimer = 0;
  weaponLevel = 1;
  bombs = 1;
  fireCooldown = 0;
  bombCooldown = 0;
  dashCooldown = 0;
  rapidTimer = 0;
  shieldTimer = 0;
  shieldCharge = 0;
  speedTimer = 0;
  bonusTimer = 0;
  invulnTimer = 0;
  cameraShake = 0;
  waveDamageTaken = false;
  player = createPlayer();
  playerBullets = [];
  enemyBullets = [];
  enemies = [];
  powerups = [];
  particles = [];
  boss = null;
  formationOffsetX = 0;
  formationOffsetY = 0;
  formationDirection = 1;
  theme = themeForWave(wave);
  createStars();
  spawnWave();
  updateHud();
}

function startGame() {
  resetGame();
  enterPlayingState();
}

function endGame(reason) {
  state = "gameover";
  setOverlay(`${reason} Final score ${score}.`, "Restart");
  overlay.classList.remove("hidden");
}

function showStageClear() {
  const currentStage = stageForWave(wave);
  if (wave >= MAX_WAVE) {
    state = "gameclear";
    setOverlay(`Stage ${currentStage} cleared. You finished all ${STAGE_COUNT} stages. Final score ${score}.`, "Restart");
  } else {
    state = "stageclear";
    setOverlay(`Stage ${currentStage} cleared. Press Enter for Stage ${currentStage + 1}.`, "Continue");
  }
  overlay.classList.remove("hidden");
}

function nextWave() {
  wave += 1;
  waveDamageTaken = false;
  comboTimer = Math.max(comboTimer, 0.75);
  theme = themeForWave(wave);
  spawnWave();
  updateHud();
}

function continueStage() {
  if (state !== "stageclear") return;

  nextWave();
  enterPlayingState();
}

function spawnWave() {
  playerBullets = [];
  enemyBullets = [];
  powerups = [];
  enemies = [];
  boss = null;
  formationOffsetX = 0;
  formationOffsetY = 0;
  formationDirection = 1;

  if (wave % 5 === 0) {
    spawnBossWave();
  } else {
    spawnRegularWave();
  }
}

function spawnRegularWave() {
  const rows = Math.min(3 + Math.floor((wave - 1) / 2), 6);
  const cols = 8;
  const gapX = 64;
  const gapY = 46;
  const startX = (WIDTH - (cols - 1) * gapX) / 2 - 26;
  const startY = 88;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const isTank = wave >= 4 && row === 0 && col % 3 === 0;
      const type =
        isTank
          ? "tank"
          : row === rows - 1
            ? "grunt"
            : row % 2 === 0
              ? "diver"
              : "shooter";

      const homeX = startX + col * gapX;
      const homeY = startY + row * gapY;
      enemies.push(createEnemy(type, homeX, homeY, row));
    }
  }
}

function spawnBossWave() {
  boss = {
    x: WIDTH / 2 - 76,
    y: 72,
    width: 152,
    height: 92,
    hp: 28 + wave * 5,
    maxHp: 28 + wave * 5,
    vx: 112 + wave * 4,
    phase: rand(0, Math.PI * 2),
    fireTimer: 0.8,
    burstTimer: 0,
    enraged: false,
  };
}

function createEnemy(type, homeX, homeY, row) {
  const stats = {
    grunt: { hp: 1, value: 90, fireMin: 1.8, fireMax: 3.5, diveChance: 0.06, fireChance: 0.12 },
    shooter: { hp: 1, value: 125, fireMin: 1.1, fireMax: 2.2, diveChance: 0.04, fireChance: 0.24 },
    diver: { hp: 1, value: 145, fireMin: 1.6, fireMax: 2.8, diveChance: 0.12, fireChance: 0.16 },
    tank: { hp: 2 + Math.floor(wave / 4), value: 220, fireMin: 0.9, fireMax: 1.7, diveChance: 0.01, fireChance: 0.36 },
  }[type];

  return {
    type,
    homeX,
    homeY,
    x: homeX,
    y: homeY,
    width: type === "tank" ? 48 : 40,
    height: type === "tank" ? 34 : 30,
    row,
    hp: stats.hp,
    value: stats.value,
    fireMin: stats.fireMin,
    fireMax: stats.fireMax,
    diveChance: stats.diveChance,
    fireChance: stats.fireChance,
    fireTimer: rand(stats.fireMin, stats.fireMax),
    mode: "formation",
    vx: 0,
    vy: 0,
    phase: rand(0, Math.PI * 2),
    wobble: rand(0, Math.PI * 2),
  };
}

function spawnPlayerBullets() {
  const x = player.x + player.width / 2;
  const y = player.y - 4;
  const speed = weaponLevel === 4 ? 720 : 660;

  if (weaponLevel === 1) {
    playerBullets.push(createBullet(x - 2, y, 4, 14, 0, -speed, 1, "#79ffb5"));
    return;
  }

  if (weaponLevel === 2) {
    playerBullets.push(createBullet(x - 10, y, 4, 14, -18, -speed, 1, "#79ffb5"));
    playerBullets.push(createBullet(x + 6, y, 4, 14, 18, -speed, 1, "#79ffb5"));
    return;
  }

  if (weaponLevel === 3) {
    playerBullets.push(createBullet(x - 2, y, 4, 14, -120, -620, 1, "#49d9ff"));
    playerBullets.push(createBullet(x - 2, y, 4, 14, 0, -speed, 1, "#79ffb5"));
    playerBullets.push(createBullet(x - 2, y, 4, 14, 120, -620, 1, "#ffd26d"));
    return;
  }

  playerBullets.push(createBullet(x - 2, y, 5, 16, -150, -690, 1, "#49d9ff"));
  playerBullets.push(createBullet(x - 2, y, 5, 16, -50, -speed, 1, "#79ffb5"));
  playerBullets.push(createBullet(x - 2, y, 5, 16, 50, -speed, 1, "#ffd26d"));
  playerBullets.push(createBullet(x - 2, y, 5, 16, 150, -690, 1, "#ff5d78"));
}

function createBullet(x, y, width, height, vx, vy, damage, color, owner = "player") {
  return { x, y, width, height, vx, vy, damage, color, owner };
}

function firePlayer() {
  if (state !== "playing" || fireCooldown > 0) return;
  spawnPlayerBullets();
  const delay = weaponLevel === 4 ? 0.08 : weaponLevel === 3 ? 0.12 : weaponLevel === 2 ? 0.16 : 0.2;
  fireCooldown = rapidTimer > 0 ? delay * 0.55 : delay;
}

function useBomb() {
  if (state !== "playing" || bombs <= 0 || bombCooldown > 0) return;

  bombs -= 1;
  bombCooldown = 1.1;
  cameraShake = Math.max(cameraShake, 0.42);
  enemyBullets = [];
  addExplosion(player.x + player.width / 2, player.y + player.height / 2, "#ffd26d", 42, 4.4);

  for (const enemy of enemies) {
    enemy.hp -= 3;
    addExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#ffd26d", 4, 1.8);
  }

  if (boss) {
    boss.hp -= 10;
    addExplosion(boss.x + boss.width / 2, boss.y + boss.height / 2, "#ff5d78", 12, 2.4);
  }

  removeDeadEnemies();
  updateHud();
}

function dash() {
  if (state !== "playing" || dashCooldown > 0) return;

  const move = getMoveAxis();
  if (move === 0) return;

  player.x = clamp(player.x + move * 128, 18, WIDTH - player.width - 18);
  player.facing = move;
  invulnTimer = Math.max(invulnTimer, 0.34);
  dashCooldown = 1.1;
  cameraShake = Math.max(cameraShake, 0.12);
  addExplosion(player.x + player.width / 2, player.y + player.height / 2, theme.accent, 8, 1.5);
}

function choosePowerupKind(enemy, isBossKill = false) {
  if (isBossKill) {
    return pick(["weapon", "rapid", "shield", "speed", "bomb", "bonus"]);
  }

  const pool = ["weapon", "rapid", "shield", "speed", "bomb", "bonus"];
  if (lives < 4) pool.push("life");
  if (enemy.type === "tank") pool.push("shield", "bomb");
  if (enemy.type === "diver") pool.push("speed", "rapid");
  return pick(pool);
}

function spawnPowerup(x, y, kind) {
  powerups.push({
    x,
    y,
    width: 20,
    height: 20,
    kind,
    speed: rand(100, 150),
    wobble: rand(0, Math.PI * 2),
  });
}

function applyPowerup(kind) {
  switch (kind) {
    case "weapon":
      weaponLevel = Math.min(4, weaponLevel + 1);
      fireCooldown = 0;
      break;
    case "rapid":
      rapidTimer = Math.max(rapidTimer, 9);
      break;
    case "shield":
      shieldCharge = 1;
      shieldTimer = Math.max(shieldTimer, 12);
      break;
    case "speed":
      speedTimer = Math.max(speedTimer, 9);
      break;
    case "life":
      lives = Math.min(5, lives + 1);
      break;
    case "bomb":
      bombs = Math.min(3, bombs + 1);
      break;
    case "bonus":
      bonusTimer = Math.max(bonusTimer, 10);
      break;
    default:
      break;
  }

  addExplosion(player.x + player.width / 2, player.y + player.height / 2, theme.accent, 10, 1.5);
  updateHud();
}

function addExplosion(x, y, color, count = 16, spread = 3) {
  for (let i = 0; i < count; i += 1) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(60, 170) * spread;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: rand(0.2, 0.55),
      maxLife: 0.55,
      size: rand(1.5, 3.8),
      color,
    });
  }
}

function awardKill(points, sourceX, sourceY, enemy, isBossKill = false) {
  const comboBonus = 1 + Math.floor((comboCount + 1) / 5);
  const totalMultiplier = comboBonus * bonusMultiplier();
  score += Math.round(points * totalMultiplier);
  comboCount += 1;
  comboTimer = 2.0;
  cameraShake = Math.max(cameraShake, 0.08);
  addExplosion(sourceX, sourceY, isBossKill ? "#ff5d78" : theme.enemyA, isBossKill ? 28 : 14, isBossKill ? 3.4 : 2.2);

  const dropChance = isBossKill ? 1 : enemy.type === "tank" ? 0.36 : 0.18;
  if (Math.random() < dropChance) {
    spawnPowerup(sourceX, sourceY, choosePowerupKind(enemy, isBossKill));
  }

  if (isBossKill) {
    spawnPowerup(sourceX - 24, sourceY, "weapon");
    spawnPowerup(sourceX + 24, sourceY, "bomb");
  }

  updateHud();
}

function hitPlayer() {
  if (invulnTimer > 0) return;

  if (shieldCharge > 0) {
    shieldCharge -= 1;
    if (shieldCharge <= 0) shieldTimer = 0;
    invulnTimer = 0.7;
    cameraShake = Math.max(cameraShake, 0.16);
    addExplosion(player.x + player.width / 2, player.y + player.height / 2, "#49d9ff", 18, 2.0);
    updateHud();
    return;
  }

  lives -= 1;
  waveDamageTaken = true;
  comboCount = 0;
  comboTimer = 0;
  invulnTimer = 1.6;
  cameraShake = Math.max(cameraShake, 0.24);
  addExplosion(player.x + player.width / 2, player.y + player.height / 2, "#49d9ff", 24, 2.8);
  updateHud();

  if (lives <= 0) {
    endGame("Game over.");
  }
}

function getMoveAxis() {
  let move = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) move -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) move += 1;
  return move;
}

function updatePlayer(dt) {
  const move = getMoveAxis();
  const speedBoost = speedTimer > 0 ? 1.35 : 1;
  player.speed = 430 * speedBoost;
  player.facing = move !== 0 ? move : player.facing;
  player.x = clamp(player.x + move * player.speed * dt, 18, WIDTH - player.width - 18);

  if (keys.has("Space")) {
    firePlayer();
  }

  fireCooldown = Math.max(0, fireCooldown - dt);
  bombCooldown = Math.max(0, bombCooldown - dt);
  dashCooldown = Math.max(0, dashCooldown - dt);
  rapidTimer = Math.max(0, rapidTimer - dt);
  shieldTimer = Math.max(0, shieldTimer - dt);
  speedTimer = Math.max(0, speedTimer - dt);
  bonusTimer = Math.max(0, bonusTimer - dt);
  invulnTimer = Math.max(0, invulnTimer - dt);

  if (shieldTimer <= 0) {
    shieldCharge = 0;
  }

  comboTimer = Math.max(0, comboTimer - dt);
  if (comboTimer <= 0 && comboCount > 0) {
    comboCount = 0;
  }

  if (comboTimer <= 0 && comboCount === 0) {
    comboTimer = 0;
  }
}

function updateStars(dt) {
  for (const star of stars) {
    star.twinkle += dt * 2;
    star.y += star.speed * dt * (1 + wave * 0.02);
    if (star.y > HEIGHT + 4) {
      star.x = Math.random() * WIDTH;
      star.y = -4;
      star.speed = rand(20, 80);
    }
  }
}

function updateParticles(dt) {
  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 90 * dt;
    particle.life -= dt;
  }

  particles = particles.filter((particle) => particle.life > 0);
}

function updateBullets(dt) {
  for (const bullet of playerBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }

  for (const bullet of enemyBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }

  playerBullets = playerBullets.filter((bullet) => bullet.y + bullet.height > -20 && bullet.x > -40 && bullet.x < WIDTH + 40);
  enemyBullets = enemyBullets.filter((bullet) => bullet.y < HEIGHT + 40 && bullet.x > -40 && bullet.x < WIDTH + 40);
}

function updatePowerups(dt) {
  for (const powerup of powerups) {
    powerup.y += powerup.speed * dt;
    powerup.wobble += dt * 4;
    powerup.x += Math.sin(powerup.wobble) * 18 * dt;
  }

  powerups = powerups.filter((powerup) => powerup.y < HEIGHT + 30);
}

function launchDive(enemy) {
  enemy.mode = "dive";
  const aim = player.x + player.width / 2 - (enemy.x + enemy.width / 2);
  enemy.vx = clamp(aim * 0.8, -210, 210);
  enemy.vy = 160 + wave * 12;
  enemy.phase = rand(0, Math.PI * 2);
}

function fireEnemyBullet(x, y, angle, speed, color = "#ff5d78", damage = 1) {
  enemyBullets.push(
    createBullet(
      x,
      y,
      6,
      16,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      damage,
      color,
      "enemy",
    ),
  );
}

function updateRegularEnemies(dt) {
  const speed = 36 + wave * 7;
  const drop = 24 + wave * 0.5;
  const leftBound = 18;
  const rightBound = WIDTH - 18;

  formationOffsetX += formationDirection * speed * dt;

  let minX = Infinity;
  let maxX = -Infinity;
  for (const enemy of enemies) {
    if (enemy.mode !== "formation") continue;
    const x = enemy.homeX + formationOffsetX;
    const width = enemy.width;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x + width);
  }

  if (minX !== Infinity && (minX < leftBound || maxX > rightBound)) {
    formationDirection *= -1;
    formationOffsetY += drop;
  }

  for (const enemy of enemies) {
    if (enemy.mode === "formation") {
      enemy.x = enemy.homeX + formationOffsetX;
      enemy.y = enemy.homeY + formationOffsetY + Math.sin(enemy.phase + wave * 0.6) * (enemy.type === "tank" ? 2 : 4);
      enemy.phase += dt * (enemy.type === "tank" ? 1.6 : 2.6);

      if (enemy.type !== "tank" && Math.random() < enemy.diveChance * dt) {
        launchDive(enemy);
      }
    } else {
      enemy.phase += dt * 6;
      enemy.x += enemy.vx * dt + Math.sin(enemy.phase) * 24 * dt;
      enemy.y += enemy.vy * dt;
      if (enemy.y > HEIGHT + 40) {
        enemy.hp = 0;
      }
    }

    if (enemy.mode === "formation") {
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0) {
        if (Math.random() < enemy.fireChance) {
          const originX = enemy.x + enemy.width / 2;
          const originY = enemy.y + enemy.height;
          const angle = Math.atan2(player.y - originY, player.x + player.width / 2 - originX) + rand(-0.18, 0.18);
          fireEnemyBullet(originX - 3, originY, angle, 230 + wave * 11, enemy.type === "shooter" ? "#ffd26d" : "#ff5d78");
        }
        enemy.fireTimer = rand(enemy.fireMin, enemy.fireMax) * (1 - Math.min(0.35, wave * 0.03));
      }
    } else if (enemy.mode === "dive") {
      if (Math.random() < 0.02) {
        const originX = enemy.x + enemy.width / 2;
        const originY = enemy.y + enemy.height / 2;
        const angle = Math.atan2(player.y - originY, player.x + player.width / 2 - originX);
        fireEnemyBullet(originX, originY, angle, 255 + wave * 9, "#ff5d78");
      }
    }
  }

  enemies = enemies.filter((enemy) => enemy.hp > 0);

  for (const enemy of enemies) {
    if (rectsOverlap(enemy, player)) {
      enemy.hp = 0;
      hitPlayer();
    }
  }

  enemies = enemies.filter((enemy) => enemy.hp > 0);

  if (minX !== Infinity && formationOffsetY + 88 > player.y - 20) {
    endGame("Invaded.");
  }
}

function updateBoss(dt) {
  if (!boss) return;

  boss.phase += dt * 2.3;
  boss.x += boss.vx * dt;
  boss.y = 70 + Math.sin(boss.phase) * 18;

  if (boss.x < 18) {
    boss.x = 18;
    boss.vx *= -1;
  } else if (boss.x + boss.width > WIDTH - 18) {
    boss.x = WIDTH - 18 - boss.width;
    boss.vx *= -1;
  }

  boss.enraged = boss.hp <= boss.maxHp * 0.5;
  boss.fireTimer -= dt;
  if (boss.fireTimer <= 0) {
    const originX = boss.x + boss.width / 2;
    const originY = boss.y + boss.height;
    const speed = boss.enraged ? 290 : 250;
    fireEnemyBullet(originX - 42, originY, Math.atan2(player.y - originY, player.x + player.width / 2 - (originX - 42)) - 0.1, speed, "#ff5d78");
    fireEnemyBullet(originX, originY, Math.atan2(player.y - originY, player.x + player.width / 2 - originX), speed + 20, "#ffd26d");
    fireEnemyBullet(originX + 42, originY, Math.atan2(player.y - originY, player.x + player.width / 2 - (originX + 42)) + 0.1, speed, "#49d9ff");
    boss.fireTimer = boss.enraged ? 0.5 : 0.82;
  }

  if (rectsOverlap(boss, player)) {
    hitPlayer();
  }
}

function removeDeadEnemies() {
  enemies = enemies.filter((enemy) => {
    if (enemy.hp > 0) return true;
    awardKill(enemy.value, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy);
    return false;
  });

  if (boss && boss.hp <= 0) {
    const centerX = boss.x + boss.width / 2;
    const centerY = boss.y + boss.height / 2;
    awardKill(boss.maxHp * 20, centerX, centerY, { type: "boss" }, true);
    boss = null;
  }
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function handleCollisions() {
  for (let i = playerBullets.length - 1; i >= 0; i -= 1) {
    const bullet = playerBullets[i];
    let hitSomething = false;

    if (boss && rectsOverlap(bullet, boss)) {
      boss.hp -= bullet.damage;
      hitSomething = true;
      addExplosion(bullet.x, bullet.y, "#ffd26d", 3, 0.9);
      if (boss.hp <= 0) cameraShake = Math.max(cameraShake, 0.3);
    }

    for (let j = enemies.length - 1; j >= 0; j -= 1) {
      const enemy = enemies[j];
      if (!rectsOverlap(bullet, enemy)) continue;

      enemy.hp -= bullet.damage;
      hitSomething = true;
      addExplosion(bullet.x, bullet.y, enemy.type === "tank" ? "#ffd26d" : theme.enemyA, 4, 1);
      break;
    }

    if (hitSomething && bullet.owner === "player") {
      playerBullets.splice(i, 1);
    }
  }

  for (let i = enemyBullets.length - 1; i >= 0; i -= 1) {
    const bullet = enemyBullets[i];
    if (rectsOverlap(bullet, player)) {
      enemyBullets.splice(i, 1);
      hitPlayer();
    }
  }

  for (let i = powerups.length - 1; i >= 0; i -= 1) {
    const powerup = powerups[i];
    if (rectsOverlap(powerup, player)) {
      powerups.splice(i, 1);
      applyPowerup(powerup.kind);
    }
  }
}

function advanceWaveIfNeeded() {
  if (enemies.length === 0 && !boss) {
    if (!waveDamageTaken) {
      score += Math.round(500 + wave * 180);
      addExplosion(WIDTH / 2, HEIGHT / 2, theme.accent, 18, 1.8);
    }
    score += Math.round((wave * 120) * bonusMultiplier());
    comboTimer = Math.max(comboTimer, 1);
    updateHud();
    if (wave >= MAX_WAVE) {
      showStageClear();
      return;
    }

    if (wave % WAVE_PER_STAGE === 0) {
      showStageClear();
      return;
    }

    nextWave();
  }
}

function update(dt) {
  updateStars(dt);
  updateParticles(dt);

  if (state !== "playing") {
    return;
  }

  updatePlayer(dt);
  updateBullets(dt);
  updatePowerups(dt);
  updateRegularEnemies(dt);
  updateBoss(dt);
  handleCollisions();
  removeDeadEnemies();
  advanceWaveIfNeeded();

  cameraShake = Math.max(0, cameraShake - dt * 1.4);
}
