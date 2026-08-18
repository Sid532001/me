/* ============================================================
   SIDHANT'S BUILD ZONE — gamification.js
   7 Mechanics: Sound · Levels · Quests · Relics ·
                Boss Battle · Terminal · Live Ops
   ============================================================ */

'use strict';

/* ============================================================
   0. GLOBAL GAME STATE
   ============================================================ */
window.GAME = {
  xp: 0,
  level: 0,
  soundEnabled: false,
  audioCtx: null,
  quests: {},
  relics: new Set(),
  bossActive: false,
  bossHP: 200,
  playerHP: 100,
  bossInterval: null,
  bossTimer: null,
  bossSeconds: 90,
};

const LEVEL_DEFS = [
  { level: 1, minXP: 0,  title: 'ROOKIE',            color: '#737B94' },
  { level: 2, minXP: 25, title: 'APPRENTICE BUILDER', color: '#FF9340' },
  { level: 3, minXP: 55, title: 'ENGINEER',           color: '#4EA8FF' },
  { level: 4, minXP: 85, title: 'SYSTEMS ARCHITECT',  color: '#C084FC' },
  { level: 5, minXP: 120,title: 'MASTER BUILDER',     color: '#FFD700' },
];

/* ============================================================
   1. SOUND ENGINE — Web Audio API
   ============================================================ */
function getAudioCtx() {
  if (!GAME.audioCtx) {
    GAME.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return GAME.audioCtx;
}

function playTone(freq, dur, type = 'sine', vol = 0.25, delay = 0) {
  if (!GAME.soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + dur);
  } catch(e) {}
}

function playAchievementJingle() {
  [523, 659, 784, 1047].forEach((f, i) => playTone(f, 0.15, 'sine', 0.25, i * 0.1));
}

function playLevelUpFanfare() {
  [392, 523, 659, 784, 1047].forEach((f, i) => playTone(f, 0.2, 'triangle', 0.3, i * 0.1));
  setTimeout(() => playTone(1047, 0.5, 'sine', 0.35), 600);
}

function playClickSound() {
  playTone(800, 0.05, 'square', 0.1);
}

function playBossHit() {
  playTone(150, 0.1, 'sawtooth', 0.3);
  setTimeout(() => playTone(100, 0.15, 'sawtooth', 0.2), 80);
}

function playBossDefeat() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => playTone(f, 0.3, 'sine', 0.35, i * 0.12));
}

function playBossAttack() {
  playTone(200, 0.08, 'square', 0.2);
  setTimeout(() => playTone(150, 0.12, 'square', 0.18), 60);
}

function playQuestComplete() {
  [659, 784, 1047, 784, 1047].forEach((f, i) => playTone(f, 0.18, 'sine', 0.3, i * 0.1));
}

function initSoundToggle() {
  const btn = document.getElementById('sound-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    GAME.soundEnabled = !GAME.soundEnabled;
    btn.textContent = GAME.soundEnabled ? '🔊' : '🔇';
    btn.title = GAME.soundEnabled ? 'Sound ON — click to mute' : 'Sound OFF — click to enable';
    if (GAME.soundEnabled) {
      getAudioCtx(); // warm up
      playTone(440, 0.1);
    }
  });
}

/* ============================================================
   2. LEVEL SYSTEM
   ============================================================ */
function getCurrentLevel(xp) {
  let lvl = LEVEL_DEFS[0];
  for (const def of LEVEL_DEFS) {
    if (xp >= def.minXP) lvl = def;
    else break;
  }
  return lvl;
}

function awardXP(amount, source) {
  const oldLevel = getCurrentLevel(GAME.xp);
  GAME.xp += amount;
  const newLevel = getCurrentLevel(GAME.xp);

  // Update HUD level display
  updateLevelHUD();

  // Level up!
  if (newLevel.level > oldLevel.level) {
    triggerLevelUp(newLevel);
  }
}

function updateLevelHUD() {
  const lvl = getCurrentLevel(GAME.xp);
  const next = LEVEL_DEFS.find(d => d.minXP > GAME.xp);

  const titleEl = document.getElementById('hud-level-title');
  const levelEl = document.getElementById('hud-level-num');
  const xpBarEl = document.getElementById('hud-level-xp-fill');

  if (titleEl) { titleEl.textContent = lvl.title; titleEl.style.color = lvl.color; }
  if (levelEl) levelEl.textContent = 'LVL ' + lvl.level;

  if (xpBarEl && next) {
    const pct = ((GAME.xp - lvl.minXP) / (next.minXP - lvl.minXP)) * 100;
    xpBarEl.style.width = Math.min(pct, 100) + '%';
    xpBarEl.style.background = `linear-gradient(90deg, ${lvl.color}, #fff)`;
  } else if (xpBarEl) {
    xpBarEl.style.width = '100%';
  }
}

