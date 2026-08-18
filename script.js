/* ============================================================
   SIDHANT'S BUILD ZONE — Main Script v2
   Three.js + GSAP + Fixed Gamification Engine
   ============================================================ */

'use strict';

/* ============================================================
   1. THREE.JS — 3D SCENE
   ============================================================ */
(function initThreeScene() {
  const canvas = document.getElementById('three-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 60;

  // ---- Floating Scaffolding Wireframes ----
  const scaffoldGroup = new THREE.Group();
  const colors_arr = [0xFF6B00, 0xFFD700, 0x4EA8FF, 0x4EA8FF, 0xFF6B00, 0xFFD700, 0xFF6B00];
  const shapes = [
    new THREE.BoxGeometry(12, 12, 12),
    new THREE.OctahedronGeometry(8),
    new THREE.TorusGeometry(7, 1.5, 8, 12),
    new THREE.BoxGeometry(8, 18, 8),
    new THREE.TetrahedronGeometry(9),
    new THREE.OctahedronGeometry(6),
    new THREE.BoxGeometry(6, 6, 20),
  ];
  const positions = [
    [-45, 20, -30], [40, -15, -40], [-30, -25, -20],
    [50, 30, -50], [-55, -30, -45], [35, 40, -35], [-20, 35, -25],
  ];
  const meshes = shapes.map((geo, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: colors_arr[i], wireframe: true, transparent: true, opacity: 0.10 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...positions[i]);
    m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    scaffoldGroup.add(m);
    return m;
  });
  scene.add(scaffoldGroup);

  // ---- Particle System (Sparks) ----
  const particleCount = 900;
  const posArr = new Float32Array(particleCount * 3);
  const colorArr = new Float32Array(particleCount * 3);
  const velocities = [];
  const colorPalette = [
    new THREE.Color(0xFF6B00),
    new THREE.Color(0xFFD700),
    new THREE.Color(0xFF9340),
    new THREE.Color(0x4EA8FF),
    new THREE.Color(0xFFFFFF),
  ];
  for (let i = 0; i < particleCount; i++) {
    posArr[i * 3]     = (Math.random() - 0.5) * 220;
    posArr[i * 3 + 1] = (Math.random() - 0.5) * 200;
    posArr[i * 3 + 2] = (Math.random() - 0.5) * 100 - 20;
    const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
    colorArr[i * 3] = c.r; colorArr[i * 3 + 1] = c.g; colorArr[i * 3 + 2] = c.b;
    velocities.push({
      x: (Math.random() - 0.5) * 0.018,
      y: (Math.random() - 0.5) * 0.018 + 0.008,
    });
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 1.1, vertexColors: true, transparent: true, opacity: 0.65,
    sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Mouse parallax
  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    targetX += (mouseX * 2.5 - targetX) * 0.04;
    targetY += (-mouseY * 2.5 - targetY) * 0.04;
    camera.position.x = targetX;
    camera.position.y = targetY;
    camera.lookAt(scene.position);

    meshes.forEach((m, i) => {
      m.rotation.x += 0.002 * (i % 2 === 0 ? 1 : -1);
      m.rotation.y += 0.003 * (i % 3 === 0 ? 1 : -1);
    });
    scaffoldGroup.rotation.y = elapsed * 0.025;

    const pos = particleGeo.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3]     += velocities[i].x;
      pos[i * 3 + 1] += velocities[i].y;
      if (pos[i * 3 + 1] > 100) { pos[i * 3 + 1] = -100; pos[i * 3] = (Math.random() - 0.5) * 220; }
      if (Math.abs(pos[i * 3]) > 110) pos[i * 3] = (Math.random() - 0.5) * 220;
    }
    particleGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();


/* ============================================================
   2. LOADING SCREEN
   ============================================================ */
(function initLoader() {
  const tasks = [
    '⚙ Initializing Temporal workflow engine...',
    '🔨 Compiling 40M workflow handlers...',
    '⚡ Spinning up Kafka event consumers...',
    '☁️ Connecting to AWS infrastructure...',
    '🛡️ Running security compliance checks...',
    '🐳 Deploying Kubernetes pods...',
    '🔭 Activating Datadog observability...',
    '🤖 Loading AI engineering modules...',
    '✅ All systems nominal — ENTERING BUILD ZONE',
  ];

  const bar = document.getElementById('loading-bar');
  const pct = document.getElementById('loading-percent');
  const taskEl = document.getElementById('loading-task-text');
  const screen = document.getElementById('loading-screen');
  let step = 0;

  function nextStep() {
    if (step >= tasks.length) {
      setTimeout(() => {
        screen.classList.add('hidden');
        document.body.classList.remove('loading');
        document.getElementById('nav').classList.add('visible');
        document.getElementById('hud').classList.add('visible');
        if (window.gsap) {
          gsap.from('.hero-text > *', { y: 50, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' });
          gsap.from('.hero-bob', { scale: 0.4, opacity: 0, duration: 1.1, delay: 0.4, ease: 'back.out(1.7)' });
        }
      }, 500);
      return;
    }
    const progress = Math.round(((step + 1) / tasks.length) * 100);
    bar.style.width = progress + '%';
    pct.textContent = progress + '%';
    taskEl.textContent = tasks[step];
    step++;
    setTimeout(nextStep, step < tasks.length ? 280 + Math.random() * 220 : 600);
  }
  setTimeout(nextStep, 400);
})();


/* ============================================================
   3. CUSTOM CURSOR
   ============================================================ */
(function initCursor() {
  const cursor = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  let cx = 0, cy = 0, rx = 0, ry = 0;

  document.addEventListener('mousemove', (e) => {
    cx = e.clientX; cy = e.clientY;
    cursor.style.left = cx + 'px';
    cursor.style.top = cy + 'px';
  });

  function lagRing() {
    rx += (cx - rx) * 0.1;
    ry += (cy - ry) * 0.1;
    ring.style.left = rx + 'px';
    ring.style.top = ry + 'px';
    requestAnimationFrame(lagRing);
  }
  lagRing();

  document.addEventListener('mouseover', (e) => {
    const t = e.target;
    const hoverable = t.closest('a, button, .project-card, .tool-chip, .drawer-header, .hud-badge, .btn, .badge-card, .dist-concept-card, .stat-card');
    if (hoverable) ring.classList.add('hovering');
    else ring.classList.remove('hovering');
  });
})();


/* ============================================================
   4. SCROLL PROGRESS BAR
   ============================================================ */
(function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (scrolled / total * 100) + '%';
  }, { passive: true });
})();


