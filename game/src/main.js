// Senja Run — main loop and mission logic: fly the five sunset rings in
// order on a limited tank, then land on the home runway before dark.
// Screenshot poses live at #shot1, #shot2 and #shot3 for deterministic shots.
(function () {
  const C = Senja.Config;
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  let width = 1280, height = 720;
  let state = null, game = null, audio = null;
  let lastTimestamp = 0, messageTimer = 0;
  const shotMode = /^#shot[123]$/.test(window.location.hash);

  function freshState() {
    const A = C.aircraft;
    return {
      x: A.startX, z: A.startZ, altitude: A.startAltitude,
      heading: A.startHeading, speed: A.startSpeed,
      bank: 0, pitch: 0, verticalSpeed: 0,
      throttle: A.startThrottle, fuel: 1,
      boostCharge: 1, boosting: false,
    };
  }

  function freshGame() {
    let best = 0;
    try { best = Number(window.localStorage.getItem("senja-run-best")) || 0; } catch (e) { best = 0; }
    return {
      phase: "flying", nextRing: 0, score: 0, best: best,
      elapsed: 0, paused: false, warnedFuel: false,
    };
  }

  // Deterministic poses for screenshots: ring and runway ahead, HUD alive.
  function applyShotPose(hash) {
    state = freshState(); game = freshGame();
    if (hash === "#shot1") {
      Object.assign(state, { x: -90, z: 840, altitude: 152, heading: 0.06,
        bank: -0.20, pitch: 0.05, speed: 64, throttle: 0.62, fuel: 0.86,
        verticalSpeed: 1.4 });
      Object.assign(game, { score: 0, nextRing: 0, elapsed: 18 });
    } else if (hash === "#shot2") {
      Object.assign(state, { x: -30, z: 3340, altitude: 196, heading: -0.34,
        bank: -0.62, pitch: 0.10, speed: 74, throttle: 0.78, fuel: 0.63,
        verticalSpeed: 3.2, boosting: true, boostCharge: 0.72 });
      Object.assign(game, { score: 2300, nextRing: 2, elapsed: 74 });
      Senja.Hud.showMessage("RING 2 CLEAR! +1,000<small>bank left for ring 3 over the river</small>");
    } else {
      Object.assign(state, { x: -175, z: 5720, altitude: 88, heading: 0.13,
        bank: 0.14, pitch: -0.08, speed: 52, throttle: 0.42, fuel: 0.37,
        verticalSpeed: -2.6 });
      Object.assign(game, { score: 5650, nextRing: 5, elapsed: 132 });
      Senja.Hud.showMessage("ALL RINGS CLEAR!<small>final approach — land gentle on the runway</small>");
    }
  }

  function restart() {
    state = freshState(); game = freshGame();
    Senja.Hud.showMessage("SENJA RUN<small>thread ring 1 — A/D bank · W/S throttle · Shift boost</small>");
    messageTimer = 3.6;
  }

  function resizeCanvas() {
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = width; canvas.height = height;
  }

  // --- tiny WebAudio engine hum and chimes, created on first input --------
  function ensureAudio() {
    if (audio || shotMode) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const context = new AC();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sawtooth"; oscillator.frequency.value = 72;
      const filter = context.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = 420;
      oscillator.connect(filter); filter.connect(gain);
      gain.gain.value = 0.0; gain.connect(context.destination);
      oscillator.start();
      audio = { context, oscillator, gain };
    } catch (e) { audio = null; }
  }

  function playChime(notes) {
    if (!audio) return;
    const t0 = audio.context.currentTime;
    notes.forEach(function (freq, i) {
      const osc = audio.context.createOscillator();
      const gain = audio.context.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.16, t0 + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + i * 0.11 + 0.34);
      osc.connect(gain); gain.connect(audio.context.destination);
      osc.start(t0 + i * 0.11); osc.stop(t0 + i * 0.11 + 0.4);
    });
  }

  function updateAudio() {
    if (!audio) return;
    const target = game.phase === "flying" && !game.paused
      ? 0.015 + state.throttle * 0.045 : 0.0;
    audio.gain.gain.setTargetAtTime(target, audio.context.currentTime, 0.12);
    audio.oscillator.frequency.setTargetAtTime(
      58 + state.throttle * 66 + (state.boosting ? 26 : 0),
      audio.context.currentTime, 0.12);
  }

  // --- flight model ---------------------------------------------------------
  function stepFlight(dt) {
    const controls = Senja.Input.readControls();
    const A = C.aircraft;
    state.bank = Senja.lerp(state.bank, controls.bank * A.maxBank, Math.min(1, dt * 3.4));
    state.pitch = Senja.lerp(state.pitch, controls.pitch * 0.55, Math.min(1, dt * 2.6));
    state.throttle = Senja.clamp(state.throttle + controls.throttleDelta * dt * 0.55, 0, 1);
    state.heading += Math.sin(state.bank) * A.turnRate * dt *
      Senja.clamp(state.speed / 62, 0.55, 1.35);

    state.boosting = controls.boost && state.boostCharge > 0.02 && state.fuel > 0;
    state.boostCharge = Senja.clamp(state.boostCharge +
      (state.boosting ? -dt / A.boostSeconds : dt / (A.boostSeconds * 2.4)), 0, 1);

    const enginePower = state.fuel > 0 ? state.throttle : 0;
    const targetSpeed = 24 + enginePower * (A.maxSpeed - 24) +
      (state.boosting ? 34 : 0) - state.pitch * 26;
    state.speed = Senja.lerp(state.speed, targetSpeed, Math.min(1, dt * 0.55));
    state.speed = Senja.clamp(state.speed, 12, 168);

    const stallSink = state.speed < A.stallSpeed
      ? (A.stallSpeed - state.speed) * 0.55 : 0;
    state.verticalSpeed = state.pitch * A.climbRate - stallSink +
      (state.boosting ? 3 : 0);
    state.altitude += state.verticalSpeed * dt;
    state.altitude = Math.min(state.altitude, 620);
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;

    if (state.fuel > 0) {
      state.fuel = Math.max(0, state.fuel -
        dt * (0.25 + enginePower) / A.fuelSeconds * 1.25);
    }
    if (state.fuel < 0.22 && !game.warnedFuel) {
      game.warnedFuel = true;
      Senja.Hud.showMessage("LOW FUEL<small>ease the throttle — the runway is waiting</small>");
      messageTimer = 2.6; playChime([392, 392]);
    }
    if (state.fuel === 0 && state.altitude > 4) {
      Senja.Hud.showMessage("ENGINE QUIET<small>glide her home, pilot</small>");
      messageTimer = Math.max(messageTimer, 0.4);
    }
    game.elapsed += dt;
    checkRingCapture();
    checkGroundContact();
    checkCourseBounds();
  }

  function checkRingCapture() {
    if (game.nextRing >= C.rings.length) return;
    const ring = C.rings[game.nextRing];
    const dx = state.x - ring.x, dz = state.z - ring.z;
    const dy = state.altitude - ring.altitude;
    const distance = Math.hypot(dx, dz, dy);
    if (distance < ring.radius * 0.98) {
      const centreBonus = distance < ring.radius * 0.38
        ? C.scoring.ringCentreBonus : 0;
      const gained = C.scoring.ring + centreBonus;
      game.score += gained;
      game.nextRing += 1;
      state.boostCharge = Math.min(1, state.boostCharge + 0.35);
      playChime([659, 880, 1318]);
      if (game.nextRing >= C.rings.length) {
        Senja.Hud.showMessage("ALL RINGS CLEAR! +" + gained.toLocaleString("en-US") +
          "<small>now land on the runway, slow and gentle</small>");
      } else {
        Senja.Hud.showMessage("RING " + game.nextRing + " CLEAR! +" +
          gained.toLocaleString("en-US") + (centreBonus ? " (dead centre!)" : "") +
          "<small>next ring is marked in gold</small>");
      }
      messageTimer = 2.8;
    }
  }

  function checkGroundContact() {
    if (state.altitude > 2.5) return;
    const R = C.runway;
    const onRunway = Math.abs(state.x - R.x) < R.width / 2 &&
      Math.abs(state.z - R.z) < R.length / 2;
    const headingError = Math.abs(((state.heading + Math.PI) % (Math.PI * 2)) - Math.PI);
    const gentle = state.verticalSpeed > -9 && state.speed < 60;
    if (onRunway && gentle && headingError < 0.4) {
      const fuelBonus = Math.round(state.fuel * 100) * C.scoring.fuelBonusPerPercent;
      const ringBonus = game.nextRing * 250;
      game.score += C.scoring.landing + fuelBonus + ringBonus;
      game.phase = "landed";
      state.altitude = 2.5; state.speed = 0; state.boosting = false;
      saveBest(); playChime([523, 659, 784, 1046]);
      Senja.Hud.showMessage("TOUCHDOWN! 🏆 " + game.score.toLocaleString("en-US") +
        "<small>" + game.nextRing + "/5 rings · fuel bonus " + fuelBonus +
        " · time " + Senja.Hud.formatTime(game.elapsed) + " · press R to fly again</small>");
    } else {
      game.phase = "crashed";
      state.altitude = Math.max(0, state.altitude); state.boosting = false;
      saveBest(); playChime([196, 147, 98]);
      Senja.Hud.showMessage("CRASHED INTO THE DUSK<small>" +
        (onRunway ? "too fast or too steep for the runway" :
          "that was farmland, not the runway") +
        " · score " + game.score.toLocaleString("en-US") + " · press R to retry</small>");
    }
    messageTimer = 999;
  }

  function checkCourseBounds() {
    if (Math.abs(state.x) > 3600 || state.z < -1200 || state.z > 9800) {
      Senja.Hud.showMessage("TURN BACK<small>the sunset course is behind you</small>");
      messageTimer = Math.max(messageTimer, 0.5);
    }
  }

  function saveBest() {
    game.best = Math.max(game.best, game.score);
    try { window.localStorage.setItem("senja-run-best", String(game.best)); } catch (e) { /* private mode */ }
  }

  // --- frame rendering -------------------------------------------------------
  function drawReticleAndSpeedLines(time) {
    const cx = width / 2, cy = height * 0.42;
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 22, cy);
    ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 34, cy);
    ctx.moveTo(cx, cy - 34); ctx.lineTo(cx, cy - 22);
    ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
    if (state.speed > 96) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2.4;
      for (let i = 0; i < 14; i++) {
        const angle = Senja.hash2(i, Math.floor(time * 9)) * Math.PI * 2;
        const r0 = Math.min(width, height) * 0.34;
        const r1 = r0 + 60 + Senja.hash2(i, 5) * 90;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0 * 0.7);
        ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1 * 0.7);
        ctx.stroke();
      }
    }
    // Gentle vignette keeps the eye on the aircraft and the next ring.
    const vignette = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.42,
      cx, cy, Math.max(width, height) * 0.78);
    vignette.addColorStop(0, "rgba(20,8,40,0)");
    vignette.addColorStop(1, "rgba(20,8,40,0.42)");
    ctx.fillStyle = vignette; ctx.fillRect(0, 0, width, height);
  }

  function frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
    lastTimestamp = timestamp;
    const time = timestamp / 1000;
    if (!shotMode && game.phase === "flying" && !game.paused) stepFlight(dt);
    if (messageTimer > 0 && messageTimer < 900) {
      messageTimer -= dt;
      if (messageTimer <= 0) Senja.Hud.clearMessage();
    }
    const project = Senja.World.drawWorld(ctx, state, game, width, height, time);
    Senja.Aircraft.drawGroundShadow(ctx, state, project);
    Senja.Aircraft.drawAircraft(ctx, state, width, height, time);
    drawReticleAndSpeedLines(time);
    Senja.Hud.updateHud(state, game);
    Senja.Hud.updateTargetTag(state, game, project, width, height);
    updateAudio();
    window.requestAnimationFrame(frame);
  }

  function onAction(action) {
    ensureAudio();
    if (action === "restart" && !shotMode) restart();
    if (action === "pause" && game.phase === "flying") {
      game.paused = !game.paused;
      if (game.paused) Senja.Hud.showMessage("PAUSED<small>press P to keep flying</small>");
      else Senja.Hud.clearMessage();
    }
    if (action === "confirm" && game.phase !== "flying" && !shotMode) restart();
  }

  Senja.Hud.grabElements();
  Senja.Input.attach(canvas, onAction);
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pointerdown", ensureAudio);
  resizeCanvas();
  if (shotMode) applyShotPose(window.location.hash);
  else restart();
  window.requestAnimationFrame(frame);
})();