function triggerLevelUp(lvl) {
  playLevelUpFanfare();

  const overlay = document.getElementById('levelup-overlay');
  const titleEl = document.getElementById('levelup-title');
  const levelEl = document.getElementById('levelup-level');

  if (overlay && titleEl && levelEl) {
    titleEl.textContent = lvl.title;
    titleEl.style.color = lvl.color;
    levelEl.textContent = '⬆️ LEVEL ' + lvl.level;
    levelEl.style.color = lvl.color;
    overlay.classList.add('show');
    if (window.gsap) gsap.fromTo('.levelup-card', { scale: 0.3, rotation: -10 }, { scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(1.7)' });
    setTimeout(() => overlay.classList.remove('show'), 3000);
  }

  spawnConfetti(40);
}

/* ============================================================
   3. QUEST BOARD SYSTEM
   ============================================================ */
const QUEST_DEFS = [
  { id: 'q_blueprint',  icon: '📋', title: 'The First Blueprint',   desc: 'Read the Engineer Spec Sheet',          xp: 10, badge: null },
  { id: 'q_throughput', icon: '⚡', title: 'Throughput God',        desc: 'Discover the 87K req/sec stat',         xp: 15, badge: 1   },
  { id: 'q_toolbox',    icon: '🧰', title: 'Full Loadout',          desc: 'Open all 7 toolbox drawers',            xp: 20, badge: null },
  { id: 'q_boss',       icon: '🐛', title: 'Bug Slayer',            desc: 'Defeat the Production Bug boss',        xp: 30, badge: 6   },
  { id: 'q_relics',     icon: '🔍', title: 'Relic Hunter',          desc: 'Find 6 hidden relics',                  xp: 20, badge: 7   },
  { id: 'q_konami',     icon: '🕹️', title: 'Retro Gamer',          desc: 'Enter the Konami Code',                 xp: 15, badge: 8   },
  { id: 'q_contact',    icon: '📨', title: 'Work Order Filed',      desc: 'Submit the contact form',               xp: 25, badge: null },
];

function completeQuest(id) {
  if (GAME.quests[id]) return; // already done
  GAME.quests[id] = true;

  const def = QUEST_DEFS.find(q => q.id === id);
  if (!def) return;

  // Update quest card UI
  const card = document.getElementById('quest-' + id);
  if (card) {
    card.classList.add('quest-done');
    card.querySelector('.quest-check').textContent = '✅';
    card.querySelector('.quest-xp').textContent = '+' + def.xp + ' XP EARNED';
  }

  // Award XP
  awardXP(def.xp, id);
  playQuestComplete();

  // Show quest toast
  showQuestToast(def.icon, def.title, '+' + def.xp + ' XP');

  // Unlock badge if applicable
  if (def.badge !== null && typeof unlockBadge === 'function') {
    const badgeData = {
      6: { icon: '🐛', title: 'Bug Slayer', desc: 'Defeated the Production Bug!' },
      7: { icon: '🔍', title: 'Relic Hunter', desc: 'Found 6 hidden relics!' },
      8: { icon: '🕹️', title: 'Retro Gamer', desc: 'Entered the Konami Code!' },
    };
    const bd = badgeData[def.badge];
    if (bd) unlockBadge(def.badge, bd.icon, bd.title, bd.desc);
  }

  // Update quest counter
  const done = Object.keys(GAME.quests).length;
  const counterEl = document.getElementById('quest-counter');
  if (counterEl) counterEl.textContent = done + '/' + QUEST_DEFS.length;
}

function showQuestToast(icon, title, reward) {
  const el = document.createElement('div');
  el.className = 'quest-toast';
  el.innerHTML = `
    <span class="qt-icon">${icon}</span>
    <div>
      <div class="qt-label">✅ QUEST COMPLETE</div>
      <div class="qt-title">${title}</div>
      <div class="qt-reward">${reward}</div>
    </div>
  `;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('qt-show'), 50);
  setTimeout(() => { el.classList.remove('qt-show'); setTimeout(() => el.remove(), 500); }, 3000);
}

function initQuestBoard() {
  const toggle = document.getElementById('quest-board-toggle');
  const panel = document.getElementById('quest-panel');
  if (!toggle || !panel) return;

  toggle.addEventListener('click', () => {
    panel.classList.toggle('open');
    toggle.textContent = panel.classList.contains('open') ? '✕ QUESTS' : '📋 QUESTS';
    playClickSound();
  });

  // Hook into scroll zones for quest completion
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const id = e.target.id;
      if (id === 'zone-blueprint') completeQuest('q_blueprint');
      if (id === 'zone-trophies') completeQuest('q_throughput');
    });
  }, { threshold: 0.4 });

  ['zone-blueprint', 'zone-trophies'].forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });

  // Track drawer opens for toolbox quest
  let drawersOpened = new Set();
  document.getElementById('toolbox-drawers')?.addEventListener('click', (e) => {
    const header = e.target.closest('.drawer-header');
    if (!header) return;
    const drawer = header.closest('.tool-drawer');
    if (drawer?.dataset.drawerId) {
      drawersOpened.add(drawer.dataset.drawerId);
      if (drawersOpened.size >= 7) completeQuest('q_toolbox');
    }
  });
}

/* ============================================================
   4. RELIC HUNT SYSTEM
   ============================================================ */
