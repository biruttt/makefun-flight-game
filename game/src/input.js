// Senja Run — input: keyboard (arrows/WASD, Shift boost) plus mouse steering,
// wheel throttle and click-to-boost, all with no library and no network.
window.Senja = window.Senja || {};

Senja.Input = (function () {
  const keys = {};
  const mouse = { x: 0, y: 0, active: false, down: false };
  let wheelThrottle = 0;
  const pressedOnce = {};

  function attach(canvas, onAction) {
    window.addEventListener("keydown", function (event) {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
      }
      if (!keys[key]) pressedOnce[key] = true;
      keys[key] = true;
      if (key === "p") onAction("pause");
      if (key === "r") onAction("restart");
      if (key === "enter") onAction("confirm");
    });
    window.addEventListener("keyup", function (event) {
      keys[event.key.toLowerCase()] = false;
    });
    window.addEventListener("blur", function () {
      for (const key in keys) keys[key] = false;
      mouse.down = false;
    });
    canvas.addEventListener("mousemove", function (event) {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      mouse.active = true;
    });
    canvas.addEventListener("mouseleave", function () { mouse.active = false; });
    canvas.addEventListener("mousedown", function () { mouse.down = true; });
    window.addEventListener("mouseup", function () { mouse.down = false; });
    canvas.addEventListener("wheel", function (event) {
      event.preventDefault();
      wheelThrottle += event.deltaY < 0 ? 0.06 : -0.06;
    }, { passive: false });
    // Touch: drag to steer, two fingers for boost — a bonus on tablets.
    canvas.addEventListener("touchmove", function (event) {
      event.preventDefault();
      const touch = event.touches[0], rect = canvas.getBoundingClientRect();
      mouse.x = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = ((touch.clientY - rect.top) / rect.height) * 2 - 1;
      mouse.active = true;
      mouse.down = event.touches.length > 1;
    }, { passive: false });
    canvas.addEventListener("touchend", function () {
      mouse.active = false; mouse.down = false;
    });
  }

  function isDown() {
    for (let i = 0; i < arguments.length; i++) if (keys[arguments[i]]) return true;
    return false;
  }

  // One frame of pilot intent, normalised for the flight model.
  function readControls() {
    let bank = 0, pitch = 0, throttleDelta = 0;
    if (isDown("a", "arrowleft")) bank -= 1;
    if (isDown("d", "arrowright")) bank += 1;
    if (isDown("w", "arrowup")) throttleDelta += 1;
    if (isDown("s", "arrowdown")) throttleDelta -= 1;
    if (isDown("e")) pitch += 1;          // climb
    if (isDown("q")) pitch -= 1;          // descend
    if (mouse.active && Math.abs(mouse.x) > 0.08) bank += mouse.x * 1.15;
    if (mouse.active && Math.abs(mouse.y) > 0.10) pitch += -mouse.y * 0.95;
    throttleDelta += wheelThrottle * 8;
    wheelThrottle = 0;
    return {
      bank: Senja.clamp(bank, -1, 1),
      pitch: Senja.clamp(pitch, -1, 1),
      throttleDelta: Senja.clamp(throttleDelta, -1.4, 1.4),
      boost: isDown("shift") || mouse.down,
    };
  }

  function consumePress(key) {
    const was = !!pressedOnce[key];
    pressedOnce[key] = false;
    return was;
  }

  return { attach, readControls, consumePress };
})();