/* Drawer toggling is handled by the inline script in index.html (at bottom of body).
   gamification.js handles quest tracking separately via its own read-only listener. */



/* ============================================================
   6. GSAP SCROLL ANIMATIONS
   ============================================================ */
(function initScrollAnimations() {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  // Generic reveal
  document.querySelectorAll('.reveal').forEach((el) => {
    const delay = el.classList.contains('stagger-1') ? 0.1
      : el.classList.contains('stagger-2') ? 0.2
      : el.classList.contains('stagger-3') ? 0.3
      : el.classList.contains('stagger-4') ? 0.4
      : el.classList.contains('stagger-5') ? 0.5
      : el.classList.contains('stagger-6') ? 0.6 : 0;

    gsap.fromTo(el,
      { y: 45, opacity: 0 },
      {
        y: 0, opacity: 1, duration: 0.75, ease: 'power3.out', delay,
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' }
      }
    );
  });

  // Blueprint paper draw-in
  ScrollTrigger.create({
    trigger: '#zone-blueprint', start: 'top 70%',
    onEnter: () => {
      gsap.from('.blueprint-paper', { scaleY: 0, transformOrigin: 'top center', duration: 0.8, ease: 'power4.out' });
      gsap.from('.blueprint-field', { opacity: 0, x: -20, duration: 0.5, stagger: 0.06, delay: 0.5, ease: 'power2.out' });
    }
  });

  // Experience cards
  document.querySelectorAll('.exp-card').forEach((card) => {
    ScrollTrigger.create({
      trigger: card, start: 'top 85%',
      onEnter: () => card.classList.add('visible'),
    });
  });

  // Stat card counters
  document.querySelectorAll('.stat-card').forEach((card) => {
    ScrollTrigger.create({
      trigger: card, start: 'top 88%',
      onEnter: () => {
        card.classList.add('visible');
        const numEl = card.querySelector('[data-count]');
        if (numEl) animateCounter(numEl);
      },
    });
  });

  // Dist systems banner
  ScrollTrigger.create({
    trigger: '#zone-dist-systems', start: 'top 75%',
    onEnter: () => {
      gsap.from('.dist-stat-item', { opacity: 0, y: 30, duration: 0.5, stagger: 0.1, ease: 'power2.out' });
    }
  });

  // Toolbox stagger
  ScrollTrigger.create({
    trigger: '#zone-skills', start: 'top 70%',
    onEnter: () => {
      gsap.from('.tool-drawer', { opacity: 0, x: -25, duration: 0.5, stagger: 0.08, ease: 'power2.out' });
    }
  });

  // HUD zone tracking
  const zones = [
    { el: '#zone-hero',         name: 'HERO ENTRANCE',       xp: 10 },
    { el: '#zone-blueprint',    name: 'BLUEPRINT ROOM',      xp: 28 },
    { el: '#zone-dist-systems', name: 'DIST. SYSTEMS',       xp: 48 },
    { el: '#zone-experience',   name: 'CONSTRUCTION SITE',   xp: 64 },
    { el: '#zone-skills',       name: 'THE TOOLBOX',         xp: 78 },
    { el: '#zone-trophies',     name: 'TROPHY ROOM',         xp: 92 },
    { el: '#zone-contact',      name: 'SITE OFFICE',         xp: 100 },
  ];
  zones.forEach(({ el, name, xp }) => {
    const section = document.querySelector(el);
    if (!section) return;
    ScrollTrigger.create({
      trigger: section, start: 'top 60%',
      onEnter: () => updateHUD(name, xp),
    });
  });

  // Parallax on hero scaffolding
  document.querySelectorAll('.scaffold-line, .scaffold-h').forEach(el => {
    gsap.to(el, {
      y: -70, ease: 'none',
      scrollTrigger: { trigger: '#zone-hero', start: 'top top', end: 'bottom top', scrub: 1.5 }
    });
  });

  // Bob parallax
  const bob = document.getElementById('bob-character');
  if (bob) {
    gsap.to(bob, {
      y: -50, ease: 'none',
      scrollTrigger: { trigger: '#zone-hero', start: 'top top', end: 'bottom top', scrub: 2 }
    });
  }

  // Nav active link highlight
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-links a');
  sections.forEach(s => {
    ScrollTrigger.create({
      trigger: s, start: 'top 55%', end: 'bottom 55%',
      onEnter: () => setActiveNav(s.id),
      onEnterBack: () => setActiveNav(s.id),
    });
  });
  function setActiveNav(id) {
    navLinks.forEach(a => { a.classList.remove('active'); });
    const active = document.querySelector(`.nav-links a[href="#${id}"]`);
    if (active) active.classList.add('active');
  }
})();