const RELIC_DEFS = [
  { id: 'r1',  emoji: '🔩', name: 'The Bolt',      hint: 'Click the scaffold in Hero section' },
  { id: 'r2',  emoji: '☕', name: 'Coffee Fuel',   hint: 'Click the APPROVED stamp' },
  { id: 'r3',  emoji: '📋', name: 'Blueprint',     hint: 'Click a zone label in Experience' },
  { id: 'r4',  emoji: '⚡', name: 'Live Spark',    hint: 'Click while a stat counter animates' },
  { id: 'r5',  emoji: '🎩', name: 'Hard Hat',      hint: 'Hover Bob for 5 seconds' },
  { id: 'r6',  emoji: '🔭', name: 'Telescope',     hint: 'Click the Observability drawer icon' },
  { id: 'r7',  emoji: '🌊', name: 'Zigflow Wave',  hint: 'Double-click the Zigflow project card' },
  { id: 'r8',  emoji: '🐛', name: 'First Bug',     hint: 'Find it in the boss battle zone' },
  { id: 'r9',  emoji: '🏗️', name: 'Crane Hook',   hint: 'Wait 20s on the contact form' },
  { id: 'r10', emoji: '⭐', name: 'Gold Star',     hint: 'Click the loading bar while it fills' },
  { id: 'r11', emoji: '🗝️', name: 'Master Key',   hint: 'Click the footer 3 times' },
  { id: 'r12', emoji: '🔮', name: 'Future Build',  hint: 'Unlock all other relics first' },
];

let footerClicks = 0;
let bobHoverTimer = null;

function collectRelic(id) {
  if (GAME.relics.has(id)) return;
  GAME.relics.add(id);

  const def = RELIC_DEFS.find(r => r.id === id);
  if (!def) return;

  // Update tracker
  const count = GAME.relics.size;
  const trackerCount = document.getElementById('relic-count');
  if (trackerCount) trackerCount.textContent = count + '/12';

  // Flash the relic slot
  const slot = document.getElementById('relic-slot-' + id);
  if (slot) { slot.classList.add('found'); slot.title = def.name; }

  // Toast
  showQuestToast(def.emoji, 'RELIC FOUND: ' + def.name, '🔍 ' + count + '/12 Relics');
  awardXP(5, 'relic');
  if (window.gsap) gsap.from('#relic-tracker', { scale: 1.3, duration: 0.3, ease: 'back.out(2)' });

  // Check 6 relics quest
  if (count >= 6) completeQuest('q_relics');

  // Auto-unlock r12 when 11 found
  if (count >= 11 && !GAME.relics.has('r12')) {
    setTimeout(() => collectRelic('r12'), 800);
  }
}

function initRelicHunt() {
  // Scaffold click → relic r1
  document.querySelectorAll('.scaffold-line, .scaffold-h').forEach(el => {
    el.addEventListener('click', () => collectRelic('r1'));
    el.style.cursor = 'pointer';
  });

  // Blueprint stamp → relic r2
  document.querySelector('.blueprint-stamp')?.addEventListener('click', () => collectRelic('r2'));

  // Exp floor label → relic r3
  document.querySelectorAll('.exp-floor-label').forEach(el => {
    el.addEventListener('click', () => collectRelic('r3'));
  });

  // Stat card click during animation → relic r4
  document.querySelectorAll('.stat-card').forEach(card => {
    card.addEventListener('click', () => collectRelic('r4'));
  });

  // Bob hover 5 seconds → relic r5
  const bob = document.getElementById('bob-character');
  if (bob) {
    bob.addEventListener('mouseenter', () => {
      bobHoverTimer = setTimeout(() => collectRelic('r5'), 5000);
    });
    bob.addEventListener('mouseleave', () => clearTimeout(bobHoverTimer));
  }

  // Observability drawer icon → relic r6
  document.querySelectorAll('[data-drawer-id="observability"] .drawer-icon').forEach(el => {
    el.addEventListener('click', (e) => { e.stopPropagation(); collectRelic('r6'); });
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';
  });

  // Zigflow card double-click → relic r7
  document.querySelectorAll('.project-card').forEach(card => {
    if (card.querySelector('.project-name')?.textContent.includes('ZIGFLOW') ||
        card.querySelector('.project-name')?.textContent.includes('Zigflow')) {
      card.addEventListener('dblclick', () => collectRelic('r7'));
    }
  });

  // Boss battle zone → relic r8 (collected when boss fight starts)
  // Contact form wait → relic r9
  let contactTimer = null;
  document.getElementById('zone-contact')?.addEventListener('mouseenter', () => {
    contactTimer = setTimeout(() => collectRelic('r9'), 20000);
  });
  document.getElementById('zone-contact')?.addEventListener('mouseleave', () => {
    clearTimeout(contactTimer);
  });

  // Loading bar click → relic r10
  document.getElementById('loading-bar')?.addEventListener('click', () => collectRelic('r10'));
  document.getElementById('loading-bar-track')?.addEventListener('click', () => collectRelic('r10'));

  // Footer triple-click → relic r11
  document.querySelector('footer')?.addEventListener('click', () => {
    footerClicks++;
    if (footerClicks >= 3) { collectRelic('r11'); footerClicks = 0; }
  });
}

/* ============================================================
   5. BOSS BATTLE MINI-GAME
   ============================================================ */
const WEAPONS = [
  { id: 'java',     emoji: '☕', name: 'JAVA',     dmg: 15, cooldown: 600,  color: '#FF9340', type: 'sine' },
  { id: 'go',       emoji: '🐹', name: 'GO',       dmg: 20, cooldown: 700,  color: '#4EA8FF', type: 'sine' },
  { id: 'temporal', emoji: '⏱️', name: 'TEMPORAL', dmg: 35, cooldown: 2000, color: '#C084FC', type: 'triangle' },
  { id: 'k8s',      emoji: '☸️', name: 'K8S',      dmg: 40, cooldown: 2200, color: '#00E887', type: 'square' },
  { id: 'kafka',    emoji: '🔥', name: 'KAFKA',    dmg: 25, cooldown: 900,  color: '#FFD700', type: 'sawtooth' },
];

