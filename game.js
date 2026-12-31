// Boing! Critter Playground — Main Game Engine

(() => {
  const STORAGE_KEY = "boing_critters_v1";
  const MAX_CRITTERS = 10;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const sound = new SoundEngine();

  // DOM Elements
  const splash = document.getElementById("splash");
  const playBtn = document.getElementById("playBtn");
  const playgroundHud = document.getElementById("playgroundHud");
  const studioHud = document.getElementById("studioHud");
  const openStudioBtn = document.getElementById("openStudioBtn");
  const discoBtn = document.getElementById("discoBtn");
  const soundBtn = document.getElementById("soundBtn");
  const soundOnIcon = document.getElementById("soundOnIcon");
  const soundOffIcon = document.getElementById("soundOffIcon");
  const clearCloudsBtn = document.getElementById("clearCloudsBtn");
  const clearCrittersBtn = document.getElementById("clearCrittersBtn");
  const starMeterBtn = document.getElementById("starMeterBtn");
  const starFill = document.getElementById("starFill");
  const toolBtns = Array.from(document.querySelectorAll(".tool-btn"));

  const studioBackBtn = document.getElementById("studioBackBtn");
  const diceBtn = document.getElementById("diceBtn");
  const saveCritterBtn = document.getElementById("saveCritterBtn");
  const studioTabs = Array.from(document.querySelectorAll(".tab-btn"));
  const studioOptions = document.getElementById("studioOptions");
  const critterRoster = document.getElementById("critterRoster");

  // Layout / World metrics
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let groundY = height - 122;

  // Game State
  let mode = "splash"; // "splash" | "play" | "studio"
  let tool = "hand"; // "hand" | "treat" | "bubble" | "cloud" | "egg"
  let skyModes = ["day", "sunset", "night", "rainbow"];
  let skyIndex = 0;
  let disco = false;
  let time = 0;
  let starProgress = 0;
  let starGoal = 24;
  let starReady = false;
  let brushSoundStep = 0;
  let screenShake = 0;

  // Entities
  let critters = [];
  let treats = [];
  let bubbles = [];
  let clouds = []; // player-drawn bouncy rainbow clouds
  let eggs = [];
  let particles = [];
  let bgClouds = [];
  let bgStars = [];
  let flowers = [];
  let mushroomPad = { x: 0, y: 0, r: 58, bounce: 0 };

  // Pointer / Interaction
  let pointer = { x: width / 2, y: height / 2, down: false, prevX: width / 2, prevY: height / 2 };
  let draggedCritter = null;
  let dragOffset = { x: 0, y: 0 };
  let lastDrawPos = null;
  let lastBubbleTime = 0;
  let lastTreatTime = 0;

  // Studio State
  let studioSpec = makeRandomSpec();
  let editingCritterId = null;
  let studioTab = "shape";
  let studioJump = { y: 0, vy: 0, sx: 1, sy: 1, vsx: 0, vsy: 0, mouth: 0, arm: 0, blink: 0, blinkTimer: 2 };

  // Sun clickable hitbox
  function getSunPos() {
    return { x: width * 0.82, y: Math.max(105, height * 0.17), r: Math.min(54, Math.max(38, width * 0.05)) };
  }

  // Persistence
  function saveCritters() {
    updateCrittersBtnVisibility();
    try {
      const specs = critters.map((c) => c.spec);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(specs));
    } catch (_) {}
  }

  function loadCritterSpecs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, MAX_CRITTERS);
      }
    } catch (_) {}
    return makeStarterSpecs();
  }

  function createCritterEntity(spec, x, y) {
    const r = Math.min(56, Math.max(40, width * 0.052));
    const entity = new CritterEntity(spec, x, y, r);
    entity.onCloudBounce = (cr, cl) => {
      sound.boing(cr.pitchMul * 1.05);
      spawnBurst(cl.x, cl.y - 10, 8, "sparkle");
      addStar(1);
    };
    return entity;
  }

  function initWorld() {
    resize();
    // Background clouds
    bgClouds = Array.from({ length: 5 }, (_, i) => ({
      x: (i / 5) * width + Math.random() * 120,
      y: 65 + Math.random() * (height * 0.28),
      scale: 0.7 + Math.random() * 0.65,
      speed: 8 + Math.random() * 10,
    }));
    // Stars for night mode
    bgStars = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.65,
      r: 1.5 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
    }));
    // Meadow flowers
    const flowerColors = ["#ff7eb6", "#ffd43b", "#ffffff", "#b280ff", "#ff922b"];
    flowers = Array.from({ length: 16 }, () => ({
      xNorm: 0.04 + Math.random() * 0.92,
      yOff: 14 + Math.random() * 58,
      color: flowerColors[Math.floor(Math.random() * flowerColors.length)],
      size: 6 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
    }));

    // Load or create starter critters
    const specs = loadCritterSpecs();
    critters = specs.map((spec, idx) => {
      const span = Math.min(width * 0.65, specs.length * 140);
      const startX = width * 0.5 - span / 2 + (specs.length === 1 ? 0 : (idx / (specs.length - 1)) * span);
      return createCritterEntity(spec, startX, groundY - 90 - idx * 25);
    });
    updateCrittersBtnVisibility();

    // Welcome gentle bubbles in the meadow
    for (let i = 0; i < 6; i++) {
      spawnBubble(width * (0.18 + Math.random() * 0.64), groundY * (0.28 + Math.random() * 0.45));
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    groundY = height - (width < 600 ? 112 : 126);
    mushroomPad.x = Math.min(width - 96, Math.max(96, width * 0.16));
    mushroomPad.y = groundY + 4;
    mushroomPad.r = Math.min(60, Math.max(44, width * 0.055));

    const newR = Math.min(56, Math.max(40, width * 0.052));
    critters.forEach((c) => {
      c.r = newR;
      c.baseR = newR;
      c.x = Math.max(c.r, Math.min(width - c.r, c.x));
      if (c.y > groundY - c.r) c.y = groundY - c.r;
    });
  }

  window.addEventListener("resize", resize);

  // ---------- Spawners & Particles ----------
  const TREAT_TYPES = ["strawberry", "donut", "cupcake", "apple", "watermelon", "cookie", "star"];

  function spawnTreat(x, y, forceType = null) {
    if (treats.length > 26) treats.shift();
    treats.push({
      type: forceType || TREAT_TYPES[Math.floor(Math.random() * TREAT_TYPES.length)],
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: -90 - Math.random() * 80,
      rot: (Math.random() - 0.5) * 0.6,
      vrot: (Math.random() - 0.5) * 3,
      r: forceType === "star" ? 26 : 22,
      scale: 0.1,
    });
    sound.note(sound.pentatonic[Math.floor(Math.random() * 6)], 0.1, 0.06, "triangle");
  }

  function spawnBubble(x, y) {
    if (bubbles.length > 34) bubbles.shift();
    const r = 18 + Math.random() * 26;
    bubbles.push({
      x,
      y,
      r,
      vx: (Math.random() - 0.5) * 50,
      vy: -32 - Math.random() * 48,
      hue: Math.random() * 360,
      wobble: Math.random() * Math.PI * 2,
      scale: 0.1,
    });
  }

  function popBubble(idx) {
    const b = bubbles[idx];
    if (!b) return;
    bubbles.splice(idx, 1);
    const sizeNorm = Math.min(1, Math.max(0, (b.r - 18) / 26));
    sound.pop(sizeNorm);
    spawnBurst(b.x, b.y, 10, "bubble", b.hue);
    addStar(1);
  }

  function spawnEgg(x, y) {
    if (eggs.length >= 4) return;
    const spots = [
      ["#ff7eb6", "#4dabf7", "#69db7c"],
      ["#ffd43b", "#b280ff", "#ff785a"],
      ["#38d9c0", "#ff7eb6", "#ffd43b"],
    ][Math.floor(Math.random() * 3)];
    eggs.push({
      x: Math.max(60, Math.min(width - 60, x)),
      y: Math.min(y, groundY - 42),
      vx: 0,
      vy: -120,
      r: 42,
      taps: 0,
      shake: 0,
      colors: spots,
      wobble: 0,
    });
    sound.boing(1.25);
    spawnBurst(x, y, 8, "sparkle");
  }

  function spawnBurst(x, y, count = 12, kind = "confetti", hue = null) {
    const palette = ["#ff5d8f", "#ffd43b", "#62ec79", "#4db8ff", "#b280ff", "#ff922b"];
    for (let i = 0; i < count; i++) {
      if (particles.length > 260) break;
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = kind === "heart" ? 50 + Math.random() * 70 : 90 + Math.random() * 240;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === "heart" ? 90 : kind === "confetti" ? 130 : 20),
        life: kind === "confetti" ? 1.5 + Math.random() * 0.8 : 0.65 + Math.random() * 0.45,
        maxLife: kind === "confetti" ? 2.1 : 1.0,
        size: kind === "confetti" ? 7 + Math.random() * 6 : kind === "heart" ? 12 + Math.random() * 6 : 5 + Math.random() * 6,
        color: hue !== null ? `hsl(${(hue + i * 24) % 360}, 92%, 72%)` : palette[Math.floor(Math.random() * palette.length)],
        kind,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  function addStar(amount = 1) {
    if (starReady) return;
    starProgress = Math.min(starGoal, starProgress + amount);
    const pct = Math.max(8, (starProgress / starGoal) * 100);
    starFill.style.width = pct + "%";
    if (starProgress >= starGoal) {
      starReady = true;
      starMeterBtn.classList.add("ready");
      sound.skyChime();
    }
  }

  function triggerPartyPinata() {
    starProgress = 0;
    starReady = false;
    starMeterBtn.classList.remove("ready");
    starFill.style.width = "8%";
    sound.fanfare();
    screenShake = 10;

    // Giant rainbow confetti shower!
    for (let i = 0; i < 6; i++) {
      spawnBurst(width * (0.15 + i * 0.14), height * (0.18 + Math.random() * 0.25), 16, "confetti");
    }
    // Rain golden star treats!
    for (let i = 0; i < 8; i++) {
      spawnTreat(width * (0.12 + Math.random() * 0.76), 60 + Math.random() * 100, "star");
    }
    // Every critter jumps for joy!
    critters.forEach((c) => c.bounce(480 + Math.random() * 140));
  }

  // ---------- UI Wiring ----------
  playBtn.addEventListener("click", () => {
    sound.unlock();
    sound.fanfare();
    splash.classList.add("hidden");
    playgroundHud.classList.remove("hidden");
    mode = "play";
    critters.forEach((c, i) => {
      setTimeout(() => c.bounce(380 + Math.random() * 110), i * 110);
    });
    spawnBurst(width / 2, height / 2, 24, "confetti");
  });

  toolBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sound.unlock();
      sound.uiPop();
      tool = btn.dataset.tool;
      toolBtns.forEach((b) => b.classList.toggle("active", b === btn));
      updateBroomVisibility();
    });
  });

  function updateBroomVisibility() {
    clearCloudsBtn.classList.toggle("hidden", tool !== "cloud" && clouds.length === 0);
  }

  function updateCrittersBtnVisibility() {
    clearCrittersBtn.classList.toggle("hidden", critters.length === 0);
  }

  clearCloudsBtn.addEventListener("click", () => {
    sound.uiPop();
    clouds.forEach((cl) => spawnBurst(cl.x, cl.y, 4, "sparkle"));
    clouds = [];
    updateBroomVisibility();
  });

  clearCrittersBtn.addEventListener("click", () => {
    sound.unlock();
    sound.uiPop();
    critters.forEach((cr) => spawnBurst(cr.x, cr.y, 8, "sparkle"));
    releasePointer();
    critters = [];
    saveCritters();
  });

  discoBtn.addEventListener("click", () => {
    sound.unlock();
    disco = !disco;
    discoBtn.classList.toggle("active", disco);
    if (disco) {
      sound.startDisco();
      spawnBurst(width / 2, 120, 22, "confetti");
      critters.forEach((c) => c.bounce(420));
    } else {
      sound.stopDisco();
      sound.uiPop();
    }
  });

  soundBtn.addEventListener("click", () => {
    sound.unlock();
    const muted = sound.toggleMute();
    soundOnIcon.classList.toggle("hidden", muted);
    soundOffIcon.classList.toggle("hidden", !muted);
    if (!muted) {
      sound.uiPop();
      if (disco) sound.startDisco();
    }
  });

  starMeterBtn.addEventListener("click", () => {
    sound.unlock();
    if (starReady) {
      triggerPartyPinata();
    } else {
      sound.uiPop();
      spawnBurst(width / 2, 46, 10, "sparkle");
      // Tiny preview hop
      critters.forEach((c) => c.bounce(220));
    }
  });

  // Studio Open / Close
  openStudioBtn.addEventListener("click", () => {
    sound.unlock();
    sound.uiPop();
    openStudio(null);
  });

  function openStudio(existingSpec) {
    mode = "studio";
    playgroundHud.classList.add("hidden");
    studioHud.classList.remove("hidden");
    if (existingSpec) {
      studioSpec = { ...existingSpec };
      editingCritterId = existingSpec.id;
    } else {
      studioSpec = makeRandomSpec();
      editingCritterId = null;
    }
    triggerStudioBounce();
    renderRoster();
    renderStudioOptions();
  }

  function closeStudio() {
    mode = "play";
    studioHud.classList.add("hidden");
    playgroundHud.classList.remove("hidden");
    updateBroomVisibility();
  }

  studioBackBtn.addEventListener("click", () => {
    sound.uiPop();
    closeStudio();
  });

  diceBtn.addEventListener("click", () => {
    sound.giggle(0.9 + Math.random() * 0.5);
    studioSpec = { ...makeRandomSpec(), id: editingCritterId || "c_" + Math.random().toString(36).slice(2, 9) };
    triggerStudioBounce();
    spawnBurst(width / 2, height * 0.44, 18, "confetti");
    renderStudioOptions();
  });

  saveCritterBtn.addEventListener("click", () => {
    sound.fanfare();
    if (editingCritterId) {
      const target = critters.find((c) => c.spec.id === editingCritterId);
      if (target) {
        target.spec = { ...studioSpec };
        target.bounce(520);
        spawnBurst(target.x, target.y, 24, "confetti");
      }
    } else {
      if (critters.length >= MAX_CRITTERS) {
        // Gently retire the oldest critter to keep playground smooth
        critters.shift();
      }
      const newCr = createCritterEntity(studioSpec, width * (0.28 + Math.random() * 0.44), 210);
      newCr.bounce(180);
      critters.push(newCr);
      spawnBurst(newCr.x, newCr.y, 28, "confetti");
    }
    saveCritters();
    addStar(4);
    closeStudio();
  });

  function triggerStudioBounce() {
    studioJump.vy = -250;
    studioJump.sx = 0.8;
    studioJump.sy = 1.24;
    studioJump.mouth = 0.9;
    studioJump.arm = 1.1;
  }

  studioTabs.forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      sound.uiPop();
      studioTab = tabBtn.dataset.tab;
      studioTabs.forEach((b) => b.classList.toggle("active", b === tabBtn));
      renderStudioOptions();
    });
  });

  function makeMiniCanvas(spec, size = 46) {
    const c = document.createElement("canvas");
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = size + "px";
    c.style.height = size + "px";
    const cctx = c.getContext("2d");
    cctx.translate(size, size + 3);
    drawCritterVector(cctx, spec, size * 0.62, { time: 0 });
    return c;
  }

  function renderRoster() {
    critterRoster.innerHTML = "";
    critters.forEach((cr) => {
      const btn = document.createElement("button");
      btn.className = "roster-item" + (editingCritterId === cr.spec.id ? " selected" : "");
      btn.setAttribute("aria-label", "Edit critter");
      btn.appendChild(makeMiniCanvas(cr.spec, 42));
      btn.addEventListener("click", (e) => {
        if (e.target.classList.contains("roster-del")) return;
        sound.giggle(cr.pitchMul);
        editingCritterId = cr.spec.id;
        studioSpec = { ...cr.spec };
        triggerStudioBounce();
        renderRoster();
        renderStudioOptions();
      });

      const del = document.createElement("span");
      del.className = "roster-del";
      del.textContent = "×";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        sound.pop(0.3);
        critters = critters.filter((item) => item.spec.id !== cr.spec.id);
        if (editingCritterId === cr.spec.id) {
          editingCritterId = null;
          studioSpec = makeRandomSpec();
        }
        saveCritters();
        renderRoster();
        renderStudioOptions();
      });
      btn.appendChild(del);
      critterRoster.appendChild(btn);
    });
  }

  function renderStudioOptions() {
    studioOptions.innerHTML = "";

    const addOption = (isSelected, childEl, onClick) => {
      const b = document.createElement("button");
      b.className = "opt-btn" + (isSelected ? " selected" : "");
      b.appendChild(childEl);
      b.addEventListener("click", () => {
        sound.giggle(0.95 + Math.random() * 0.45);
        onClick();
        triggerStudioBounce();
        spawnBurst(width / 2, height * 0.44, 10, "sparkle");
        renderStudioOptions();
      });
      studioOptions.appendChild(b);
    };

    if (studioTab === "shape") {
      CRITTER_PARTS.shapes.forEach((sh) => {
        const preview = { ...studioSpec, shape: sh, hat: "none", wings: false, pattern: "none" };
        addOption(studioSpec.shape === sh, makeMiniCanvas(preview, 44), () => {
          studioSpec.shape = sh;
        });
      });
    } else if (studioTab === "color") {
      CRITTER_PARTS.colors.forEach((col) => {
        const sw = document.createElement("div");
        sw.className = "color-swatch";
        sw.style.background =
          col.id === "rainbow"
            ? "conic-gradient(#ff6b9d, #ffd43b, #62ec79, #4dabf7, #b280ff, #ff6b9d)"
            : col.hex;
        addOption(studioSpec.color === col.id, sw, () => {
          studioSpec.color = col.id;
        });
      });
      // Patterns right alongside colors for simplicity!
      CRITTER_PARTS.patterns.forEach((pat) => {
        const preview = {
          ...studioSpec,
          color: studioSpec.color === "cream" ? "sky" : studioSpec.color,
          pattern: pat,
          hat: "none",
          wings: false,
          eyes: "happy",
          mouth: "tiny",
        };
        const el = makeMiniCanvas(preview, 42);
        addOption(studioSpec.pattern === pat, el, () => {
          studioSpec.pattern = pat;
        });
      });
    } else if (studioTab === "eyes") {
      CRITTER_PARTS.eyes.forEach((ey) => {
        const preview = { ...studioSpec, eyes: ey, hat: "none", wings: false, shape: "blob" };
        addOption(studioSpec.eyes === ey, makeMiniCanvas(preview, 44), () => {
          studioSpec.eyes = ey;
        });
      });
    } else if (studioTab === "mouth") {
      CRITTER_PARTS.mouths.forEach((mo) => {
        const preview = { ...studioSpec, mouth: mo, hat: "none", wings: false, shape: "blob" };
        addOption(studioSpec.mouth === mo, makeMiniCanvas(preview, 44), () => {
          studioSpec.mouth = mo;
        });
      });
    } else if (studioTab === "hat") {
      CRITTER_PARTS.hats.forEach((ht) => {
        const preview = { ...studioSpec, hat: ht, wings: false };
        addOption(studioSpec.hat === ht, makeMiniCanvas(preview, 44), () => {
          studioSpec.hat = ht;
        });
      });
      // Wings toggle button!
      const wingPreview = { ...studioSpec, wings: true, hat: "none" };
      addOption(!!studioSpec.wings, makeMiniCanvas(wingPreview, 44), () => {
        studioSpec.wings = !studioSpec.wings;
      });
    }
  }

  // ---------- Pointer Events (works smoothly for mouse, touch, trackpad) ----------
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    sound.unlock();
    const pos = getCanvasPos(e);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.prevX = pos.x;
    pointer.prevY = pos.y;
    pointer.down = true;
    canvas.setPointerCapture(e.pointerId);

    // Studio mode: tickle the giant critter!
    if (mode === "studio") {
      const cx = width / 2;
      const cy = height * 0.46;
      if (Math.hypot(pos.x - cx, pos.y - cy) < Math.min(width, height) * 0.23) {
        sound.giggle(0.95 + Math.random() * 0.45);
        triggerStudioBounce();
        spawnBurst(pos.x, pos.y, 12, "heart");
      }
      return;
    }

    if (mode !== "play") return;

    // 1. Clicking the smiling Sun/Moon cycles the sky theme!
    const sun = getSunPos();
    if (Math.hypot(pos.x - sun.x, pos.y - sun.y) < sun.r * 1.25) {
      skyIndex = (skyIndex + 1) % skyModes.length;
      sound.skyChime();
      spawnBurst(sun.x, sun.y, 18, "sparkle");
      return;
    }

    // 2. Clicking a bubble pops it in ANY tool!
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      if (Math.hypot(pos.x - b.x, pos.y - b.y) < b.r + 14) {
        popBubble(i);
        return;
      }
    }

    // 3. Clicking an egg cracks it in ANY tool!
    for (let i = eggs.length - 1; i >= 0; i--) {
      const eg = eggs[i];
      if (Math.hypot(pos.x - eg.x, pos.y - eg.y) < eg.r + 18) {
        crackEgg(i);
        return;
      }
    }

    // 4. Clicking the mushroom trampoline bounces nearby critters!
    if (Math.hypot(pos.x - mushroomPad.x, pos.y - (mushroomPad.y - mushroomPad.r * 0.3)) < mushroomPad.r * 1.1) {
      mushroomPad.bounce = 1;
      sound.boing(0.9);
      spawnBurst(mushroomPad.x, mushroomPad.y - 24, 10, "sparkle");
      critters.forEach((c) => {
        if (Math.abs(c.x - mushroomPad.x) < mushroomPad.r * 2.4) c.bounce(640);
      });
      return;
    }

    // 5. Tool-specific actions
    if (tool === "hand") {
      // Grab topmost critter under pointer
      for (let i = critters.length - 1; i >= 0; i--) {
        const cr = critters[i];
        if (Math.hypot(pos.x - cr.x, pos.y - cr.y) < cr.r * 1.22) {
          draggedCritter = cr;
          cr.dragging = true;
          dragOffset.x = cr.x - pos.x;
          dragOffset.y = cr.y - pos.y;
          cr.squash(0.84, 1.22);
          cr.sleeping = false;
          cr.idleTime = 0;
          sound.giggle(cr.pitchMul);
          spawnBurst(pos.x, pos.y, 6, "heart");
          addStar(1);
          // Bring to front
          critters.splice(i, 1);
          critters.push(cr);
          return;
        }
      }
      // Empty meadow tap = cheerful sparkle & pop!
      sound.note(sound.pentatonic[Math.floor(Math.random() * sound.pentatonic.length)], 0.16, 0.08, "sine");
      spawnBurst(pos.x, pos.y, 8, "sparkle");
    } else if (tool === "treat") {
      spawnTreat(pos.x, pos.y);
      lastTreatTime = performance.now();
    } else if (tool === "bubble") {
      spawnBubble(pos.x, pos.y);
      spawnBubble(pos.x + (Math.random() - 0.5) * 28, pos.y + (Math.random() - 0.5) * 22);
      sound.note(sound.pentatonic[4 + Math.floor(Math.random() * 4)], 0.12, 0.06, "sine");
      lastBubbleTime = performance.now();
    } else if (tool === "cloud") {
      addCloudNode(pos.x, pos.y);
      lastDrawPos = { x: pos.x, y: pos.y };
      updateBroomVisibility();
    } else if (tool === "egg") {
      spawnEgg(pos.x, pos.y);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const pos = getCanvasPos(e);
    pointer.prevX = pointer.x;
    pointer.prevY = pointer.y;
    pointer.x = pos.x;
    pointer.y = pos.y;

    if (!pointer.down || mode !== "play") return;

    if (draggedCritter) {
      draggedCritter.x = pos.x + dragOffset.x;
      draggedCritter.y = Math.min(groundY - draggedCritter.r, pos.y + dragOffset.y);
      draggedCritter.vx = (pointer.x - pointer.prevX) * 28;
      draggedCritter.vy = (pointer.y - pointer.prevY) * 28;
      return;
    }

    const now = performance.now();
    if (tool === "treat" && now - lastTreatTime > 150) {
      spawnTreat(pos.x, pos.y);
      lastTreatTime = now;
    } else if (tool === "bubble" && now - lastBubbleTime > 65) {
      spawnBubble(pos.x, pos.y);
      lastBubbleTime = now;
    } else if (tool === "cloud" && lastDrawPos) {
      if (Math.hypot(pos.x - lastDrawPos.x, pos.y - lastDrawPos.y) > 28) {
        addCloudNode(pos.x, pos.y);
        lastDrawPos = { x: pos.x, y: pos.y };
      }
    }
  });

  function releasePointer() {
    pointer.down = false;
    lastDrawPos = null;
    if (draggedCritter) {
      draggedCritter.dragging = false;
      // Gentle speed cap for kid-friendly physics
      draggedCritter.vx = Math.max(-680, Math.min(680, draggedCritter.vx));
      draggedCritter.vy = Math.max(-740, Math.min(680, draggedCritter.vy));
      draggedCritter = null;
    }
  }

  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);

  // Keyboard fun (Space = jump party!, 1-5 = tools)
  window.addEventListener("keydown", (e) => {
    if (mode !== "play") return;
    if (e.code === "Space") {
      e.preventDefault();
      sound.boing(1.1);
      critters.forEach((c) => c.bounce(440 + Math.random() * 140));
      spawnBurst(width / 2, groundY - 120, 14, "confetti");
    }
    const map = { Digit1: "hand", Digit2: "treat", Digit3: "bubble", Digit4: "cloud", Digit5: "egg" };
    if (map[e.code]) {
      tool = map[e.code];
      toolBtns.forEach((b) => b.classList.toggle("active", b.dataset.tool === tool));
      sound.uiPop();
      updateBroomVisibility();
    }
  });

  function addCloudNode(x, y) {
    if (y > groundY - 40) return;
    if (clouds.length > 90) clouds.shift();
    clouds.push({
      x,
      y,
      r: 26 + Math.random() * 10,
      hue: (brushSoundStep * 28) % 360,
      bounce: 0,
    });
    sound.shimmer(brushSoundStep++);
    spawnBurst(x, y, 3, "sparkle");
  }

  function crackEgg(idx) {
    const eg = eggs[idx];
    if (!eg) return;
    eg.taps++;
    eg.shake = 1;
    eg.vy = -190;
    if (eg.taps < 3) {
      sound.crack(eg.taps);
      spawnBurst(eg.x, eg.y, 7, "sparkle");
      addStar(1);
    } else {
      // HATCH!
      eggs.splice(idx, 1);
      sound.fanfare();
      screenShake = 8;
      spawnBurst(eg.x, eg.y, 32, "confetti");
      if (critters.length >= MAX_CRITTERS) {
        critters.shift();
      }
      const hatched = createCritterEntity(makeRandomSpec(), eg.x, eg.y - 10);
      hatched.bounce(540);
      critters.push(hatched);
      saveCritters();
      addStar(5);
    }
  }

  // ---------- Update Loop ----------
  let lastTime = performance.now();

  function update(dt) {
    time += dt;
    screenShake = Math.max(0, screenShake - dt * 28);
    mushroomPad.bounce = Math.max(0, mushroomPad.bounce - dt * 4);

    // Drift background clouds
    bgClouds.forEach((c) => {
      c.x += c.speed * dt;
      if (c.x > width + 140) {
        c.x = -140;
        c.y = 65 + Math.random() * (height * 0.28);
      }
    });

    // Studio preview critter animation
    if (mode === "studio") {
      studioJump.vy += 1250 * dt;
      studioJump.y += studioJump.vy * dt;
      if (studioJump.y > 0) {
        studioJump.y = 0;
        if (studioJump.vy > 180) {
          studioJump.sx = 1.24;
          studioJump.sy = 0.78;
        }
        studioJump.vy = 0;
      }
      studioJump.vsx += ((1 - studioJump.sx) * 190 - studioJump.vsx * 14) * dt;
      studioJump.vsy += ((1 - studioJump.sy) * 190 - studioJump.vsy * 14) * dt;
      studioJump.sx += studioJump.vsx * dt;
      studioJump.sy += studioJump.vsy * dt;
      studioJump.mouth = Math.max(0, studioJump.mouth - dt * 1.4);
      studioJump.arm = Math.max(0, studioJump.arm - dt * 1.4);
      studioJump.blinkTimer -= dt;
      if (studioJump.blinkTimer <= 0) {
        studioJump.blink = 0.14;
        studioJump.blinkTimer = 2.4 + Math.random() * 3.5;
      }
      if (studioJump.blink > 0) studioJump.blink -= dt;
    }

    // Playground physics
    const bounds = { left: 10, right: width - 10, top: 20, groundY, width };
    const skyMode = skyModes[skyIndex];

    // Update treats
    for (let i = treats.length - 1; i >= 0; i--) {
      const tr = treats[i];
      tr.scale = Math.min(1, tr.scale + dt * 7);
      tr.vy += 760 * dt;
      tr.x += tr.vx * dt;
      tr.y += tr.vy * dt;
      tr.rot += tr.vrot * dt;
      tr.vx *= Math.pow(0.4, dt);

      if (tr.y > groundY - tr.r * 0.72) {
        tr.y = groundY - tr.r * 0.72;
        tr.vy = Math.abs(tr.vy) > 120 ? -tr.vy * 0.35 : 0;
        tr.vrot *= 0.6;
      }
      if (tr.x < tr.r) { tr.x = tr.r; tr.vx = Math.abs(tr.vx) * 0.6; }
      if (tr.x > width - tr.r) { tr.x = width - tr.r; tr.vx = -Math.abs(tr.vx) * 0.6; }

      // Check if a critter eats it!
      for (const cr of critters) {
        if (Math.hypot(cr.x - tr.x, cr.y - tr.y) < cr.r + tr.r * 0.6) {
          sound.chomp();
          cr.squash(1.34, 0.74);
          cr.mouthOpen = 1;
          cr.happyTimer = 1;
          cr.sleeping = false;
          cr.idleTime = 0;
          spawnBurst(tr.x, tr.y, 7, "heart");
          treats.splice(i, 1);
          addStar(1);
          break;
        }
      }
    }

    // Update bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.scale = Math.min(1, b.scale + dt * 6);
      b.wobble += dt * 3;
      b.x += (b.vx + Math.sin(b.wobble) * 18) * dt;
      b.y += b.vy * dt;
      if (b.y < -b.r * 2) {
        bubbles.splice(i, 1);
        continue;
      }
      // Critters jumping pop bubbles!
      for (const cr of critters) {
        if (!cr.dragging && cr.vy < -60 && Math.hypot(cr.x - b.x, cr.y - b.y) < cr.r + b.r * 0.6) {
          popBubble(i);
          break;
        }
      }
    }

    // Update rainbow trampoline clouds decay
    clouds.forEach((cl) => {
      cl.bounce = Math.max(0, cl.bounce - dt * 5);
    });

    // Update eggs
    for (const eg of eggs) {
      eg.vy += 900 * dt;
      eg.y += eg.vy * dt;
      eg.shake = Math.max(0, eg.shake - dt * 4);
      eg.wobble = Math.sin(time * 4) * 0.06;
      if (eg.y > groundY - eg.r) {
        eg.y = groundY - eg.r;
        eg.vy = Math.abs(eg.vy) > 150 ? -eg.vy * 0.35 : 0;
      }
    }

    // Update critters
    critters.forEach((cr) => {
      cr.update(dt, bounds, pointer, treats, bubbles, skyMode, disco, clouds);
      // Permanent meadow mushroom trampoline!
      if (!cr.dragging && cr.vy > 40) {
        const dx = Math.abs(cr.x - mushroomPad.x);
        if (dx < mushroomPad.r * 1.1 && cr.y + cr.r > mushroomPad.y - mushroomPad.r * 0.6 && cr.y < mushroomPad.y) {
          cr.y = mushroomPad.y - mushroomPad.r * 0.6 - cr.r;
          cr.bounce(640);
          mushroomPad.bounce = 1;
          sound.boing(cr.pitchMul * 0.9);
          spawnBurst(mushroomPad.x, mushroomPad.y - mushroomPad.r * 0.5, 10, "sparkle");
          addStar(1);
        }
      }
    });

    // Soft critter-to-critter squishy bumping
    for (let i = 0; i < critters.length; i++) {
      for (let j = i + 1; j < critters.length; j++) {
        const a = critters[i];
        const b = critters[j];
        if (a.dragging || b.dragging) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const minDist = (a.r + b.r) * 0.88;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push * 0.5;
          b.x += nx * push * 0.5;
          a.vx -= nx * 35;
          b.vx += nx * 35;
          if (Math.abs(ny) > 0.3) {
            a.vy -= ny * 22;
            b.vy += ny * 22;
          }
        }
      }
    }

    // Gentle ambient bubble so meadow always feels alive
    if (mode === "play" && bubbles.length < 5 && Math.random() < dt * 0.5) {
      spawnBubble(width * (0.1 + Math.random() * 0.8), groundY - 30);
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      if (p.kind === "confetti") {
        p.vy += 320 * dt;
        p.vx *= Math.pow(0.55, dt);
        p.rot += p.vrot * dt;
      } else if (p.kind === "heart") {
        p.vy -= 40 * dt;
        p.vx *= Math.pow(0.4, dt);
      } else {
        p.vy += 120 * dt;
        p.vx *= Math.pow(0.3, dt);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  // ---------- Render Helpers ----------
  function drawSkyAndMeadow() {
    const skyMode = skyModes[skyIndex];
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    if (skyMode === "sunset") {
      grad.addColorStop(0, "#ff7b89");
      grad.addColorStop(0.55, "#ffb86c");
      grad.addColorStop(1, "#ffe89e");
    } else if (skyMode === "night") {
      grad.addColorStop(0, "#1d2252");
      grad.addColorStop(0.6, "#3b3a82");
      grad.addColorStop(1, "#6f59b5");
    } else if (skyMode === "rainbow") {
      grad.addColorStop(0, "#ff99cc");
      grad.addColorStop(0.28, "#ffe48f");
      grad.addColorStop(0.56, "#9ef7b8");
      grad.addColorStop(0.82, "#8fd6ff");
      grad.addColorStop(1, "#cdb4ff");
    } else {
      grad.addColorStop(0, "#4ec5ff");
      grad.addColorStop(0.62, "#9ae0ff");
      grad.addColorStop(1, "#e0f7ff");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Night twinkling stars
    if (skyMode === "night" || disco) {
      bgStars.forEach((s) => {
        const a = 0.45 + 0.55 * Math.sin(time * 3 + s.phase);
        ctx.fillStyle = `rgba(255, 252, 210, ${disco ? a * 0.7 : a})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Rainbow arch in rainbow mode
    if (skyMode === "rainbow") {
      const rColors = ["#ff6b8a", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#b197fc"];
      const rBase = Math.min(width, height) * 0.62;
      ctx.save();
      ctx.globalAlpha = 0.35;
      rColors.forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(width * 0.5, groundY + 40, rBase - i * 21, Math.PI, 0);
        ctx.stroke();
      });
      ctx.restore();
    }

    // Disco rotating rainbow spotlights!
    if (disco) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const originX = (width / 5) * (i + 1);
        const ang = Math.sin(time * 2.4 + i * 1.7) * 0.55;
        ctx.save();
        ctx.translate(originX, 0);
        ctx.rotate(ang);
        const lg = ctx.createLinearGradient(0, 0, 0, height);
        const hue = (time * 90 + i * 85) % 360;
        lg.addColorStop(0, `hsla(${hue}, 95%, 68%, 0.34)`);
        lg.addColorStop(1, `hsla(${hue}, 95%, 68%, 0)`);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(18, 0);
        ctx.lineTo(130, height);
        ctx.lineTo(-130, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Smiling Sun / Moon (interactive!)
    const sun = getSunPos();
    ctx.save();
    ctx.translate(sun.x, sun.y);
    if (skyMode === "night") {
      // Soft glowing moon
      ctx.fillStyle = "rgba(255, 248, 196, 0.2)";
      ctx.beginPath();
      ctx.arc(0, 0, sun.r * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff5b8";
      ctx.beginPath();
      ctx.arc(0, 0, sun.r * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#323273";
      ctx.beginPath();
      ctx.arc(sun.r * 0.34, -sun.r * 0.14, sun.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      // Cute sleepy eye on moon
      ctx.strokeStyle = "#8a6d1f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-sun.r * 0.36, -sun.r * 0.04, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Rotating sun rays
      ctx.save();
      ctx.rotate(time * 0.35);
      ctx.fillStyle = skyMode === "sunset" ? "rgba(255, 224, 120, 0.55)" : "rgba(255, 232, 95, 0.55)";
      for (let i = 0; i < 10; i++) {
        ctx.rotate((Math.PI * 2) / 10);
        ctx.beginPath();
        ctx.roundRect(-7, -sun.r * 1.38, 14, sun.r * 0.36, 7);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = skyMode === "sunset" ? "#ffcf56" : "#ffe042";
      ctx.strokeStyle = "#e6a100";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, sun.r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Happy sun face
      ctx.fillStyle = "#7a4e00";
      ctx.beginPath();
      ctx.arc(-sun.r * 0.28, -sun.r * 0.08, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sun.r * 0.28, -sun.r * 0.08, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7a4e00";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, sun.r * 0.04, sun.r * 0.22, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    // Fluffy background clouds
    bgClouds.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = skyMode === "night" ? "rgba(180, 175, 235, 0.32)" : "rgba(255, 255, 255, 0.86)";
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.arc(-28, 10, 22, 0, Math.PI * 2);
      ctx.arc(28, 10, 22, 0, Math.PI * 2);
      ctx.arc(0, 16, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Distant rolling hills
    const hillBack = skyMode === "night" ? "#2e575e" : skyMode === "sunset" ? "#6ec07a" : "#7ee081";
    const hillFront = skyMode === "night" ? "#234a43" : skyMode === "sunset" ? "#54ad65" : "#56cf64";
    ctx.fillStyle = hillBack;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 10);
    ctx.quadraticCurveTo(width * 0.25, groundY - 95, width * 0.55, groundY - 18);
    ctx.quadraticCurveTo(width * 0.82, groundY - 105, width, groundY - 22);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Main meadow ground
    ctx.fillStyle = hillFront;
    ctx.beginPath();
    ctx.moveTo(0, groundY - 6);
    ctx.quadraticCurveTo(width * 0.5, groundY - 26, width, groundY - 6);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Cute soft grass rim stripe
    ctx.fillStyle = skyMode === "night" ? "#2e6357" : "#7be37d";
    ctx.beginPath();
    ctx.moveTo(0, groundY - 2);
    ctx.quadraticCurveTo(width * 0.5, groundY - 20, width, groundY - 2);
    ctx.lineTo(width, groundY + 18);
    ctx.quadraticCurveTo(width * 0.5, groundY + 2, 0, groundY + 18);
    ctx.closePath();
    ctx.fill();

    // Meadow daisies
    flowers.forEach((f) => {
      const fx = f.xNorm * width;
      const fy = groundY + f.yOff;
      const sway = Math.sin(time * 2.2 + f.phase) * 3;
      ctx.save();
      ctx.translate(fx + sway, fy);
      ctx.fillStyle = f.color;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * f.size * 0.65, Math.sin(a) * f.size * 0.65, f.size * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffd43b";
      ctx.beginPath();
      ctx.arc(0, 0, f.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Bouncy Mushroom Trampoline Pad!
    drawMushroomPad();
  }

  function drawMushroomPad() {
    const b = mushroomPad.bounce;
    const sx = 1 + Math.sin(b * Math.PI) * 0.25;
    const sy = 1 - Math.sin(b * Math.PI) * 0.28;
    const r = mushroomPad.r;
    ctx.save();
    ctx.translate(mushroomPad.x, mushroomPad.y + 8);
    ctx.scale(sx, sy);

    // Stem
    ctx.fillStyle = "#fff4d9";
    ctx.strokeStyle = "#5c3d2e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, -r * 0.5, r * 0.68, r * 0.62, 12);
    ctx.fill();
    ctx.stroke();

    // Bouncy polka-dot cap
    ctx.fillStyle = "#ff4d6d";
    ctx.beginPath();
    ctx.arc(0, -r * 0.36, r * 0.88, Math.PI, 0);
    ctx.quadraticCurveTo(r * 0.88, -r * 0.14, 0, -r * 0.14);
    ctx.quadraticCurveTo(-r * 0.88, -r * 0.14, -r * 0.88, -r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White polka dots
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-r * 0.42, -r * 0.55, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.34, -r * 0.58, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -r * 0.88, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRainbowClouds() {
    clouds.forEach((cl) => {
      const s = 1 + Math.sin(cl.bounce * Math.PI) * 0.32;
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(s, s);
      // Soft rainbow glow halo
      ctx.fillStyle = `hsla(${cl.hue}, 95%, 72%, 0.42)`;
      ctx.beginPath();
      ctx.arc(0, 0, cl.r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      // White fluffy cloud puff
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, cl.r * 0.82, 0, Math.PI * 2);
      ctx.arc(-cl.r * 0.45, cl.r * 0.16, cl.r * 0.54, 0, Math.PI * 2);
      ctx.arc(cl.r * 0.45, cl.r * 0.16, cl.r * 0.54, 0, Math.PI * 2);
      ctx.fill();
      // Rainbow stripe
      ctx.strokeStyle = `hsl(${cl.hue}, 92%, 65%)`;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, cl.r * 0.32, cl.r * 0.45, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawTreat(tr) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.rotate(tr.rot);
    ctx.scale(tr.scale, tr.scale);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "#4d2b2b";
    ctx.lineWidth = 3;

    if (tr.type === "strawberry") {
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.quadraticCurveTo(0, -16, 14, -8);
      ctx.quadraticCurveTo(15, 14, 0, 20);
      ctx.quadraticCurveTo(-15, 14, -14, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffe066";
      [[-5, 2], [5, 0], [0, 9]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = "#2f9e44";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.lineTo(0, -9);
      ctx.lineTo(8, -11);
      ctx.stroke();
    } else if (tr.type === "donut") {
      ctx.fillStyle = "#f2c185";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff7eb6";
      ctx.beginPath();
      ctx.arc(0, -1, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8fd6ff";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(-9, -8, 4, 2.5);
      ctx.fillStyle = "#62ec79";
      ctx.fillRect(6, -6, 4, 2.5);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-2, 9, 4, 2.5);
    } else if (tr.type === "cupcake") {
      ctx.fillStyle = "#ffcf70";
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-9, 17);
      ctx.lineTo(9, 17);
      ctx.lineTo(12, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff92c2";
      ctx.beginPath();
      ctx.arc(0, -2, 13, Math.PI, 0);
      ctx.quadraticCurveTo(14, 5, 0, 5);
      ctx.quadraticCurveTo(-14, 5, -13, -2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(0, -16, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (tr.type === "apple") {
      ctx.fillStyle = "#ff595e";
      ctx.beginPath();
      ctx.arc(-5, 2, 12, 0, Math.PI * 2);
      ctx.moveTo(17, 2);
      ctx.arc(5, 2, 12, 0, Math.PI * 2);
      ctx.save();
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
      ctx.fill();
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(2, -16);
      ctx.stroke();
      ctx.fillStyle = "#51cf66";
      ctx.beginPath();
      ctx.ellipse(8, -13, 6, 3.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (tr.type === "watermelon") {
      ctx.fillStyle = "#37b24d";
      ctx.beginPath();
      ctx.arc(0, -6, 20, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff5c77";
      ctx.beginPath();
      ctx.arc(0, -6, 15, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2b1d2e";
      [[-5, 2], [0, 5], [5, 2]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tr.type === "star") {
      ctx.fillStyle = "#ffd43b";
      ctx.strokeStyle = "#b86b00";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? 21 : 10;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Cookie
      ctx.fillStyle = "#e0a96d";
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5c341a";
      [[-6, -5], [6, -4], [-4, 6], [6, 6], [0, 0]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawBubble(b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(b.scale, b.scale);
    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
    g.addColorStop(0, "rgba(255,255,255,0.65)");
    g.addColorStop(0.65, `hsla(${b.hue}, 90%, 82%, 0.25)`);
    g.addColorStop(1, `hsla(${(b.hue + 80) % 360}, 95%, 70%, 0.6)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `hsla(${(b.hue + 140) % 360}, 90%, 88%, 0.85)`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Gloss arc
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.68, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();
    ctx.restore();
  }

  function drawEgg(eg) {
    ctx.save();
    ctx.translate(eg.x, eg.y + eg.r * 0.85);
    const shakeRot = Math.sin(time * 48) * eg.shake * 0.28 + eg.wobble;
    ctx.rotate(shakeRot);
    ctx.translate(0, -eg.r * 0.85);

    ctx.fillStyle = "#fff9db";
    ctx.strokeStyle = "#8a5a00";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -eg.r);
    ctx.bezierCurveTo(eg.r * 0.72, -eg.r, eg.r * 0.96, -eg.r * 0.1, eg.r * 0.88, eg.r * 0.42);
    ctx.bezierCurveTo(eg.r * 0.82, eg.r * 0.95, -eg.r * 0.82, eg.r * 0.95, -eg.r * 0.88, eg.r * 0.42);
    ctx.bezierCurveTo(-eg.r * 0.96, -eg.r * 0.1, -eg.r * 0.72, -eg.r, 0, -eg.r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Polka dots
    ctx.fillStyle = eg.colors[0];
    ctx.beginPath(); ctx.arc(-14, -8, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = eg.colors[1];
    ctx.beginPath(); ctx.arc(15, 10, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = eg.colors[2];
    ctx.beginPath(); ctx.arc(-10, 22, 7, 0, Math.PI * 2); ctx.fill();

    // Zigzag cracks!
    if (eg.taps >= 1) {
      ctx.strokeStyle = "#5c3400";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.lineTo(-6, 4);
      ctx.lineTo(4, -6);
      if (eg.taps >= 2) {
        ctx.lineTo(14, 6);
        ctx.lineTo(24, -2);
        ctx.moveTo(-6, 4);
        ctx.lineTo(-2, 18);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach((p) => {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === "confetti") {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else if (p.kind === "heart") {
        const s = p.size * 0.5;
        ctx.fillStyle = "#ff4d7d";
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s * 1.4, 0, -s * 1.2, -s * 1.2, 0, -s * 0.4);
        ctx.bezierCurveTo(s * 1.2, -s * 1.2, s * 1.4, 0, 0, s);
        ctx.fill();
      } else if (p.kind === "bubble") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Sparkle star
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? p.size : p.size * 0.35;
          const ang = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function render() {
    ctx.save();
    if (screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    drawSkyAndMeadow();

    if (mode === "studio") {
      // Soft stage veil so studio critter pops wonderfully
      ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
      ctx.fillRect(0, 0, width, height);

      // Glowing spotlight circle behind the critter
      const cx = width / 2;
      const cy = height * 0.46;
      const sr = Math.min(width, height) * 0.21;
      const glow = ctx.createRadialGradient(cx, cy, sr * 0.2, cx, cy, sr * 1.25);
      glow.addColorStop(0, "rgba(255,255,255,0.88)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, sr * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Contact shadow
      ctx.fillStyle = "rgba(50, 90, 60, 0.2)";
      ctx.beginPath();
      ctx.ellipse(cx, cy + sr * 0.85, sr * 0.65, sr * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Giant live customizable critter!
      const dx = pointer.x - cx;
      const dy = pointer.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      ctx.save();
      ctx.translate(cx, cy + studioJump.y + sr * 0.72);
      ctx.scale(studioJump.sx, studioJump.sy);
      ctx.translate(0, -sr * 0.72);
      drawCritterVector(ctx, studioSpec, sr * 0.78, {
        time,
        lookX: dx / d,
        lookY: dy / d,
        blink: studioJump.blink > 0,
        mouthOpen: studioJump.mouth,
        armWave: studioJump.arm,
        disco: false,
      });
      ctx.restore();

      drawParticles();
      ctx.restore();
      return;
    }

    // Playground rendering order
    drawRainbowClouds();
    treats.forEach(drawTreat);
    eggs.forEach(drawEgg);
    critters.forEach((cr) => cr.draw(ctx, time, disco, groundY));
    bubbles.forEach(drawBubble);
    drawParticles();

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Kick off!
  initWorld();
  requestAnimationFrame(loop);
})();
