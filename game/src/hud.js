// Senja Run — HUD: altitude / speed / heading readouts, a compass strip, a
// mini artificial horizon, fuel / throttle / boost gauges and the target tag.
window.Senja = window.Senja || {};

Senja.Hud = (function () {
  const el = {};
  let compassCtx = null, horizonCtx = null;

  function grabElements() {
    const ids = ["hud-mission", "hud-heading-label", "hud-score-value", "hud-rings",
      "hud-timer", "hud-altitude", "hud-speed", "hud-vspeed", "hud-fuel-text",
      "hud-fuel-fill", "hud-throttle-text", "hud-throttle-fill", "hud-boost-text",
      "hud-boost-fill", "hud-message", "hud-target"];
    for (const id of ids) el[id] = document.getElementById(id);
    compassCtx = document.getElementById("hud-compass").getContext("2d");
    horizonCtx = document.getElementById("hud-horizon").getContext("2d");
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function drawCompassStrip(headingDeg) {
    const ctx = compassCtx, w = 320, h = 34;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(10,16,40,0.55)"; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const firstTick = Math.floor((headingDeg - 70) / 5) * 5;
    for (let tick = firstTick; tick <= headingDeg + 70; tick += 5) {
      const offset = tick - headingDeg;
      const deg = ((tick % 360) + 360) % 360;
      const x = w / 2 + offset * 2.1;
      const major = deg % 30 === 0;
      ctx.strokeStyle = major ? "#ffd98a" : "rgba(255,255,255,0.55)";
      ctx.lineWidth = major ? 2.4 : 1.2;
      ctx.beginPath(); ctx.moveTo(x, h - 4); ctx.lineTo(x, h - (major ? 15 : 9)); ctx.stroke();
      if (deg % 45 === 0) {
        ctx.fillStyle = deg === 0 ? "#ffd23f" : "#ffffff";
        ctx.font = "900 15px Verdana, sans-serif";
        ctx.fillText(Senja.compassPoint(deg), x, 10);
      } else if (major) {
        ctx.fillStyle = "rgba(255,233,196,0.85)";
        ctx.font = "700 10px Verdana, sans-serif";
        ctx.fillText(String(deg / 10), x, 10);
      }
    }
    ctx.fillStyle = "#ff7847";
    ctx.beginPath();
    ctx.moveTo(w / 2 - 7, 0); ctx.lineTo(w / 2 + 7, 0); ctx.lineTo(w / 2, 10);
    ctx.closePath(); ctx.fill();
  }

  function drawArtificialHorizon(state) {
    const ctx = horizonCtx, size = 118, c = size / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2); ctx.clip();
    ctx.translate(c, c);
    ctx.rotate(-state.bank);
    ctx.translate(0, state.pitch * 46);
    const sky = ctx.createLinearGradient(0, -c, 0, 0);
    sky.addColorStop(0, "#3a6fd8"); sky.addColorStop(1, "#9fd4ff");
    ctx.fillStyle = sky; ctx.fillRect(-size, -size, size * 2, size);
    const ground = ctx.createLinearGradient(0, 0, 0, c);
    ground.addColorStop(0, "#b07a3d"); ground.addColorStop(1, "#6e4a26");
    ctx.fillStyle = ground; ctx.fillRect(-size, 0, size * 2, size);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-size, 0); ctx.lineTo(size, 0); ctx.stroke();
    ctx.lineWidth = 1.6;
    for (const step of [-30, -15, 15, 30]) {
      const wLine = step % 30 === 0 ? 30 : 18;
      ctx.beginPath(); ctx.moveTo(-wLine, step); ctx.lineTo(wLine, step); ctx.stroke();
    }
    ctx.restore();
    // Fixed aircraft symbol in the middle of the instrument.
    ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(c - 34, c); ctx.lineTo(c - 11, c); ctx.lineTo(c - 11, c + 7);
    ctx.moveTo(c + 34, c); ctx.lineTo(c + 11, c); ctx.lineTo(c + 11, c + 7);
    ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(c, c, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 10px Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("ATT", c, size - 9);
  }

  function missionText(game) {
    if (game.phase === "landed") return "MISSION COMPLETE — welcome home before dark!";
    if (game.phase === "crashed") return "MISSION FAILED — press R to fly again";
    if (game.nextRing < Senja.Config.rings.length) {
      return "MISSION: fly through ring " + (game.nextRing + 1) +
        " of " + Senja.Config.rings.length;
    }
    return "MISSION: land on the runway — gentle, slow, centred";
  }

  function updateHud(state, game) {
    const headingDeg = Senja.degrees(state.heading);
    el["hud-altitude"].textContent = Math.max(0, Math.round(state.altitude));
    el["hud-speed"].textContent = Math.round(state.speed * 3.6);
    el["hud-vspeed"].textContent = (state.verticalSpeed >= 0 ? "+" : "") +
      state.verticalSpeed.toFixed(1);
    el["hud-heading-label"].textContent =
      "HDG " + String(headingDeg).padStart(3, "0") + "° " + Senja.compassPoint(headingDeg);
    el["hud-score-value"].textContent = game.score.toLocaleString("en-US");
    el["hud-rings"].textContent = "RINGS " + Senja.Config.rings.map(function (_, i) {
      return i < game.nextRing ? "●" : i === game.nextRing ? "◉" : "○";
    }).join("");
    el["hud-timer"].textContent = "TIME " + formatTime(game.elapsed) +
      "  ·  BEST " + game.best.toLocaleString("en-US");
    el["hud-mission"].textContent = missionText(game);
    const fuelPct = Math.round(state.fuel * 100);
    el["hud-fuel-text"].textContent = fuelPct + "%";
    el["hud-fuel-fill"].style.width = fuelPct + "%";
    el["hud-fuel-fill"].style.background =
      fuelPct < 22 ? "linear-gradient(90deg,#ff3b30,#ff7847)" : "";
    const throttlePct = Math.round(state.throttle * 100);
    el["hud-throttle-text"].textContent = throttlePct + "%";
    el["hud-throttle-fill"].style.width = throttlePct + "%";
    const boostPct = Math.round(state.boostCharge * 100);
    el["hud-boost-text"].textContent = state.boosting ? "BOOSTING!" :
      boostPct > 25 ? "READY" : "CHARGING";
    el["hud-boost-fill"].style.width = boostPct + "%";
    drawCompassStrip(headingDeg);
    drawArtificialHorizon(state);
  }

  function showMessage(html) { el["hud-message"].innerHTML = html; }
  function clearMessage() { el["hud-message"].innerHTML = ""; }

  // A floating tag pinned to the next ring (or the runway threshold).
  function updateTargetTag(state, game, project, width, height) {
    const tag = el["hud-target"];
    let target, label;
    if (game.nextRing < Senja.Config.rings.length) {
      const ring = Senja.Config.rings[game.nextRing];
      target = ring; label = "▼ RING " + (game.nextRing + 1);
    } else {
      const R = Senja.Config.runway;
      target = { x: R.x, z: R.z - R.length / 2, altitude: 12 };
      label = "▼ RUNWAY";
    }
    const dx = target.x - state.x, dz = target.z - state.z;
    const distance = Math.round(Math.hypot(dx, dz));
    const p = project(target.x, target.altitude, target.z);
    let x = width / 2, y = height * 0.30;
    if (p) {
      x = Senja.clamp(p.x, 90, width - 90);
      y = Senja.clamp(p.y, 110, height - 170);
    } else {
      // Behind us: pin the tag to the side we should turn toward.
      const rel = Math.atan2(dx, dz) - state.heading;
      x = width / 2 + Math.sin(rel) * width * 0.38;
    }
    tag.style.left = x + "px";
    tag.style.top = y + "px";
    tag.textContent = label + " · " + distance + " m";
    tag.style.display = game.phase === "flying" ? "block" : "none";
  }

  return { grabElements, updateHud, showMessage, clearMessage, updateTargetTag, formatTime };
})();