/* ============================================================
   7. COUNTER ANIMATION
   ============================================================ */
function animateCounter(el) {
  if (!el || el.dataset.animated) return;
  el.dataset.animated = '1';
  const target = parseFloat(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const format = el.dataset.format || 'default';
  const duration = 1800;
  const start = performance.now();

  function easeOut(t) { return 1 - Math.pow(2, -10 * t); }
  function fmt(n) {
    if (format === 'decimal') return n.toFixed(1);
    return Math.round(n).toString();
  }

  function tick(now) {
    const p = Math.min((now - start) / duration, 1);
    el.textContent = fmt(target * easeOut(p)) + suffix;
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = fmt(target) + suffix;
  }
  requestAnimationFrame(tick);
}


/* ============================================================
   8. HUD UPDATE
   ============================================================ */
function updateHUD(zoneName, xp) {
  const zoneEl = document.getElementById('hud-zone-name');
  const fill = document.getElementById('hud-xp');
  if (zoneEl) zoneEl.textContent = 'ZONE: ' + zoneName;
  if (fill && window.gsap) gsap.to(fill, { width: xp + '%', duration: 0.7, ease: 'power2.out' });
  else if (fill) fill.style.width = xp + '%';
  if (xp >= 100) unlockBadge(5, '🗺️', 'Full Explorer', 'You\'ve seen every zone. Legend status!');
}


/* ============================================================
   9. ACHIEVEMENT SYSTEM
   ============================================================ */
const unlockedBadges = new Set();

function unlockBadge(id, icon, title, desc) {
  if (unlockedBadges.has(id)) return;
  unlockedBadges.add(id);

  const hudBadge = document.getElementById('badge-' + id);
  if (hudBadge) hudBadge.classList.add('unlocked');

  const fullBadge = document.getElementById('full-badge-' + id);
  if (fullBadge) {
    fullBadge.classList.add('unlocked');
    const lockEl = document.getElementById('badge-' + id + '-lock');
    if (lockEl) lockEl.textContent = '✅ Unlocked!';
  }
  showToast(icon, title, desc);
}

function showToast(icon, title, desc) {
  const toast = document.getElementById('achievement-toast');
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-title').textContent = title;
  document.getElementById('toast-desc').textContent = desc;
  toast.classList.add('show');
  if (window.gsap) gsap.fromTo(toast, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: 'back.out(1.7)' });
  setTimeout(() => toast.classList.remove('show'), 3500);
}

