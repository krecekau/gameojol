/**
 * ML-2099: Mini-MOBA ala MLBB yang bisa langsung dimainkan di dalam HP Driver saat menunggu orderan!
 * 1 Lane Push Battle: Hero kamu vs Hero AI + Minion + Turret + Base Nexus.
 */
export function createMobaMiniGame(canvas, onWin) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  let running = false;
  let rafId = null;
  let lastTs = 0;

  let game = null;
  const keys = new Set();

  function reset() {
    game = {
      over: false,
      result: '',
      waveTimer: 0.5,
      skillCd: 0,
      hero: { x: 46, y: H / 2, hp: 100, maxHp: 100, team: 'blue', atkCd: 0 },
      enemy: { x: W - 46, y: H / 2, hp: 100, maxHp: 100, team: 'red', atkCd: 0, respawn: 0 },
      blueBase: { x: 18, y: H / 2, hp: 180, maxHp: 180 },
      redBase: { x: W - 18, y: H / 2, hp: 180, maxHp: 180 },
      minions: [],
      shots: []
    };
  }
  reset();

  // Control buttons & canvas click to move/shoot
  let moveTarget = null;
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    moveTarget = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  });

  function spawnWave() {
    game.minions.push({ x: 34, y: H / 2 + (Math.random() - 0.5) * 18, hp: 28, team: 'blue', cd: 0 });
    game.minions.push({ x: W - 34, y: H / 2 + (Math.random() - 0.5) * 18, hp: 28, team: 'red', cd: 0 });
  }

  function fireSkill() {
    if (!game || game.over || game.skillCd > 0) return;
    game.skillCd = 3.2;
    const angle = Math.atan2(game.enemy.y - game.hero.y, game.enemy.x - game.hero.x);
    game.shots.push({
      x: game.hero.x,
      y: game.hero.y,
      vx: Math.cos(angle) * 195,
      vy: Math.sin(angle) * 195,
      team: 'blue',
      dmg: 26,
      r: 6
    });
  }

  function step(dt) {
    if (game.over) return;

    game.waveTimer -= dt;
    if (game.waveTimer <= 0) {
      spawnWave();
      game.waveTimer = 5.2;
    }
    if (game.skillCd > 0) game.skillCd = Math.max(0, game.skillCd - dt);

    // Move player hero toward pointer target or keyboard arrows
    let vx = 0, vy = 0;
    if (moveTarget) {
      const dx = moveTarget.x - game.hero.x;
      const dy = moveTarget.y - game.hero.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        vx = (dx / d) * 76;
        vy = (dy / d) * 76;
      } else {
        moveTarget = null;
      }
    }
    game.hero.x = Math.max(20, Math.min(W - 20, game.hero.x + vx * dt));
    game.hero.y = Math.max(24, Math.min(H - 24, game.hero.y + vy * dt));

    // Hero auto-attack nearest enemy
    game.hero.atkCd -= dt;
    if (game.hero.atkCd <= 0) {
      let target = null;
      let best = 78;
      if (game.enemy.respawn <= 0) {
        const d = Math.hypot(game.enemy.x - game.hero.x, game.enemy.y - game.hero.y);
        if (d < best) { best = d; target = game.enemy; }
      }
      for (const m of game.minions) {
        if (m.team !== 'red') continue;
        const d = Math.hypot(m.x - game.hero.x, m.y - game.hero.y);
        if (d < best) { best = d; target = m; }
      }
      const db = Math.hypot(game.redBase.x - game.hero.x, game.redBase.y - game.hero.y);
      if (db < best) target = game.redBase;

      if (target) {
        const ang = Math.atan2(target.y - game.hero.y, target.x - game.hero.x);
        game.shots.push({ x: game.hero.x, y: game.hero.y, vx: Math.cos(ang) * 165, vy: Math.sin(ang) * 165, team: 'blue', dmg: 12, r: 3.5 });
        game.hero.atkCd = 0.65;
      }
    }

    // Enemy Hero simple AI
    if (game.enemy.respawn > 0) {
      game.enemy.respawn -= dt;
      if (game.enemy.respawn <= 0) {
        game.enemy.x = W - 46;
        game.enemy.y = H / 2;
        game.enemy.hp = game.enemy.maxHp;
      }
    } else {
      const targetX = game.enemy.hp < 28 ? W - 36 : game.hero.x + 56;
      const dx = targetX - game.enemy.x;
      const dy = (game.hero.y - game.enemy.y) * 0.4;
      const d = Math.hypot(dx, dy) || 1;
      game.enemy.x = Math.max(40, Math.min(W - 22, game.enemy.x + (dx / d) * 42 * dt));
      game.enemy.y = Math.max(24, Math.min(H - 24, game.enemy.y + (dy / d) * 42 * dt));
      game.enemy.atkCd -= dt;
      if (game.enemy.atkCd <= 0 && Math.hypot(game.hero.x - game.enemy.x, game.hero.y - game.enemy.y) < 86) {
        const ang = Math.atan2(game.hero.y - game.enemy.y, game.hero.x - game.enemy.x);
        game.shots.push({ x: game.enemy.x, y: game.enemy.y, vx: Math.cos(ang) * 145, vy: Math.sin(ang) * 145, team: 'red', dmg: 8, r: 3.5 });
        game.enemy.atkCd = 1.05;
      }
    }

    // Minions march & fight
    for (const m of game.minions) {
      const dir = m.team === 'blue' ? 1 : -1;
      const foeBase = m.team === 'blue' ? game.redBase : game.blueBase;
      const foe = game.minions.find((o) => o.team !== m.team && Math.hypot(o.x - m.x, o.y - m.y) < 32);
      if (foe) {
        m.cd -= dt;
        if (m.cd <= 0) { foe.hp -= 6; m.cd = 0.8; }
      } else if (Math.hypot(foeBase.x - m.x, foeBase.y - m.y) < 28) {
        m.cd -= dt;
        if (m.cd <= 0) { foeBase.hp -= 5; m.cd = 0.9; }
      } else {
        m.x += dir * 28 * dt;
      }
    }

    // Projectiles
    for (let i = game.shots.length - 1; i >= 0; i--) {
      const s = game.shots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      let hit = false;
      if (s.team === 'blue') {
        if (game.enemy.respawn <= 0 && Math.hypot(s.x - game.enemy.x, s.y - game.enemy.y) < 12) {
          game.enemy.hp -= s.dmg; hit = true;
        } else if (Math.hypot(s.x - game.redBase.x, s.y - game.redBase.y) < 16) {
          game.redBase.hp -= s.dmg; hit = true;
        } else {
          const fm = game.minions.find((m) => m.team === 'red' && Math.hypot(s.x - m.x, s.y - m.y) < 9);
          if (fm) { fm.hp -= s.dmg; hit = true; }
        }
      } else {
        if (Math.hypot(s.x - game.hero.x, s.y - game.hero.y) < 12) {
          game.hero.hp -= s.dmg; hit = true;
        } else if (Math.hypot(s.x - game.blueBase.x, s.y - game.blueBase.y) < 16) {
          game.blueBase.hp -= s.dmg; hit = true;
        }
      }
      if (hit || s.x < 0 || s.x > W || s.y < 0 || s.y > H) {
        game.shots.splice(i, 1);
      }
    }

    game.minions = game.minions.filter((m) => m.hp > 0);
    if (game.enemy.hp <= 0 && game.enemy.respawn <= 0) {
      game.enemy.respawn = 6.0;
    }
    if (game.hero.hp <= 0) {
      game.hero.hp = game.hero.maxHp;
      game.hero.x = 42;
      game.hero.y = H / 2;
    }

    if (game.redBase.hp <= 0) {
      game.over = true;
      game.result = 'VICTORY! +Rp 15.000';
      onWin?.();
    } else if (game.blueBase.hp <= 0) {
      game.over = true;
      game.result = 'DEFEAT — Coba Lagi!';
    }
  }

  function draw() {
    // Dark cyber arena lane
    ctx.fillStyle = '#071420';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#0f2838';
    ctx.fillRect(0, H / 2 - 26, W, 52);
    ctx.strokeStyle = 'rgba(0,240,255,0.22)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const drawBar = (x, y, w, ratio, col) => {
      ctx.fillStyle = '#111';
      ctx.fillRect(x - w / 2, y, w, 4);
      ctx.fillStyle = col;
      ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 4);
    };

    // Bases
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.arc(game.blueBase.x, game.blueBase.y, 13, 0, Math.PI * 2); ctx.fill();
    drawBar(game.blueBase.x, game.blueBase.y - 20, 26, game.blueBase.hp / game.blueBase.maxHp, '#38bdf8');

    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(game.redBase.x, game.redBase.y, 13, 0, Math.PI * 2); ctx.fill();
    drawBar(game.redBase.x, game.redBase.y - 20, 26, game.redBase.hp / game.redBase.maxHp, '#f87171');

    // Minions
    for (const m of game.minions) {
      ctx.fillStyle = m.team === 'blue' ? '#7dd3fc' : '#fca5a5';
      ctx.beginPath(); ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // Heroes
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(game.hero.x, game.hero.y, 9, 0, Math.PI * 2); ctx.fill();
    drawBar(game.hero.x, game.hero.y - 16, 22, game.hero.hp / game.hero.maxHp, '#4ade80');

    if (game.enemy.respawn <= 0) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(game.enemy.x, game.enemy.y, 9, 0, Math.PI * 2); ctx.fill();
      drawBar(game.enemy.x, game.enemy.y - 16, 22, game.enemy.hp / game.enemy.maxHp, '#fb7185');
    }

    // Shots
    for (const s of game.shots) {
      ctx.fillStyle = s.team === 'blue' ? '#00f0ff' : '#fb7185';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    if (game.over) {
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#00f0ff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.result, W / 2, H / 2);
    }
  }

  function tick(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
  }

  return {
    start,
    stop,
    reset,
    fireSkill,
    getSkillCd: () => game.skillCd
  };
}
