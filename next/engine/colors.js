/* The one table of paints for the whole app. A screen takes its colours from here; what is missing is added here, not there.
   { c: colour, r: how rough 0…1, m: metal 0…1, g: glow 0…1, s: what it is made of (paint.js: wood, woody, woodz, leaf, sand, cloth, water, brushed, gas, crust), sway: how far the wind moves it, 0…1 }
   wood grows along x, woody along y (posts), woodz along z. Under 0.4 rough a paint has a clear coat, as on a toy car. */
export const C = {
  // Enamel and paint: the robots' own colours.
  orange: { c: "#f4661b", r: 0.3 }, deep: { c: "#d94a10", r: 0.34 }, cream: { c: "#fff0d4", r: 0.34 }, white: { c: "#fffaf0", r: 0.36 }, navy: { c: "#22304e", r: 0.36 }, ink: { c: "#141b2c", r: 0.6 }, yellow: { c: "#ffc02a", r: 0.32 },
  red: { c: "#e2331f", r: 0.28 }, dark: { c: "#a81f14", r: 0.34 }, teal: { c: "#12918b", r: 0.3 }, deepteal: { c: "#0b6a68", r: 0.36 }, mint: { c: "#8fd3c3", r: 0.3 }, blue: { c: "#2a78d6", r: 0.3 }, sky: { c: "#7cc4f4", r: 0.32 }, pink: { c: "#ff86a0", r: 0.34 }, violet: { c: "#7a5bd0", r: 0.32 }, green: { c: "#3fae49", r: 0.3 }, brown: { c: "#8a5a34", r: 0.5 }, skin: { c: "#f2b98f", r: 0.5 },
  tint: { c: "#ffffff", r: 0.3 }, // For many of one shape, each with a colour of its own (Many.setColorAt).
  // Metal, rubber, glass.
  steel: { c: "#c3cad4", r: 0.28, m: 0.95 }, brushed: { c: "#c9cfd8", r: 0.36, m: 0.95, s: "brushed" }, iron: { c: "#6d7788", r: 0.38, m: 0.9 }, brass: { c: "#eab23a", r: 0.24, m: 0.85 }, gold: { c: "#ffc21a", r: 0.2, m: 0.4, g: 0.22 }, copper: { c: "#d9804a", r: 0.26, m: 0.9 }, rubber: { c: "#1c1f27", r: 0.85, s: "sand" }, glass: { c: "#17364a", r: 0.06 }, hole: { c: "#0b1020", r: 0.8 },
  // Lamps.
  lamp: { c: "#fff3cf", r: 0.2, g: 1 }, warm: { c: "#ffcf70", r: 0.4, g: 0.8 }, amber: { c: "#ff9d1f", r: 0.25, g: 0.7 }, stop: { c: "#ff2f24", r: 0.25, g: 0.7 }, go: { c: "#3fe07a", r: 0.25, g: 0.7 }, glow: { c: "#8ff4ff", r: 0.3, g: 1 },
  // Wood.
  plank: { c: "#dfa25c", r: 0.55, s: "wood" }, wood: { c: "#b9702f", r: 0.55, s: "wood" }, post: { c: "#b9702f", r: 0.55, s: "woody" }, beam: { c: "#b9702f", r: 0.55, s: "woodz" }, paleposts: { c: "#e8bd84", r: 0.6, s: "woody" }, bark: { c: "#7d4a24", r: 0.9, s: "woody" }, darkwood: { c: "#5e3518", r: 0.6, s: "wood" },
  // What grows. Leaves move when their part says so (sway).
  leaf: { c: "#3f9d3a", r: 0.85, s: "leaf" }, leaf2: { c: "#69b83a", r: 0.85, s: "leaf" }, leaf3: { c: "#2b7f3a", r: 0.85, s: "leaf" }, fir: { c: "#1f6b46", r: 0.88, s: "leaf" }, grass: { c: "#7cc142", r: 0.95, s: "leaf" }, grass2: { c: "#94d04e", r: 0.95, s: "leaf" }, moss: { c: "#5c9a35", r: 0.95, s: "leaf" },
  // Ground.
  gas: { c: "#e9c79a", r: 0.8, s: "gas" }, crust: { c: "#b3aca4", r: 0.95, s: "crust" }, // Balls with their middle in the middle: planets and moons.
  sand: { c: "#f3d79c", r: 0.95, s: "sand" }, wet: { c: "#d6ad6c", r: 0.7, s: "sand" }, earth: { c: "#a8743f", r: 0.95, s: "sand" }, rock: { c: "#b7633c", r: 0.9, s: "sand" }, stone: { c: "#b9bdc6", r: 0.85, s: "sand" }, slate: { c: "#6e7689", r: 0.85, s: "sand" }, road: { c: "#46506a", r: 0.85, s: "sand" }, plaster: { c: "#fdeccb", r: 0.8, s: "sand" }, brick: { c: "#c8553a", r: 0.85, s: "sand" }, snow: { c: "#ffffff", r: 0.7, s: "sand" },
  // Water. g is how near the shore is: 1 foam, 0 open sea.
  water: { c: "#1b9ad6", r: 0.13, s: "water" }, shallow: { c: "#4fd0de", r: 0.13, s: "water", g: 0.6 }, foam: { c: "#e9fbff", r: 0.5 },
  // Cloth.
  felt: { c: "#e2331f", r: 0.95, s: "cloth" }, linen: { c: "#fff0d4", r: 0.95, s: "cloth" }, canvas: { c: "#f4661b", r: 0.9, s: "cloth" }, velvet: { c: "#b01522", r: 0.9, s: "cloth" },
};
/** The same paint in another colour, or with something changed: like(C.felt, "#12918b"), like(C.leaf, { sway: 1 }). */
export const like = (paint, more) => ({ ...paint, ...(typeof more === "string" ? { c: more } : more) });
/** For the tint of a sheet: what turns this paint into that colour, as [r, g, b] to multiply with. */
export const tone = (hex, paint) => { const lin = (h, i) => { const v = parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return [0, 1, 2].map((i) => lin(hex, i) / lin(paint.c, i)); };