let weaponCooldowns = {};

function initBossBattle() {
  const startBtn = document.getElementById('boss-start-btn');
  if (!startBtn) return;
  startBtn.addEventListener('click', startBossBattle);

  WEAPONS.forEach(w => {
    const btn = document.getElementById('weapon-' + w.id);
    if (btn) btn.addEventListener('click', () => fireWeapon(w));
  });
}

function startBossBattle() {
  GAME.bossActive = true;
  GAME.bossHP = 200;
  GAME.playerHP = 100;
  GAME.bossSeconds = 90;
  weaponCooldowns = {};

  collectRelic('r8'); // relic for entering boss zone

  document.getElementById('boss-intro').style.display = 'none';
  document.getElementById('boss-arena').style.display = 'block';
  document.getElementById('boss-win').style.display = 'none';
  document.getElementById('boss-lose').style.display = 'none';

  updateBossHP(200, 200);
  updatePlayerHP(100, 100);
  updateBossTimer(90);

  // Bug attacks every 3 seconds
  GAME.bossInterval = setInterval(() => {
    if (!GAME.bossActive) return;
    const dmg = 12 + Math.floor(Math.random() * 16);
    GAME.playerHP = Math.max(0, GAME.playerHP - dmg);
    updatePlayerHP(GAME.playerHP, 100);
    shakeBug('player');
    playBossAttack();
    showBattleHit(document.getElementById('player-hp-bar')?.parentElement, '💥 -' + dmg, '#FF4545');
    if (GAME.playerHP <= 0) endBossBattle(false);
  }, 3000);

  // Countdown timer
  GAME.bossTimer = setInterval(() => {
    GAME.bossSeconds--;
    updateBossTimer(GAME.bossSeconds);
    if (GAME.bossSeconds <= 0) endBossBattle(false);
  }, 1000);

  // Bug idle animation
  animateBugIdle();
  if (window.gsap) {
    gsap.from('#boss-arena', { opacity: 0, scale: 0.9, duration: 0.5, ease: 'back.out(1.5)' });
  }
}

function fireWeapon(weapon) {
  if (!GAME.bossActive) return;
  if (weaponCooldowns[weapon.id]) return;

  // Set cooldown
  weaponCooldowns[weapon.id] = true;
  const btn = document.getElementById('weapon-' + weapon.id);
  if (btn) {
    btn.classList.add('on-cooldown');
    // Cooldown progress indicator
    let cd = weapon.cooldown;
    const interval = setInterval(() => {
      cd -= 50;
      if (cd <= 0) { clearInterval(interval); btn.classList.remove('on-cooldown'); weaponCooldowns[weapon.id] = false; }
    }, 50);
  }

  // Deal damage
  const actualDmg = weapon.dmg + Math.floor(Math.random() * 10);
  GAME.bossHP = Math.max(0, GAME.bossHP - actualDmg);
  updateBossHP(GAME.bossHP, 200);
  shakeBug('boss');
  playBossHit();
  showBattleHit(document.getElementById('boss-sprite'), '-' + actualDmg + ' HP', weapon.color);

  // Launch projectile animation
  launchProjectile(weapon);

  if (GAME.bossHP <= 0) {
    setTimeout(() => endBossBattle(true), 600);
  }
}

function launchProjectile(weapon) {
  const bugEl = document.getElementById('boss-sprite');
  if (!bugEl || !window.gsap) return;

  const proj = document.createElement('div');
  proj.className = 'battle-projectile';
  proj.textContent = weapon.emoji;
  proj.style.cssText = `
    position:fixed; font-size:28px; pointer-events:none; z-index:8000;
    left:${window.innerWidth * 0.2}px; top:${window.innerHeight * 0.5}px;
    filter: drop-shadow(0 0 8px ${weapon.color});
  `;
  document.body.appendChild(proj);

  const bugRect = bugEl.getBoundingClientRect();
  gsap.to(proj, {
    left: bugRect.left + bugRect.width / 2,
    top: bugRect.top + bugRect.height / 2,
    duration: 0.4,
    ease: 'power2.in',
    onComplete: () => proj.remove(),
  });
}

function shakeBug(target) {
  const el = document.getElementById(target === 'boss' ? 'boss-sprite' : 'player-sprite');
  if (!el || !window.gsap) return;
  gsap.to(el, { x: [-8, 8, -6, 6, 0], duration: 0.3, ease: 'power2.inOut' });
}

function showBattleHit(parentEl, text, color) {
  if (!parentEl) return;
  const el = document.createElement('div');
  el.className = 'hit-number';
  el.textContent = text;
  el.style.color = color;
  parentEl.appendChild(el);
  if (window.gsap) gsap.to(el, { y: -50, opacity: 0, duration: 0.8, ease: 'power2.out', onComplete: () => el.remove() });
  else setTimeout(() => el.remove(), 800);
}

function updateBossHP(current, max) {
  const bar = document.getElementById('boss-hp-bar');
  const txt = document.getElementById('boss-hp-text');
  if (bar) bar.style.width = (current / max * 100) + '%';
  if (txt) txt.textContent = current + ' / ' + max;
}

function updatePlayerHP(current, max) {
  const bar = document.getElementById('player-hp-bar');
  const txt = document.getElementById('player-hp-text');
  if (bar) {
    bar.style.width = (current / max * 100) + '%';
    bar.style.background = current > 50 ? 'linear-gradient(90deg,#00E887,#00CC66)'
      : current > 25 ? 'linear-gradient(90deg,#FFD700,#FF9340)' : 'linear-gradient(90deg,#FF4545,#CC0000)';
  }
  if (txt) txt.textContent = current + ' / ' + max;
}

