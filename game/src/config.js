// Senja Run — shared configuration: course layout, physics constants, palette.
// Classic scripts (no modules) so the game also opens straight from file://.
window.Senja = window.Senja || {};

Senja.Config = {
  world: {
    horizonRatio: 0.42,        // where the horizon sits on screen
    focalLength: 620,          // perspective strength of the chase camera
    cameraHeight: 26,          // camera metres above the aircraft
    viewDistance: 5200,        // how far ahead terrain is drawn
    fieldCell: 420,            // metres per farmland patch
  },
  aircraft: {
    startX: -60, startZ: 0, startAltitude: 150,
    startHeading: 0,           // radians, 0 = north (+Z), clockwise
    startSpeed: 62,            // metres per second
    startThrottle: 0.58,
    maxSpeed: 118, stallSpeed: 26,
    maxBank: 1.05,             // radians of wing roll
    turnRate: 0.55,            // heading radians/sec at full bank
    climbRate: 26,             // metres/sec at full pitch
    fuelSeconds: 150,          // a full tank, throttled up
    boostSeconds: 6,
  },
  // The sunset course: five glowing rings, then the home runway.
  rings: [
    { x: 0,    z: 1300, altitude: 150, radius: 58 },
    { x: 380,  z: 2550, altitude: 185, radius: 54 },
    { x: -340, z: 3800, altitude: 165, radius: 52 },
    { x: 300,  z: 5000, altitude: 140, radius: 50 },
    { x: 0,    z: 6000, altitude: 112, radius: 48 },
  ],
  runway: { x: 0, z: 7200, length: 1100, width: 96, heading: 0 },
  town: { x: 1050, z: 6400 },
  scoring: { ring: 1000, ringCentreBonus: 500, landing: 2000, fuelBonusPerPercent: 15 },
  palette: {
    skyTop: "#2b1a5e", skyMid: "#8a3b7d", skyLow: "#ff7e47", skyHorizon: "#ffc46b",
    sunCore: "#fff3c4", sunGlow: "rgba(255,170,70,0.55)",
    mountainFar: "#5b3a7a", mountainMid: "#46305f", mountainNear: "#32224a",
    fields: ["#7fae4c", "#a9bd4e", "#d9b84a", "#5d9448", "#c98f3d", "#8fbf5a", "#e3cf6b", "#6aa354"],
    river: "#3fa7c9", riverSparkle: "#bdefff",
    townWall: "#8a6a72", townRoof: "#5e3a4a", townWindow: "#ffd98a",
  },
};

// Deterministic hash so farmland, trees and clouds look the same every run.
Senja.hash2 = function hash2(a, b) {
  let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
Senja.clamp = function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
Senja.lerp = function lerp(a, b, t) { return a + (b - a) * t; };
Senja.degrees = function degrees(rad) {
  let d = Math.round(rad * 180 / Math.PI) % 360;
  return d < 0 ? d + 360 : d;
};
Senja.compassPoint = function compassPoint(deg) {
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];
};