// Wire project cards on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const badgeMap = {
    '0': { icon: '⚙️', title: 'Workflow Wizard', desc: '40M+ workflows/day — discovered!' },
    '1': { icon: '⚡', title: 'Throughput Beast', desc: '87K req/sec — that\'s insane scale!' },
    '2': { icon: '🛡️', title: 'Zero Downtime',   desc: 'The 250+ services framework revealed!' },
    '3': { icon: '🏛️', title: 'Sys Architect',   desc: 'Security framework explored!' },
  };

  document.querySelectorAll('[data-badge]').forEach(el => {
    const id = el.dataset.badge;
    const bd = badgeMap[id];
    if (!bd) return;

    // Unlock on scroll into view
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          setTimeout(() => unlockBadge(parseInt(id), bd.icon, bd.title, bd.desc), 500);
          observer.disconnect();
        }
      });
    }, { threshold: 0.5 });
    observer.observe(el);

    // Also unlock on click
    el.addEventListener('click', () => unlockBadge(parseInt(id), bd.icon, bd.title, bd.desc));
  });
});


/* ============================================================
   10. BOB INTERACTIONS
   ============================================================ */
(function initBob() {
  const bob = document.getElementById('bob-character');
  const speech = document.getElementById('bob-speech');
  if (!bob || !speech) return;

  const speeches = [
    "Can we build it? YES WE CAN! 🏗️",
    "40M workflows/day? Easy. ⚡",
    "Distributed systems are my bread! 🔧",
    "99.9% uptime, always. 🛡️",
    "Java + Go = unstoppable duo! 💪",
    "Kafka? Already running. 🔥",
    "Kubernetes? On it ☸️",
    "Let's build something great! 🚀",
    "The scaffolding never falls! 🏛️",
    "sidsum53@gmail.com — hire me! 😄",
  ];
  let idx = 0;

  bob.addEventListener('click', () => {
    idx = (idx + 1) % speeches.length;
    speech.textContent = speeches[idx];
    if (window.gsap) gsap.from(speech, { scale: 0.5, opacity: 0, duration: 0.3, ease: 'back.out(2)' });
    spawnConfetti(6);
  });

  setInterval(() => {
    idx = (idx + 1) % speeches.length;
    speech.textContent = speeches[idx];
    if (window.gsap) gsap.from(speech, { opacity: 0, y: 4, duration: 0.3, ease: 'power2.out' });
  }, 5000);
})();


/* ============================================================
   11. KONAMI CODE EASTER EGG
   ============================================================ */
(function initKonami() {
  const code = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let pos = 0;
  document.addEventListener('keydown', (e) => {
    if (e.key === code[pos]) {
      pos++;
      if (pos === code.length) {
        pos = 0;
        document.getElementById('easter-egg-overlay').classList.add('show');
        spawnConfetti(60);
      }
    } else { pos = 0; }
  });
})();


/* ============================================================
   12. CONFETTI SYSTEM
   ============================================================ */
function spawnConfetti(count = 30) {
  const emojis = ['🔨', '⚙️', '🔧', '⚡', '🏗️', '🛡️', '🔩', '⚒️', '🏆', '⭐'];
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.style.cssText = `
        position:fixed; top:-40px; left:${Math.random()*100}vw;
        font-size:${16 + Math.random()*22}px; pointer-events:none;
        z-index:99999; user-select:none;
      `;
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      document.body.appendChild(el);
      if (window.gsap) {
        gsap.to(el, {
          y: window.innerHeight + 100, x: (Math.random()-0.5)*280,
          rotation: (Math.random()-0.5)*720, duration: 2+Math.random()*1.5,
          ease: 'power1.in', onComplete: () => el.remove(),
        });
      } else { setTimeout(() => el.remove(), 3000); }
    }, i * 55);
  }
}