function updateBossTimer(secs) {
  const el = document.getElementById('boss-timer');
  if (!el) return;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  el.textContent = m + ':' + (s < 10 ? '0' : '') + s;
  if (secs <= 10) el.style.color = '#FF4545';
}

function animateBugIdle() {
  const bug = document.getElementById('boss-sprite');
  if (!bug || !window.gsap) return;
  gsap.to(bug, {
    y: -10, duration: 0.6, ease: 'sine.inOut', repeat: -1, yoyo: true,
  });
}

function endBossBattle(won) {
  GAME.bossActive = false;
  clearInterval(GAME.bossInterval);
  clearInterval(GAME.bossTimer);

  document.getElementById('boss-arena').style.display = 'none';

  if (won) {
    document.getElementById('boss-win').style.display = 'block';
    completeQuest('q_boss');
    playBossDefeat();
    spawnConfetti(60);
    if (window.gsap) gsap.from('#boss-win', { scale: 0.5, duration: 0.5, ease: 'back.out(2)' });
  } else {
    document.getElementById('boss-lose').style.display = 'block';
    playTone(200, 1, 'sawtooth', 0.3);
    if (window.gsap) gsap.from('#boss-lose', { opacity: 0, duration: 0.5 });
  }
}

/* ============================================================
   6. INTERACTIVE TERMINAL
   ============================================================ */
