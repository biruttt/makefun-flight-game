// Senja Run — world rendering: sunset sky, layered mountains, patchwork
// farmland, a winding river, a lamplit town, the runway and the target rings.
// Everything is drawn with a simple chase-camera perspective projection.
window.Senja = window.Senja || {};

Senja.World = (function () {
  const C = Senja.Config, P = C.palette;

  // Project a world point (x east, y up, z north) to screen space.
  function createProjector(state, width, height) {
    const sinH = Math.sin(state.heading), cosH = Math.cos(state.heading);
    const horizonY = height * C.world.horizonRatio + state.pitch * 170;
    const cameraAltitude = state.altitude + C.world.cameraHeight;
    return function project(x, y, z) {
      const dx = x - state.x, dz = z - state.z;
      const forward = dx * sinH + dz * cosH;
      const right = dx * cosH - dz * sinH;
      if (forward < 12) return null;
      const scale = C.world.focalLength / forward;
      return {
        x: width / 2 + right * scale,
        y: horizonY + (cameraAltitude - y) * scale,
        scale: scale, forward: forward,
      };
    };
  }

  function drawSky(ctx, state, width, height, time) {
    const horizonY = height * C.world.horizonRatio + state.pitch * 170;
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
    grad.addColorStop(0, P.skyTop); grad.addColorStop(0.45, P.skyMid);
    grad.addColorStop(0.78, P.skyLow); grad.addColorStop(1, P.skyHorizon);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, width, horizonY + 42);
    drawStars(ctx, width, horizonY);
    drawSun(ctx, state, width, horizonY);
    drawClouds(ctx, state, width, horizonY, time);
    drawMountainLayer(ctx, state, width, horizonY, 0.25, 120, P.mountainFar, 3);
    drawMountainLayer(ctx, state, width, horizonY, 0.5, 92, P.mountainMid, 7);
    drawMountainLayer(ctx, state, width, horizonY, 0.9, 58, P.mountainNear, 13);
  }

  function drawStars(ctx, width, horizonY) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 70; i++) {
      const x = Senja.hash2(i, 1) * width, y = Senja.hash2(i, 2) * horizonY * 0.42;
      ctx.globalAlpha = 0.25 + Senja.hash2(i, 3) * 0.7;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawSun(ctx, state, width, horizonY) {
    // The sun hangs low in the north-west, so it greets you down the course.
    let rel = (-0.62 - state.heading) % (Math.PI * 2);
    if (rel > Math.PI) rel -= Math.PI * 2;
    if (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.25) return;
    const x = width / 2 + Math.tan(rel) * C.world.focalLength;
    const y = horizonY - 86, r = 54;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, r * 4.2);
    glow.addColorStop(0, "rgba(255,240,190,0.95)");
    glow.addColorStop(0.25, P.sunGlow); glow.addColorStop(1, "rgba(255,140,60,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r * 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.sunCore;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,170,90,0.85)";
    ctx.beginPath(); ctx.arc(x, y + r * 0.45, r * 0.92, 0, Math.PI); ctx.fill();
  }

  function drawClouds(ctx, state, width, horizonY, time) {
    for (let i = 0; i < 16; i++) {
      const seed = Senja.hash2(i, 21);
      let x = ((seed * 1.6 - state.heading * (0.12 + seed * 0.1) + time * 0.004) % 1.6);
      if (x < 0) x += 1.6;
      x = x * width - width * 0.3;
      const y = 36 + Senja.hash2(i, 22) * horizonY * 0.62;
      const w = 90 + Senja.hash2(i, 23) * 190, h = w * 0.20;
      ctx.fillStyle = i % 3 ? "rgba(255,150,130,0.34)" : "rgba(255,205,160,0.42)";
      for (let puff = 0; puff < 5; puff++) {
        ctx.beginPath();
        ctx.ellipse(x + (puff - 2) * w * 0.22, y - Math.abs(puff - 2) * -h * 0.16,
          w * (0.30 - Math.abs(puff - 2) * 0.045), h, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(120,60,110,0.35)";
      ctx.beginPath(); ctx.ellipse(x, y + h * 0.55, w * 0.52, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawMountainLayer(ctx, state, width, horizonY, parallax, peak, colour, seed) {
    const offset = state.heading * parallax * 420 + state.x * parallax * 0.05;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.moveTo(-40, horizonY + 42);
    const step = 54;
    for (let x = -40; x <= width + step; x += step) {
      const n = Math.floor((x + offset) / step);
      const ridge = 0.30 + 0.55 * Math.abs(Math.sin(n * 0.7 + seed)) +
        Senja.hash2(n, seed) * 0.45;
      const h = peak * ridge;
      ctx.lineTo(x + step * (0.3 + Senja.hash2(n, seed + 2) * 0.4), horizonY + 30 - h);
      ctx.lineTo(x + step, horizonY + 34 - peak * (0.18 + Senja.hash2(n, seed + 1) * 0.3));
    }
    ctx.lineTo(width + 40, horizonY + 42); ctx.closePath(); ctx.fill();
    // Sunset rim-light along the ridge.
    ctx.strokeStyle = "rgba(255,170,100,0.5)"; ctx.lineWidth = 2; ctx.stroke();
  }

  // The river snakes across the valley floor.
  function riverCentreX(z) { return -520 + 720 * Math.sin(z * 0.00085) + 180 * Math.sin(z * 0.0021); }

  function drawFarmland(ctx, state, project, width, height) {
    const sinH = Math.sin(state.heading), cosH = Math.cos(state.heading);
    const rows = [];
    for (let d = 55; d < C.world.viewDistance; d *= 1.16) rows.push(d);
    rows.push(C.world.viewDistance);
    const horizonY = height * C.world.horizonRatio + state.pitch * 170;
    ctx.fillStyle = "#4c7a3e"; ctx.fillRect(0, horizonY, width, height - horizonY);
    for (let r = rows.length - 2; r >= 0; r--) {
      const dNear = rows[r], dFar = rows[r + 1];
      const spread = 240 + dFar * 1.35, cols = 22;
      for (let cix = 0; cix < cols; cix++) {
        const latNear0 = -spread + (2 * spread * cix) / cols;
        const latNear1 = -spread + (2 * spread * (cix + 1)) / cols;
        const spreadNear = 240 + dNear * 1.35;
        const l0 = -spreadNear + (2 * spreadNear * cix) / cols;
        const l1 = -spreadNear + (2 * spreadNear * (cix + 1)) / cols;
        const midD = (dNear + dFar) / 2, midL = (l0 + l1) / 2;
        const wx = state.x + sinH * midD + cosH * midL;
        const wz = state.z + cosH * midD - sinH * midL;
        const cellX = Math.floor(wx / C.world.fieldCell);
        const cellZ = Math.floor(wz / C.world.fieldCell);
        const corners = [
          project(state.x + sinH * dNear + cosH * l0, 0, state.z + cosH * dNear - sinH * l0),
          project(state.x + sinH * dNear + cosH * l1, 0, state.z + cosH * dNear - sinH * l1),
          project(state.x + sinH * dFar + cosH * latNear1, 0, state.z + cosH * dFar - sinH * latNear1),
          project(state.x + sinH * dFar + cosH * latNear0, 0, state.z + cosH * dFar - sinH * latNear0),
        ];
        if (corners.some(function (p) { return !p; })) continue;
        const pick = Math.floor(Senja.hash2(cellX, cellZ) * P.fields.length);
        ctx.fillStyle = P.fields[pick];
        ctx.beginPath();
        ctx.moveTo(corners[0].x, corners[0].y);
        for (let k = 1; k < 4; k++) ctx.lineTo(corners[k].x, corners[k].y);
        ctx.closePath(); ctx.fill();
        // Distance haze melts the far fields into the sunset.
        const haze = Senja.clamp(dFar / C.world.viewDistance, 0, 1) * 0.55;
        ctx.fillStyle = "rgba(255,150,90," + haze.toFixed(3) + ")"; ctx.fill();
        ctx.strokeStyle = "rgba(46,74,38,0.35)"; ctx.lineWidth = 1; ctx.stroke();
      }
    }
  }

  function drawRiver(ctx, state, project) {
    // A true ribbon on the ground, wide near the camera and thin far away.
    const left = [], right = [];
    for (let z = state.z - 300; z < state.z + C.world.viewDistance; z += 150) {
      const cx = riverCentreX(z);
      const a = project(cx - 34, 1, z), b = project(cx + 34, 1, z);
      if (a && b) { left.push(a); right.push(b); }
    }
    if (left.length > 1) {
      ctx.fillStyle = P.river;
      ctx.beginPath();
      ctx.moveTo(left[0].x, left[0].y);
      for (const p of left) ctx.lineTo(p.x, p.y);
      for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(220,245,255,0.55)"; ctx.lineWidth = 2; ctx.stroke();
    }
    // Sparkles where the low sun catches the water.
    ctx.fillStyle = P.riverSparkle;
    for (let z = state.z; z < state.z + 3600; z += 230) {
      const p = project(riverCentreX(z) + 18 * Math.sin(z), 2, z);
      if (p && p.scale > 0.08) {
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 26 * p.scale + 3, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawTrees(ctx, state, project) {
    const cell = 230;
    const gx0 = Math.floor((state.x - 1700) / cell), gx1 = Math.floor((state.x + 1700) / cell);
    const gz0 = Math.floor((state.z - 200) / cell), gz1 = Math.floor((state.z + 3400) / cell);
    const trees = [];
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      if (Senja.hash2(gx * 3, gz * 7) < 0.62) continue;
      const x = gx * cell + Senja.hash2(gx, gz) * 150;
      const z = gz * cell + Senja.hash2(gz, gx) * 150;
      if (Math.abs(x - riverCentreX(z)) < 90) continue;
      if (Math.abs(x - C.runway.x) < 130 && Math.abs(z - C.runway.z) < 750) continue;
      const p = project(x, 0, z);
      if (p && p.forward > 70 && p.forward < 3400) trees.push(p);
    }
    trees.sort(function (a, b) { return b.forward - a.forward; });
    for (const p of trees) {
      const h = 34 * p.scale + 4, w = h * 0.55;
      ctx.fillStyle = "#5a4030"; ctx.fillRect(p.x - 1.5, p.y - h * 0.25, 3, h * 0.25);
      ctx.fillStyle = "#2e5d33";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x - w / 2, p.y - h * 0.18);
      ctx.lineTo(p.x + w / 2, p.y - h * 0.18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,170,90,0.5)";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x + w / 2, p.y - h * 0.18);
      ctx.lineTo(p.x, p.y - h * 0.18); ctx.closePath(); ctx.fill();
    }
  }

  function drawTown(ctx, state, project) {
    const buildings = [];
    for (let i = 0; i < 52; i++) {
      const bx = C.town.x + (Senja.hash2(i, 31) - 0.5) * 760;
      const bz = C.town.z + (Senja.hash2(i, 32) - 0.5) * 760;
      const bh = 26 + Senja.hash2(i, 33) * 74;
      const base = project(bx, 0, bz), top = project(bx, bh, bz);
      if (base && top && base.forward < 5200) buildings.push({ i, base, top, bh });
    }
    buildings.sort(function (a, b) { return b.base.forward - a.base.forward; });
    for (const b of buildings) {
      const w = Math.max(3, 54 * b.base.scale);
      ctx.fillStyle = P.townWall;
      ctx.fillRect(b.base.x - w / 2, b.top.y, w, b.base.y - b.top.y);
      ctx.fillStyle = P.townRoof;
      ctx.beginPath();
      ctx.moveTo(b.base.x - w / 2 - 2, b.top.y);
      ctx.lineTo(b.base.x, b.top.y - w * 0.34);
      ctx.lineTo(b.base.x + w / 2 + 2, b.top.y);
      ctx.closePath(); ctx.fill();
      // Windows already lit for the evening.
      ctx.fillStyle = P.townWindow;
      const rowsW = Math.max(1, Math.floor(b.bh / 22));
      for (let r = 0; r < rowsW; r++) for (let cix = 0; cix < 3; cix++) {
        if (Senja.hash2(b.i * 9 + r, cix) < 0.45) continue;
        const wy = b.top.y + (r + 0.6) * (b.base.y - b.top.y) / (rowsW + 0.4);
        ctx.globalAlpha = 0.95;
        ctx.fillRect(b.base.x - w / 2 + (cix + 0.35) * w / 3.4, wy,
          Math.max(1.4, w * 0.13), Math.max(1.4, w * 0.13));
      }
      ctx.globalAlpha = 1;
    }
    // A church spire and a water tower give the town a skyline.
    drawSpire(ctx, project, C.town.x - 60, C.town.z + 40, 150);
    drawSpire(ctx, project, C.town.x + 210, C.town.z - 120, 105);
  }

  function drawSpire(ctx, project, x, z, heightM) {
    const base = project(x, 0, z), top = project(x, heightM, z);
    if (!base || !top) return;
    const w = Math.max(3, 30 * base.scale);
    ctx.fillStyle = "#6e4a5e";
    ctx.fillRect(base.x - w / 2, top.y + w, w, base.y - top.y - w);
    ctx.fillStyle = "#402a4e";
    ctx.beginPath();
    ctx.moveTo(base.x - w * 0.75, top.y + w); ctx.lineTo(base.x, top.y);
    ctx.lineTo(base.x + w * 0.75, top.y + w); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath(); ctx.arc(base.x, top.y - 2, Math.max(1.6, w * 0.14), 0, Math.PI * 2); ctx.fill();
  }

  function drawRunway(ctx, state, project, time) {
    const R = C.runway, hw = R.width / 2, hl = R.length / 2;
    const corners = [
      project(R.x - hw, 0, R.z - hl), project(R.x + hw, 0, R.z - hl),
      project(R.x + hw, 0, R.z + hl), project(R.x - hw, 0, R.z + hl),
    ];
    if (corners.some(function (p) { return !p; })) return;
    ctx.fillStyle = "#33363f";
    ctx.beginPath(); ctx.moveTo(corners[0].x, corners[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(corners[k].x, corners[k].y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f5f0e0"; ctx.lineWidth = 2; ctx.stroke();
    // Threshold piano keys, centreline dashes and glowing edge lights.
    for (let i = -3; i <= 3; i++) {
      const a = project(R.x + i * 11, 0, R.z - hl + 14);
      const b = project(R.x + i * 11, 0, R.z - hl + 74);
      if (a && b) {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1, 5 * a.scale);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    for (let z = R.z - hl + 130; z < R.z + hl - 60; z += 120) {
      const a = project(R.x, 0, z), b = project(R.x, 0, z + 58);
      if (a && b) {
        ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = Math.max(1, 4 * a.scale);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    for (let z = R.z - hl; z <= R.z + hl; z += 110) {
      for (const side of [-1, 1]) {
        const p = project(R.x + side * (hw + 7), 2, z);
        if (!p) continue;
        const pulse = 0.7 + 0.3 * Math.sin(time * 4 + z * 0.05);
        ctx.fillStyle = "rgba(140,230,255," + pulse.toFixed(2) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 5 * p.scale), 0, Math.PI * 2); ctx.fill();
      }
    }
    // Approach light gantry flashing toward the pilot (the "rabbit").
    for (let i = 1; i <= 6; i++) {
      const p = project(R.x, 3, R.z - hl - i * 85);
      if (!p) continue;
      const on = Math.floor(time * 3) % 6 === i - 1;
      ctx.fillStyle = on ? "#ffffff" : "rgba(255,220,150,0.75)";
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.8, 6 * p.scale), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawRings(ctx, game, project, time) {
    const rings = C.rings;
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      const p = project(ring.x, ring.altitude, ring.z);
      if (!p || p.forward > 5600) continue;
      const r = ring.radius * p.scale;
      if (r < 3) continue;
      const isNext = i === game.nextRing, isDone = i < game.nextRing;
      const colour = isDone ? "#7dff9a" : isNext ? "#ffd23f" : "#ff8fd0";
      // A soft pillar of light marks the ring from far away.
      const ground = project(ring.x, 0, ring.z);
      if (ground && isNext) {
        const beam = ctx.createLinearGradient(0, p.y, 0, ground.y);
        beam.addColorStop(0, "rgba(255,210,63,0.35)"); beam.addColorStop(1, "rgba(255,210,63,0)");
        ctx.fillStyle = beam;
        ctx.fillRect(p.x - r * 0.16, p.y, r * 0.32, ground.y - p.y);
      }
      ctx.save();
      ctx.shadowColor = colour; ctx.shadowBlur = isNext ? 26 : 12;
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(2.5, r * 0.075);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.92)";
      ctx.lineWidth = Math.max(1.2, r * 0.028);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.90, r * 0.845, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      // Rotating chevrons show the ring is alive; a number names it.
      ctx.fillStyle = colour;
      for (let k = 0; k < 8; k++) {
        const a = time * 0.9 + k * Math.PI / 4;
        const cxp = p.x + Math.cos(a) * r, cyp = p.y + Math.sin(a) * r * 0.94;
        ctx.beginPath(); ctx.arc(cxp, cyp, Math.max(2, r * 0.045), 0, Math.PI * 2); ctx.fill();
      }
      if (r > 26) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 " + Math.round(r * 0.42) + "px Verdana, sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 6;
        ctx.fillText(String(i + 1), p.x, p.y - r * 1.22);
        ctx.shadowBlur = 0;
      }
      if (isNext) {
        const pulse = 1 + 0.05 * Math.sin(time * 5);
        ctx.strokeStyle = "rgba(255,210,63,0.55)"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.13 * pulse, r * 1.06 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawWorld(ctx, state, game, width, height, time) {
    const project = createProjector(state, width, height);
    drawSky(ctx, state, width, height, time);
    drawFarmland(ctx, state, project, width, height);
    drawRiver(ctx, state, project);
    drawTrees(ctx, state, project);
    drawTown(ctx, state, project);
    drawRunway(ctx, state, project, time);
    drawRings(ctx, game, project, time);
    return project;
  }

  return { createProjector, drawWorld, riverCentreX };
})();