/* ============================================================
   13. 3D TILT ON CARDS
   ============================================================ */
(function initTilt() {
  const cards = document.querySelectorAll('.project-card, .stat-card, .dist-concept-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      if (!window.gsap) return;
      const rect = card.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      gsap.to(card, { rotateY: dx * 5, rotateX: -dy * 5, transformPerspective: 900, duration: 0.3, ease: 'power2.out' });
    });
    card.addEventListener('mouseleave', () => {
      if (window.gsap) gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.5, ease: 'power3.out' });
    });
  });
})();


/* ============================================================
   14. SKILL CHIP SPARKS
   ============================================================ */
(function initChipSparks() {
  document.addEventListener('mouseenter', (e) => {
    if (!e.target || !e.target.classList) return;
    if (!e.target.classList.contains('tool-chip')) return;
    const rect = e.target.getBoundingClientRect();
    createSparks(rect.right - 8, rect.top + rect.height / 2, 4);
  }, true);

  function createSparks(x, y, count) {
    for (let i = 0; i < count; i++) {
      const s = document.createElement('div');
      s.style.cssText = `
        position:fixed; left:${x}px; top:${y}px;
        width:4px; height:4px; border-radius:50%;
        background:var(--yellow); pointer-events:none; z-index:9999;
        box-shadow:0 0 6px var(--orange);
      `;
      document.body.appendChild(s);
      if (window.gsap) {
        const angle = (i / count) * Math.PI * 2;
        const dist = 18 + Math.random() * 18;
        gsap.to(s, { x: Math.cos(angle)*dist, y: Math.sin(angle)*dist, opacity: 0, scale: 0, duration: 0.4+Math.random()*0.2, ease: 'power2.out', onComplete: () => s.remove() });
      } else { setTimeout(() => s.remove(), 500); }
    }
  }
})();


/* ============================================================
   15. HERO GLITCH EFFECT
   ============================================================ */
(function initGlitch() {
  const line2 = document.querySelector('.hero-name .line2');
  if (!line2) return;
  const original = line2.textContent;
  const chars = '!@#$%^&*<>?/\\|{}~`';

  function glitch() {
    let iterations = 0;
    const interval = setInterval(() => {
      line2.textContent = original.split('').map((ch, i) => {
        if (i < iterations) return ch;
        if (ch === ' ') return ' ';
        return chars[Math.floor(Math.random() * chars.length)];
      }).join('');
      if (iterations >= original.length) { clearInterval(interval); line2.textContent = original; }
      iterations += 1.5;
    }, 40);
  }

  document.querySelector('.hero-name')?.addEventListener('mouseenter', glitch);
  setInterval(() => { if (Math.random() < 0.25) glitch(); }, 9000);
})();


/* ============================================================
   16. CONTACT FORM SUBMIT
   ============================================================ */
function submitWorkOrder() {
  const name = document.getElementById('contact-name')?.value.trim();
  const email = document.getElementById('contact-email')?.value.trim();
  const msg = document.getElementById('contact-msg')?.value.trim();

  if (!name || !email || !msg) {
    const btn = document.getElementById('submit-btn');
    if (window.gsap) gsap.to(btn, { x: [-8,8,-8,8,0], duration: 0.4, ease: 'power2.inOut' });
    return;
  }

  const btn = document.getElementById('submit-btn');
  btn.textContent = '✅ SUBMITTED!';
  btn.style.background = 'linear-gradient(135deg, #00E887, #00CC66)';
  btn.style.color = '#000';
  spawnConfetti(20);

  const subject = encodeURIComponent('Portfolio — Work Order from ' + name);
  const body = encodeURIComponent(`From: ${name}\nEmail: ${email}\n\n${msg}`);
  setTimeout(() => { window.location.href = `mailto:sidsum53@gmail.com?subject=${subject}&body=${body}`; }, 800);
  setTimeout(() => { btn.textContent = '📨 SUBMIT WORK ORDER'; btn.style.background = ''; btn.style.color = ''; }, 5000);
}