const TERMINAL_COMMANDS = {
  help: () => `
<span class="t-section">AVAILABLE COMMANDS</span>
<span class="t-cmd">whoami</span>           — Sidhant's one-line summary
<span class="t-cmd">skills</span>           — List all technical skills
<span class="t-cmd">skills --filter &lt;tech&gt;</span> — Filter by technology
<span class="t-cmd">experience</span>       — Show work history
<span class="t-cmd">stats</span>            — Print production metrics
<span class="t-cmd">contact</span>          — Get contact info
<span class="t-cmd">ls</span>               — List site sections
<span class="t-cmd">git log</span>          — Commit history (fun)
<span class="t-cmd">sudo hire sidhant</span>— Open contact form + confetti
<span class="t-cmd">clear</span>            — Clear terminal
<span class="t-cmd">easter</span>           — 🤫`,

  whoami: () => `
<span class="t-hi">SIDHANT SUMAN</span> — Software Engineer 2 @ HP Inc
Distributed systems expert who builds things that handle 40M+ operations/day.
3+ years at HP Inc. CGPA 9.46. Never shipped a data loss incident. Ever.
<span class="t-dim">→ Email: sidsum53@gmail.com | Location: Bengaluru, India</span>`,

  skills: (args) => {
    const allSkills = {
      java: { name: 'Java', level: 5, bar: '████████████' },
      go: { name: 'Go', level: 4, bar: '████████████░' },
      temporal: { name: 'Temporal', level: 5, bar: '████████████' },
      kafka: { name: 'Apache Kafka', level: 4, bar: '██████████░░' },
      kubernetes: { name: 'Kubernetes', level: 4, bar: '██████████░░' },
      aws: { name: 'AWS', level: 4, bar: '██████████░░' },
      spring: { name: 'Spring Boot', level: 5, bar: '████████████' },
      python: { name: 'Python', level: 3, bar: '████████░░░░' },
      redis: { name: 'Redis', level: 4, bar: '██████████░░' },
      docker: { name: 'Docker', level: 4, bar: '██████████░░' },
      grpc: { name: 'gRPC', level: 4, bar: '██████████░░' },
      datadog: { name: 'Datadog', level: 4, bar: '██████████░░' },
    };
    const filter = args?.[0]?.toLowerCase().replace('--filter', '').trim();
    const filtered = filter
      ? Object.values(allSkills).filter(s => s.name.toLowerCase().includes(filter))
      : Object.values(allSkills);

    if (filtered.length === 0) return `<span class="t-err">No skills matching "${filter}"</span>`;

    return filtered.map(s =>
      `<span class="t-hi">${s.name.padEnd(18)}</span> <span class="t-bar">[${s.bar}]</span> LVL ${s.level}`
    ).join('\n');
  },

  experience: () => `
<span class="t-section">WORK HISTORY</span>
<span class="t-hi">HP Inc — Software Engineer 2</span>         Jul 2023 → Present
  ⚙  Temporal platform: 40M+ workflows/day, 99.9% completion
  ⚡ ANS: 87K req/sec peak, P99 &lt; 20ms
  🏗️  Spring Boot framework: 250+ microservices, 20+ teams
  🔄 LETS platform: 25K req/sec, 36x faster integration
  🌊 Zigflow: CNCF Serverless Workflow engine, -65% deploy effort
  🛡️  Security automation: 89% faster remediation, 1000+ findings/qtr

<span class="t-hi">HP Inc — R&D Engineering Intern</span>      Feb 2023 → Jul 2023
  🔭 Distributed tracing: 15+ services, MTTD -50%
  📊 Observability automation: 10+ services, -35% manual effort

<span class="t-hi">SRM Institute of Science & Technology</span> 2019 → 2023
  🎓 B.Tech Computer Science · CGPA: <span class="t-gold">9.46 / 10.0</span>`,

  stats: () => `
<span class="t-section">PRODUCTION METRICS — LIVE</span>
<span class="t-hi">WORKFLOWS / DAY  </span> <span class="t-gold">40,000,000+</span>    ████████████████████ 99.9% completion
<span class="t-hi">PEAK REQ/SEC     </span> <span class="t-gold">87,000</span>         ████████████████░░░░ P99 &lt; 20ms
<span class="t-hi">MICROSERVICES    </span> <span class="t-gold">250+</span>           ████████████████████ All powered by the platform
<span class="t-hi">TEAMS ENABLED    </span> <span class="t-gold">20+</span>            ██████████████░░░░░░ Across HP Inc
<span class="t-hi">VULN REMEDIATION </span> <span class="t-gold">89% faster</span>    ████████████████░░░░ Automated via CI/CD
<span class="t-hi">SECURITY FINDINGS</span> <span class="t-gold">1,000+/qtr</span>    ████████████████████ Auto-resolved
<span class="t-dim">Last refreshed: just now. Source: HP Inc production systems.</span>`,

  contact: () => {
    setTimeout(() => document.getElementById('zone-contact')?.scrollIntoView({ behavior: 'smooth' }), 500);
    return `
<span class="t-section">CONTACT INFO</span>
📧  <span class="t-hi">sidsum53@gmail.com</span>
📱  <span class="t-hi">+91-9939015230</span>
💼  <span class="t-hi">linkedin.com/in/sidsum53</span>
🐙  <span class="t-hi">github.com/sidsum53</span>

<span class="t-dim">→ Scrolling to contact form...</span>`;
  },

  ls: () => `
<span class="t-section">SITE SECTIONS</span>
drwxr-xr-x  zone-hero/          Hero entrance + Bob
drwxr-xr-x  zone-blueprint/     Engineer Spec Sheet
drwxr-xr-x  zone-dist-systems/  Distributed Systems Champion
drwxr-xr-x  zone-live-ops/      Live Operations Dashboard
drwxr-xr-x  zone-experience/    Work history & projects
drwxr-xr-x  zone-boss-battle/   BOSS BATTLE mini-game
drwxr-xr-x  zone-skills/        The Toolbox
drwxr-xr-x  zone-terminal/      You are here
drwxr-xr-x  zone-trophies/      Trophy Room
drwxr-xr-x  zone-contact/       Submit Work Order`,

  'git log': () => `
<span class="t-section">RECENT COMMITS</span>
<span class="t-gold">a9f4c3d</span> fix: prevent 40M daily workflows from timing out
<span class="t-gold">b2e1a9c</span> feat: bump ANS throughput from 30K to 87K req/sec
<span class="t-gold">c7d8f12</span> perf: reduce P99 latency from 50ms to under 20ms
<span class="t-gold">d1e3b45</span> feat: onboard 50 more services to platform framework
<span class="t-gold">e8a2c67</span> security: automate 1000+ vulnerability resolutions
<span class="t-gold">f4b7d89</span> chore: add 9th cup of coffee, keep systems running
<span class="t-gold">g3c1a23</span> Initial commit: "Can we build it? YES WE CAN"`,

  'sudo hire sidhant': () => {
    setTimeout(() => {
      document.getElementById('zone-contact')?.scrollIntoView({ behavior: 'smooth' });
      spawnConfetti(30);
      completeQuest('q_contact');
    }, 600);
    awardXP(20, 'hire');
    return `
<span class="t-gold">🎉 SUDO ACCESS GRANTED — INITIATING HIRE SEQUENCE...</span>
<span class="t-hi">Sending work order to sidsum53@gmail.com...</span>
<span class="t-dim">→ Scrolling to contact form with confetti...</span>
<span class="t-hi">Warning: Sidhant may respond faster than your P99 SLA expects.</span>`;
  },

  easter: () => {
    collectRelic('r1');
    return `
<span class="t-gold">🤫 YOU FOUND THE EASTER EGG!</span>

01001001 00100000 01101100 01101111
01110110 01100101 00100000 01100010
01110101 01101001 01101100 01100100
01101001 01101110 01100111 00100000
01110011 01111001 01110011 01110100
01100101 01101101 01110011 00100001

Translation: "I love building systems!"
<span class="t-dim">→ +5 XP awarded | Relic collected</span>`;
  },

  hack: () => `<span class="t-err">ACCESS DENIED: You don't have root. Try <span class="t-cmd">sudo hire sidhant</span> instead.</span>`,

  'man sidhant': () => `
<span class="t-section">MANUAL PAGE: SIDHANT(1)</span>
NAME
    sidhant — high-performance distributed systems engineer

SYNOPSIS
    sidhant [--hire] [--remote | --hybrid | --onsite] [--start-date &lt;date&gt;]

DESCRIPTION
    Sidhant is a fault-tolerant, horizontally-scalable engineer capable
    of processing 40M+ complex tasks per day with 99.9% success rate.

    Core competencies include: Java, Go, Temporal, Kafka, Kubernetes,
    AWS, Spring Boot, Datadog, gRPC, and event-driven architectures.

OPTIONS
    --hire           Initiate employment. Highly recommended.
    --remote         Works great remotely with zero latency issues.
    --hybrid         Available for hybrid setups in Bengaluru.

EXIT CODES
    0    Hire successful
    1    Insufficient budget (error — please fix)`,

  clear: () => null, // handled specially
};

