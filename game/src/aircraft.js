// Senja Run — the aircraft: a detailed chase-view prop plane with swept
// wings, tail feathers, a spinning propeller disc and lit navigation lights.
window.Senja = window.Senja || {};

Senja.Aircraft = (function () {

  function poly(ctx, points, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fill();
  }

  function navLight(ctx, x, y, colour, time, phase) {
    const blink = 0.65 + 0.35 * Math.sin(time * 6 + phase);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 30);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = blink;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawWing(ctx, side, state) {
    // Swept main wing, cream on top with a sunset-orange tip and teal stripe.
    const grad = ctx.createLinearGradient(0, 0, side * 320, 70);
    grad.addColorStop(0, "#f7ead2"); grad.addColorStop(0.72, "#f2d8ae");
    grad.addColorStop(1, "#ff8a3d");
    poly(ctx, [
      [side * 26, -34], [side * 196, 6], [side * 318, 52],
      [side * 322, 74], [side * 210, 58], [side * 30, 44],
    ], grad);
    // Aileron and flap hinge lines, plus a roundel near each tip.
    ctx.strokeStyle = "rgba(120,80,50,0.65)"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 150, 30); ctx.lineTo(side * 312, 66);
    ctx.moveTo(side * 196, 8); ctx.lineTo(side * 204, 56);
    ctx.moveTo(side * 92, 2); ctx.lineTo(side * 96, 50);
    ctx.stroke();
    ctx.fillStyle = "#147d8a";
    ctx.beginPath(); ctx.ellipse(side * 252, 42, 27, 13, side * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.ellipse(side * 252, 42, 15, 7.5, side * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e64533";
    ctx.beginPath(); ctx.ellipse(side * 252, 42, 6.5, 3.4, side * 0.32, 0, Math.PI * 2); ctx.fill();
    // Teal cheatline along the leading edge.
    ctx.strokeStyle = "#147d8a"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(side * 30, -28); ctx.quadraticCurveTo(side * 180, 4, side * 314, 54);
    ctx.stroke();
  }

  function drawTail(ctx) {
    // Horizontal stabilisers with elevators, either side of the rear fuselage.
    for (const side of [-1, 1]) {
      const grad = ctx.createLinearGradient(0, 90, side * 140, 140);
      grad.addColorStop(0, "#f7ead2"); grad.addColorStop(1, "#ff8a3d");
      poly(ctx, [
        [side * 16, 92], [side * 112, 112], [side * 140, 132],
        [side * 136, 146], [side * 40, 138], [side * 16, 126],
      ], grad);
      ctx.strokeStyle = "rgba(120,80,50,0.6)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(side * 44, 128); ctx.lineTo(side * 134, 138); ctx.stroke();
    }
    // Vertical fin rising along the spine, rudder striped in sunset bands.
    const fin = ctx.createLinearGradient(0, -10, 0, 130);
    fin.addColorStop(0, "#147d8a"); fin.addColorStop(0.55, "#1b9aaa");
    fin.addColorStop(1, "#ff8a3d");
    poly(ctx, [[0, -6], [13, 62], [17, 128], [-17, 128], [-13, 62]], fin);
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.ellipse(0, 66, 9, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e64533";
    ctx.beginPath(); ctx.ellipse(0, 66, 4.5, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(20,60,70,0.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 126); ctx.stroke();
  }

  function drawFuselage(ctx, state, time) {
    // Tapered body from the distant nose to the broad tail cone near camera.
    const grad = ctx.createLinearGradient(-46, 0, 46, 0);
    grad.addColorStop(0, "#d9c3a0"); grad.addColorStop(0.32, "#fff4dc");
    grad.addColorStop(0.55, "#f7ead2"); grad.addColorStop(1, "#c9a87e");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -168);
    ctx.bezierCurveTo(30, -150, 42, -96, 44, -30);
    ctx.bezierCurveTo(45, 40, 38, 104, 26, 142);
    ctx.quadraticCurveTo(0, 156, -26, 142);
    ctx.bezierCurveTo(-38, 104, -45, 40, -44, -30);
    ctx.bezierCurveTo(-42, -96, -30, -150, 0, -168);
    ctx.fill();
    ctx.strokeStyle = "rgba(120,80,50,0.55)"; ctx.lineWidth = 2; ctx.stroke();
    // Sunset cheatlines sweeping down both flanks.
    for (const side of [-1, 1]) {
      ctx.strokeStyle = "#e64533"; ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(side * 24, -128);
      ctx.bezierCurveTo(side * 40, -60, side * 40, 40, side * 24, 132);
      ctx.stroke();
      ctx.strokeStyle = "#147d8a"; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(side * 17, -124);
      ctx.bezierCurveTo(side * 33, -58, side * 33, 42, side * 18, 128);
      ctx.stroke();
    }
    // Engine cowling and exhaust stubs ahead of the wing.
    ctx.fillStyle = "#147d8a";
    ctx.beginPath(); ctx.ellipse(0, -140, 27, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0e5a66";
    ctx.beginPath(); ctx.ellipse(0, -152, 18, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4a4a52";
    ctx.fillRect(-40, -104, 12, 7); ctx.fillRect(28, -104, 12, 7);
    // Bubble canopy with a sunset glint and the pilot's helmet inside.
    const canopy = ctx.createLinearGradient(-24, -110, 24, -30);
    canopy.addColorStop(0, "#bdefff"); canopy.addColorStop(0.45, "#2a6f9e");
    canopy.addColorStop(1, "#173a5e");
    ctx.fillStyle = canopy;
    ctx.beginPath(); ctx.ellipse(0, -68, 25, 47, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f7ead2"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(0, -58, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#333";
    ctx.beginPath(); ctx.ellipse(0, -62, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.ellipse(-10, -92, 6, 20, 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-24, -68); ctx.lineTo(24, -68); ctx.stroke();
    // Registration on the rear fuselage and an antenna wire to the fin.
    ctx.fillStyle = "#7a4a2a";
    ctx.font = "900 17px Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SR-01", 0, 108);
    ctx.strokeStyle = "rgba(40,30,30,0.65)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, 4); ctx.stroke();
    if (state.boosting) drawBoostFlames(ctx, time);
  }

  function drawPropeller(ctx, state, time) {
    // Blurred prop disc at the nose, blades frozen mid-spin, bright spinner.
    ctx.save();
    ctx.translate(0, -166);
    ctx.fillStyle = "rgba(240,240,255,0.16)";
    ctx.beginPath(); ctx.ellipse(0, 0, 104, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 104, 27, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,210,63,0.8)"; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      const a = time * 28 + i * Math.PI * 2 / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 100, Math.sin(a) * 25);
      ctx.stroke();
    }
    ctx.fillStyle = "#e64533";
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd9d0";
    ctx.beginPath(); ctx.ellipse(-4, -3, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBoostFlames(ctx, time) {
    for (const side of [-1, 1]) {
      const flicker = 0.8 + 0.35 * Math.sin(time * 46 + side * 2);
      const grad = ctx.createLinearGradient(side * 34, 120, side * 40, 120 + 130 * flicker);
      grad.addColorStop(0, "rgba(255,255,220,0.95)");
      grad.addColorStop(0.35, "rgba(255,150,50,0.85)");
      grad.addColorStop(1, "rgba(255,60,30,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(side * 24, 118);
      ctx.quadraticCurveTo(side * 44, 150, side * 36, 118 + 138 * flicker);
      ctx.quadraticCurveTo(side * 28, 150, side * 16, 124);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawContrails(ctx, state, width, height) {
    if (state.speed < 78) return;
    ctx.strokeStyle = "rgba(255,240,230,0.4)";
    ctx.lineWidth = 5; ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(width / 2 + side * 300, height * 0.70);
      ctx.quadraticCurveTo(width / 2 + side * 360, height * 0.86,
        width / 2 + side * 430, height * 1.02);
      ctx.stroke();
    }
  }

  function drawGroundShadow(ctx, state, project) {
    const p = project(state.x, 0, state.z + 30);
    if (!p || state.altitude > 260) return;
    const w = Math.max(24, 190 * p.scale) * (1 - state.altitude / 420);
    ctx.fillStyle = "rgba(30,20,50,0.35)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w * 0.24, w * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawAircraft(ctx, state, width, height, time) {
    drawContrails(ctx, state, width, height);
    const scale = Math.min(width, height) / 980;
    const bob = Math.sin(time * 2.1) * 4;
    ctx.save();
    ctx.translate(width / 2 + state.bank * 46, height * 0.715 + bob - state.pitch * 34);
    ctx.rotate(state.bank * 0.82);
    ctx.scale(scale, scale);
    drawWing(ctx, -1, state);
    drawWing(ctx, 1, state);
    drawFuselage(ctx, state, time);
    drawTail(ctx);
    drawPropeller(ctx, state, time);
    // Navigation lights: red port, green starboard, white at the tail.
    navLight(ctx, -320, 64, "rgba(255,60,50,0.9)", time, 0);
    navLight(ctx, 320, 64, "rgba(60,255,130,0.9)", time, Math.PI);
    navLight(ctx, 0, 148, "rgba(255,255,255,0.9)", time, 1.6);
    // Landing light beam when low on final approach.
    if (state.altitude < 130) {
      const beam = ctx.createLinearGradient(0, -160, 0, -430);
      beam.addColorStop(0, "rgba(255,250,210,0.4)");
      beam.addColorStop(1, "rgba(255,250,210,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(-12, -158); ctx.lineTo(12, -158);
      ctx.lineTo(90, -440); ctx.lineTo(-90, -440);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  return { drawAircraft, drawGroundShadow };
})();
