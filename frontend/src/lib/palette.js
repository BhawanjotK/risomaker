// Authentic-ish Risograph ink palette (~25 colors)
export const RISO_INKS = [
  { name: "Black", hex: "#000000" },
  { name: "Burgundy", hex: "#914E72" },
  { name: "Blue", hex: "#0078BF" },
  { name: "Green", hex: "#00A95C" },
  { name: "Medium Blue", hex: "#3255A4" },
  { name: "Bright Red", hex: "#F15060" },
  { name: "Federal Blue", hex: "#3D5588" },
  { name: "Purple", hex: "#765BA7" },
  { name: "Teal", hex: "#00838A" },
  { name: "Flat Gold", hex: "#BB8B41" },
  { name: "Hunter Green", hex: "#407060" },
  { name: "Red", hex: "#FF665E" },
  { name: "Brown", hex: "#925F52" },
  { name: "Yellow", hex: "#FFE800" },
  { name: "Marine Red", hex: "#D2515E" },
  { name: "Orange", hex: "#FF6C2F" },
  { name: "Fluoro Pink", hex: "#FF48B0" },
  { name: "Light Grey", hex: "#88898A" },
  { name: "Metallic Gold", hex: "#AC936E" },
  { name: "Crimson", hex: "#E45D50" },
  { name: "Cornflower", hex: "#62A8E5" },
  { name: "Mint", hex: "#82D8D5" },
  { name: "Kelly Green", hex: "#67B346" },
  { name: "Sea Blue", hex: "#0074A2" },
  { name: "Fluoro Orange", hex: "#FF7477" },
];

export const findInkByHex = (hex) =>
  RISO_INKS.find((i) => i.hex.toLowerCase() === hex.toLowerCase()) || {
    name: "Custom",
    hex,
  };

export const DEFAULT_LAYERS = [
  {
    id: "L1",
    channel: "K", // Black plate — key
    ink: RISO_INKS[0], // Black
    visible: true,
    contrast: 1.0,
    threshold: 0.5,
    density: 1.0,
    angle: 45,
    dotSize: 6,
    mode: "halftone", // 'halftone' | 'dither' | 'flat'
  },
  {
    id: "L2",
    channel: "C",
    ink: RISO_INKS[24] || RISO_INKS[2], // Fluoro Orange fallback Blue
    visible: true,
    contrast: 1.0,
    threshold: 0.5,
    density: 1.0,
    angle: 15,
    dotSize: 6,
    mode: "halftone",
  },
  {
    id: "L3",
    channel: "M",
    ink: RISO_INKS[16], // Fluoro Pink
    visible: true,
    contrast: 1.0,
    threshold: 0.5,
    density: 1.0,
    angle: 75,
    dotSize: 6,
    mode: "halftone",
  },
  {
    id: "L4",
    channel: "Y",
    ink: RISO_INKS[13], // Yellow
    visible: false,
    contrast: 1.0,
    threshold: 0.5,
    density: 1.0,
    angle: 0,
    dotSize: 6,
    mode: "halftone",
  },
];

// Nice starter combos
export const PRESETS = [
  {
    name: "MONO PINK",
    layers: [
      { channel: "K", ink: RISO_INKS[16] }, // Fluoro Pink from luminance
    ],
  },
  {
    name: "BLUE / RED",
    layers: [
      { channel: "K", ink: RISO_INKS[6] }, // Federal Blue
      { channel: "M", ink: RISO_INKS[11] }, // Red
    ],
  },
  {
    name: "CMYK RISO",
    layers: [
      { channel: "K", ink: RISO_INKS[0] },
      { channel: "C", ink: RISO_INKS[2] },
      { channel: "M", ink: RISO_INKS[16] },
      { channel: "Y", ink: RISO_INKS[13] },
    ],
  },
  {
    name: "ZINE CLASSIC",
    layers: [
      { channel: "K", ink: RISO_INKS[0] },
      { channel: "M", ink: RISO_INKS[16] },
      { channel: "C", ink: RISO_INKS[8] }, // Teal
    ],
  },
];