function initTerminal() {
  const input = document.getElementById('terminal-input');
  const output = document.getElementById('terminal-output');
  if (!input || !output) return;

  // Initial welcome message
  printToTerminal(output, `<span class="t-section">SIDHANT'S BUILD ZONE — TERMINAL v1.0</span>
Type <span class="t-cmd">help</span> to see available commands.
<span class="t-dim">Try: whoami · skills · stats · sudo hire sidhant</span>`);

  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const raw = input.value.trim();
    if (!raw) return;

    const cmd = raw.toLowerCase();

    // Print the prompt + command
    const promptLine = document.createElement('div');
    promptLine.className = 'terminal-line prompt-line';
    promptLine.innerHTML = `<span class="t-prompt">sidhant@build-zone:~$</span> <span class="t-input-echo">${escapeHtml(raw)}</span>`;
    output.appendChild(promptLine);

    // Process command
    if (cmd === 'clear') {
      output.innerHTML = '';
      input.value = '';
      playClickSound();
      return;
    }

    // Find handler
    let result = null;
    if (cmd.startsWith('skills --filter')) {
      const parts = raw.split(' ');
      result = TERMINAL_COMMANDS.skills(parts.slice(2));
    } else if (TERMINAL_COMMANDS[cmd]) {
      result = TERMINAL_COMMANDS[cmd]();
    } else {
      result = `<span class="t-err">Command not found: "${escapeHtml(raw)}". Type <span class="t-cmd">help</span> for available commands.</span>`;
    }

    if (result !== null) {
      printToTerminal(output, result);
    }

    input.value = '';
    playClickSound();
    output.scrollTop = output.scrollHeight;
  });

  // Click anywhere in terminal to focus input
  document.getElementById('terminal-window')?.addEventListener('click', () => input.focus());
}

function printToTerminal(container, html) {
  const div = document.createElement('div');
  div.className = 'terminal-line output-line';
  div.innerHTML = html.trim();
  container.appendChild(div);
  // Typewriter effect for the last block
  container.scrollTop = container.scrollHeight;
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ============================================================
   7. LIVE OPS DASHBOARD
   ============================================================ */
let lineGraphData = [];
let lineGraphInterval = null;

function initLiveOps() {
  const section = document.getElementById('zone-live-ops');
  if (!section) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        startLiveOps();
        observer.disconnect();
      }
    });
  }, { threshold: 0.3 });
  observer.observe(section);
}

function startLiveOps() {
  // Seed data
  for (let i = 0; i < 60; i++) {
    lineGraphData.push(40000000 + Math.sin(i / 5) * 80000 + Math.random() * 50000);
  }

  // Start canvas graph
  startLineGraph();

  // Start event log
  startEventLog();

  // Start uptime counter
  startUptimeDisplay();

  // Animate service nodes
  animateServiceNodes();
}

