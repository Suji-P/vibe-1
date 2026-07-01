function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, theme.skyTop);
  gradient.addColorStop(0.55, theme.skyMid);
  gradient.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (const star of stars) {
    ctx.globalAlpha = star.alpha * (0.8 + Math.sin(star.twinkle) * 0.2);
    ctx.fillStyle = theme.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  if (invulnTimer > 0 && Math.floor(lastTime / 70) % 2 === 0) return;

  const x = player.x;
  const y = player.y;
  const centerX = x + player.width / 2;
  const centerY = y + player.height / 2;

  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.moveTo(centerX, y);
  ctx.lineTo(x + player.width - 4, y + player.height);
  ctx.lineTo(centerX, y + player.height - 12);
  ctx.lineTo(x + 4, y + player.height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f6f8ff";
  ctx.fillRect(centerX - 4, y + 14, 8, 16);
  ctx.fillStyle = "#79ffb5";
  ctx.fillRect(x + 10, y + player.height - 7, 10, 6);
  ctx.fillRect(x + player.width - 20, y + player.height - 7, 10, 6);

  if (shieldCharge > 0 || shieldTimer > 0) {
    ctx.strokeStyle = "#79ffb5";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 30 + Math.sin(lastTime / 120) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemyShape(enemy) {
  const typeColors = {
    grunt: theme.accent,
    shooter: theme.enemyA,
    diver: theme.enemyB,
    tank: "#f6f8ff",
  };
  const core = typeColors[enemy.type] || theme.enemyA;
  const x = enemy.x;
  const y = enemy.y;
  const w = enemy.width;
  const h = enemy.height;

  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w, y + h * 0.7);
  ctx.lineTo(x + w * 0.8, y + h);
  ctx.lineTo(x + w * 0.5, y + h * 0.72);
  ctx.lineTo(x + w * 0.2, y + h);
  ctx.lineTo(x, y + h * 0.7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = enemy.type === "tank" ? theme.enemyA : "#05070d";
  ctx.fillRect(x + w * 0.26, y + h * 0.28, 5, 5);
  ctx.fillRect(x + w * 0.62, y + h * 0.28, 5, 5);

  if (enemy.type === "tank") {
    ctx.fillStyle = "#05070d";
    ctx.fillRect(x + 10, y + h - 8, w - 20, 4);
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    drawEnemyShape(enemy);
  }
}

function drawBoss() {
  if (!boss) return;

  const x = boss.x;
  const y = boss.y;
  const w = boss.width;
  const h = boss.height;

  ctx.fillStyle = boss.enraged ? "#ff5d78" : theme.enemyA;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w, y + h * 0.38);
  ctx.lineTo(x + w * 0.82, y + h);
  ctx.lineTo(x + w / 2, y + h * 0.72);
  ctx.lineTo(x + w * 0.18, y + h);
  ctx.lineTo(x, y + h * 0.38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#05070d";
  ctx.fillRect(x + w * 0.24, y + h * 0.33, 12, 8);
  ctx.fillRect(x + w * 0.66, y + h * 0.33, 12, 8);
  ctx.fillRect(x + w / 2 - 10, y + h * 0.52, 20, 8);

  ctx.fillStyle = "#79ffb5";
  ctx.fillRect(x + 14, y - 12, w - 28, 6);
  ctx.fillStyle = boss.enraged ? "#ff5d78" : "#ffd26d";
  ctx.fillRect(x + 14, y - 12, (w - 28) * clamp(boss.hp / boss.maxHp, 0, 1), 6);
}

function drawBullets() {
  for (const bullet of playerBullets) {
    ctx.fillStyle = bullet.color;
    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
  }

  for (const bullet of enemyBullets) {
    ctx.fillStyle = bullet.color;
    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
  }
}

function drawPowerups() {
  ctx.font = "bold 14px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const powerup of powerups) {
    const color = {
      weapon: theme.accent,
      rapid: "#ffd26d",
      shield: "#79ffb5",
      speed: "#49d9ff",
      life: "#ff5d78",
      bomb: "#f6f8ff",
      bonus: "#ffcf66",
    }[powerup.kind] || theme.accent;

    ctx.fillStyle = color;
    ctx.fillRect(powerup.x, powerup.y, powerup.width, powerup.height);
    ctx.fillStyle = "#05070d";
    ctx.fillText(POWERUP_LABELS[powerup.kind] || "?", powerup.x + powerup.width / 2, powerup.y + powerup.height / 2 + 0.5);
  }
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawHudText() {
  if (state === "playing") return;
}

function draw() {
  ctx.save();

  if (cameraShake > 0) {
    const amount = cameraShake * 10;
    ctx.translate(rand(-amount, amount), rand(-amount, amount));
  }

  drawBackground();
  drawBullets();
  drawPowerups();
  drawEnemies();
  drawBoss();
  drawPlayer();
  drawParticles();
  ctx.restore();
}