function startLineGraph() {
  const canvas = document.getElementById('ops-graph');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function draw() {
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = 'rgba(78,168,255,0.08)';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += H / 5) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    if (lineGraphData.length < 2) return;

    const min = Math.min(...lineGraphData) - 20000;
    const max = Math.max(...lineGraphData) + 20000;
    const range = max - min;

    const step = W / (lineGraphData.length - 1);

    // Fill area
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(78,168,255,0.25)');
    grad.addColorStop(1, 'rgba(78,168,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    lineGraphData.forEach((v, i) => {
      const x = i * step;
      const y = H - ((v - min) / range) * (H - 20) - 10;
      if (i === 0) ctx.lineTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Line
    ctx.strokeStyle = '#4EA8FF';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#4EA8FF';
    ctx.beginPath();
    lineGraphData.forEach((v, i) => {
      const x = i * step;
      const y = H - ((v - min) / range) * (H - 20) - 10;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Current value label
    const last = lineGraphData[lineGraphData.length - 1];
    ctx.fillStyle = '#4EA8FF';
    ctx.font = 'bold 12px JetBrains Mono, monospace';
    ctx.fillText(Math.round(last).toLocaleString(), W - 120, 20);
  }

  lineGraphInterval = setInterval(() => {
    const last = lineGraphData[lineGraphData.length - 1];
    const next = last + (Math.random() - 0.48) * 30000;
    lineGraphData.push(Math.max(39500000, Math.min(40800000, next)));
    if (lineGraphData.length > 60) lineGraphData.shift();

    // Update live counter
    const el = document.getElementById('ops-workflow-count');
    if (el) el.textContent = Math.round(lineGraphData[lineGraphData.length - 1]).toLocaleString();

    draw();
  }, 800);

  draw();
}

function startEventLog() {
  const log = document.getElementById('ops-event-log');
  if (!log) return;

  const events = [
    { lvl: 'INFO',  color: '#4EA8FF', msgs: [
      'ANS processed {n} events in last batch',
      'Temporal worker heartbeat OK — 40M+ workflows active',
      'LETS routing 25K+ req/sec via declarative pipeline',
      'Redis cache hit ratio: 94.2%',
      'Kafka consumer lag: 0 (all caught up)',
    ]},
    { lvl: 'OK',    color: '#00E887', msgs: [
      'Workflow #{n} completed successfully',
      'Security scan completed — 0 critical vulnerabilities',
      'Kubernetes pod health check: 250/250 pods running',
      'SLO target met: 99.9% uptime this month',
      'AWS SNS fan-out delivered to {n} subscribers',
    ]},
    { lvl: 'WARN',  color: '#FFD700', msgs: [
      'CPU spike detected on worker-node-7 — auto-scaling',
      'Retry attempt 1/3 for workflow #{n}',
      'Rate limit approaching on external API endpoint',
    ]},
  ];

  let wfCount = 40247000;

  function addEvent() {
    wfCount += Math.floor(Math.random() * 50);
    const group = events[Math.floor(Math.random() * events.length)];
    const msg = group.msgs[Math.floor(Math.random() * group.msgs.length)]
      .replace('{n}', wfCount.toLocaleString());

    const entry = document.createElement('div');
    entry.className = 'log-entry';
    const now = new Date();
    const ts = now.toLocaleTimeString('en-GB');
    entry.innerHTML = `<span class="log-ts">${ts}</span> <span class="log-level" style="color:${group.color}">[${group.lvl}]</span> <span class="log-msg">${msg}</span>`;
    log.insertBefore(entry, log.firstChild);
    if (log.children.length > 12) log.lastChild.remove();

    if (window.gsap) gsap.from(entry, { opacity: 0, y: -10, duration: 0.3, ease: 'power2.out' });
  }

  // Initial events
  for (let i = 0; i < 6; i++) addEvent();
  setInterval(addEvent, 1500);
}

function startUptimeDisplay() {
  // Count up from a past date (simulate uptime)
  const startDate = new Date('2023-02-01T00:00:00');
  function update() {
    const now = new Date();
    const diff = now - startDate;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    const el = document.getElementById('ops-uptime');
    if (el) el.textContent = `${days}d ${hours}h ${mins}m ${secs}s`;
  }
  update();
  setInterval(update, 1000);
}

function animateServiceNodes() {
  if (!window.gsap) return;
  document.querySelectorAll('.svc-node').forEach((node, i) => {
    gsap.fromTo(node,
      { opacity: 0, scale: 0 },
      { opacity: 1, scale: 1, duration: 0.4, delay: i * 0.1, ease: 'back.out(1.5)' }
    );
  });

  // Pulse the connection lines
  gsap.to('.svc-line', {
    strokeDashoffset: '-=20',
    duration: 1,
    repeat: -1,
    ease: 'none',
  });
}

/* ============================================================
   8. KONAMI QUEST HOOK — connect to quest system
   ============================================================ */
function hookKonamiToQuest() {
  const code = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0;
  document.addEventListener('keydown', (e) => {
    if (e.key === code[pos]) {
      pos++;
      if (pos === code.length) {
        pos = 0;
        completeQuest('q_konami');
      }
    } else { pos = 0; }
  });
}

/* ============================================================
   9b. DRAWER TOGGLE — Single Source of Truth
   ============================================================ */
function initDrawers() {
  const container = document.getElementById('toolbox-drawers');
  if (!container) return;

  const allDrawers = container.querySelectorAll('.tool-drawer');

  container.querySelectorAll('.drawer-header').forEach((header) => {
    // Children pass clicks through to the header div
    header.querySelectorAll('*').forEach((ch) => { ch.style.pointerEvents = 'none'; });

    header.addEventListener('click', (e) => {
      const drawer = header.parentElement;
      const wasOpen = drawer.classList.contains('open');

      // Accordion: close all
      allDrawers.forEach((d) => {
        d.classList.remove('open');
        const a = d.querySelector('.drawer-arrow');
        if (a) a.textContent = '▼';
      });

      // Open clicked drawer if it was closed
      if (!wasOpen) {
        drawer.classList.add('open');
        const arrow = drawer.querySelector('.drawer-arrow');
        if (arrow) arrow.textContent = '▲';

        // GSAP icon bounce
        const icon = drawer.querySelector('.drawer-icon');
        if (icon && window.gsap) {
          gsap.fromTo(icon, { scale: 1.4, rotation: 12 }, { scale: 1, rotation: 0, duration: 0.35, ease: 'back.out(2)' });
        }

        // AI badge
        if (drawer.dataset.drawerId === 'ai' && typeof unlockBadge === 'function') {
          setTimeout(() => unlockBadge(4, '🤖', 'AI Engineer', 'Found the AI Engineering toolbox!'), 300);
        }
      }
    });
  });
}

/* ============================================================
   9. CONTACT FORM QUEST HOOK
   ============================================================ */
function hookContactFormQuest() {
  const origSubmit = window.submitWorkOrder;
  window.submitWorkOrder = function() {
    completeQuest('q_contact');
    if (origSubmit) origSubmit();
  };
}

/* ============================================================
   10. BOOT — Initialize Everything
   (gamification.js loads at bottom of <body>, so DOM is already
    fully parsed — call everything directly, no DOMContentLoaded)
   ============================================================ */
(function boot() {
  initDrawers();
  initSoundToggle();
  updateLevelHUD();
  initQuestBoard();
  initRelicHunt();
  initBossBattle();
  initTerminal();
  initLiveOps();
  hookKonamiToQuest();
  hookContactFormQuest();

  // Award XP for scrolling through zones
  const zoneXP = {
    'zone-blueprint':    10,
    'zone-dist-systems': 10,
    'zone-live-ops':     10,
    'zone-experience':   10,
    'zone-boss-battle':  5,
    'zone-skills':       10,
    'zone-terminal':     15,
    'zone-trophies':     10,
    'zone-contact':      10,
  };
  Object.entries(zoneXP).forEach(([id, xp]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { awardXP(xp, id); obs.disconnect(); } });
    }, { threshold: 0.4 });
    obs.observe(el);
  });
})();
