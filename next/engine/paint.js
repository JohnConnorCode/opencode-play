/* Two programs draw the whole app: one for whatever light falls on, one for whatever is its own colour (sky, flames, the round gate). A phone that opens the page for the first time needs a third of a second to prepare each, so nothing may ask for one more on the first screen; tests/next-paints.mjs looks.
   One material for everything that is solid. Colour, rough, metal, glow and corner shade come with every point (shape.js), so a whole robot arm is one draw.
   good: a clear coat over smooth paint, as on a real toy car. On a weak device the coat goes first.
   Surfaces: a paint may say what it is made of (colors.js): wood with its grain, leaves and grass that move in the wind, sand and stone, cloth, brushed steel, water with waves and foam, the clouds of a great planet and the bare ground of a small one. They come out of one small picture of grain, worked out once when the page opens, and they stay fine however near he comes.
   poke(point)   he touched the ground or the water there: the grass bends away and rings run out.
   wave(point, high)   a band of light runs up whoever stands there, so high: a robot is whole.
   Snow glitters. What is far behind the middle of the picture fades softly into the air there (uHaze: its colour and how much; the sky of the place says it, sky.js).
   The land of every place is a piece of a little round world (stage.show({ round })): flat where he plays, and further out it bends away, so that it has no edge. Only what is drawn bends; everything counts and stands as if it were flat (stage.drop). */
import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, RGBAFormat, RepeatWrapping, UnsignedByteType, Vector4 } from "./three.js";

/** What a paint can be made of. The number is laid into the metal of every point: metal + 2 × surface. */
export const SURFACE = { wood: 1, woody: 2, woodz: 3, leaf: 4, sand: 5, cloth: 6, water: 7, brushed: 8, gas: 9, crust: 10 };

/* The picture of grain, 128 × 128, without a seam: red a fine grain, green large soft patches, blue and alpha which way the grain slopes. */
function grain(n = 128) {
  let seed = 7; const any = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const layer = (cells) => { const k = Float32Array.from({ length: cells * cells }, any), out = new Float32Array(n * n), s = (t) => t * t * (3 - 2 * t); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / n) * cells, y = (j / n) * cells, a = x | 0, b = y | 0, u = s(x - a), v = s(y - b), c = (a + 1) % cells, d = (b + 1) % cells; out[j * n + i] = (k[b * cells + a] * (1 - u) + k[b * cells + c] * u) * (1 - v) + (k[d * cells + a] * (1 - u) + k[d * cells + c] * u) * v; } return out; };
  const add = (...list) => { const out = new Float32Array(n * n); let low = 9, top = -9; for (const [cells, w] of list) layer(cells).forEach((v, i) => (out[i] += v * w)); for (const v of out) { low = Math.min(low, v); top = Math.max(top, v); } return out.map((v) => (v - low) / (top - low)); };
  const fine = add([8, 0.5], [16, 0.7], [32, 0.55], [64, 0.35]), soft = add([3, 1], [6, 0.6], [12, 0.25]), data = new Uint8Array(n * n * 4), at = (i, j) => fine[((j + n) % n) * n + ((i + n) % n)], byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++) { data[o++] = byte(at(i, j)); data[o++] = byte(soft[j * n + i]); data[o++] = byte(0.5 + (at(i + 1, j) - at(i - 1, j)) * 1.6); data[o++] = byte(0.5 + (at(i, j + 1) - at(i, j - 1)) * 1.6); }
  return Object.assign(new DataTexture(data, n, n, RGBAFormat, UnsignedByteType), { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
}
/** Shared by every paint: the clock for wind and waves, where he touched the ground last and how long ago, and the grain. */
export const air = { uTime: { value: 0 }, uPoke: { value: new Vector4(0, -99, 0, 9) }, uWind: { value: 1 }, tGrain: { value: null }, uRound: { value: new Vector4(0, 0, 99, 0) }, uDeep: { value: 0 }, uHaze: { value: new Vector4(1, 1, 1, 0) }, uWave: { value: new Vector4(0, 0, 0, 0) } };
export const poke = (at) => air.uPoke.value.set(at.x, at.y, at.z, 0);
let rise = null;
export const wave = (at, high = 5) => { rise = { y: at.y, high, t: 0 }; air.uWave.value.set(at.x, at.z, at.y, 0); };
export const breathe = (dt) => {
  air.uTime.value += dt; air.uPoke.value.w += dt;
  if (rise) { rise.t += dt / 0.75; const t = rise.t, v = air.uWave.value; v.z = rise.y - 0.4 + (rise.high + 0.8) * t * (2 - t); v.w = t < 1 ? Math.min(1, t * 8) * Math.min(1, (1 - t) * 5) : 0; if (t >= 1) rise = null; }
};

const HEAD = `varying vec4 vLook; varying vec3 vAt; varying vec3 vOwn; varying vec3 vSpot;
uniform float uTime; uniform vec4 uPoke;
`;
const VERTEX = `attribute vec4 look; uniform float uWind; uniform vec4 uRound; uniform float uDeep;
${HEAD}`;
// The wind: a slow wave over the whole land and a quick shiver. What he touched bends away in a ring.
const SWAY = `
vec4 spot = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  spot = instanceMatrix * spot;
#endif
spot = modelMatrix * spot;
if ( look.z > 0.0 && floor( look.y * 0.5 + 0.01 ) == 4.0 ) {
  float w = sin( uTime * 1.5 + spot.x * 0.55 + spot.z * 0.4 ) + 0.45 * sin( uTime * 3.7 + spot.x * 1.9 - spot.z * 1.3 );
  vec3 push = vec3( w * 0.075, 0.0, w * 0.04 ) * uWind;
  vec2 d = spot.xz - uPoke.xz; float r = length( d ) + 0.001, k = clamp( uPoke.w * 8.0 - r * 2.2, 0.0, 6.283 );
  push.xz += d / r * sin( k ) * exp( -uPoke.w * 1.5 ) * ( 1.0 - smoothstep( 0.5, 7.0, r ) ) * 0.55;
  push *= look.z; push.y -= dot( push.xz, push.xz ) * 0.6;
  mvPosition.xyz += mat3( viewMatrix ) * push; gl_Position = projectionMatrix * mvPosition; spot.xyz += push;
}
vSpot = spot.xyz;
// How far this point sinks behind the horizon. What hangs close before the camera (uDeep: half way to the middle) stays where it is.
float away = max( 0.0, length( spot.xz - uRound.xy ) - uRound.z );
if ( uRound.w * away > 0.0 ) { mvPosition.xyz -= mat3( viewMatrix )[ 1 ] * away * away * uRound.w * smoothstep( uDeep, uDeep * 1.5, -mvPosition.z ); gl_Position = projectionMatrix * mvPosition; }`;
const FRAGMENT = `${HEAD}uniform float uDeep; uniform vec4 uHaze; uniform float uGlow; uniform vec3 uLit; uniform sampler2D tGrain; uniform vec4 uWave;
// The grain seen from all three sides, blended where they meet. slope: which way it leans, on the thing itself.
vec4 grained( vec3 p, vec3 w, out vec3 slope ) {
  vec4 a = texture2D( tGrain, p.zy ), b = texture2D( tGrain, p.xz ), c = texture2D( tGrain, p.xy );
  vec2 u = a.zw * 2.0 - 1.0, v = b.zw * 2.0 - 1.0, t = c.zw * 2.0 - 1.0;
  slope = w.x * vec3( 0.0, u.y, u.x ) + w.y * vec3( v.x, 0.0, v.y ) + w.z * vec3( t.x, t.y, 0.0 );
  return a * w.x + b * w.y + c * w.z;
}
vec3 leaned( vec3 n, vec3 slope ) { // A surface that leans by this much, without knowing how the thing stands.
  vec3 sx = dFdx( -vViewPosition ), sy = dFdy( -vViewPosition ), r1 = cross( sy, n ), r2 = cross( n, sx ); float det = dot( sx, r1 );
  vec3 g = sign( det ) * ( dot( slope, dFdx( vAt ) ) * r1 + dot( slope, dFdy( vAt ) ) * r2 );
  return normalize( abs( det ) * n - g );
}
`;
/* made: which surface. sides: how much each of the three sides counts. bump: how the surface leans. rim: soft light along the edge, as on felt and leaves. */
const SURFACES = `
float made = floor( vLook.y * 0.5 + 0.01 ), metalOf = vLook.y - 2.0 * made, glowOf = vLook.z, roughOf = vLook.x, rim = 0.0, glitter = 0.0; vec3 bump = vec3( 0.0 );
if ( made > 0.5 ) {
  vec3 sides = pow( abs( normalize( vOwn ) ), vec3( 4.0 ) ), lean, lean2; sides /= sides.x + sides.y + sides.z;
  if ( made < 3.5 ) { // Wood: long streaks along the way it grew.
    vec3 k = made < 1.5 ? vec3( 0.16, 1.5, 1.5 ) : made < 2.5 ? vec3( 1.5, 0.16, 1.5 ) : vec3( 1.5, 1.5, 0.16 );
    vec4 g = grained( vAt * k, sides, lean ); float line = smoothstep( 0.35, 0.75, g.x );
    diffuseColor.rgb *= 0.8 + 0.34 * line + 0.1 * ( g.y - 0.5 ); roughOf += 0.12 * ( 0.6 - line ); bump = lean * k * 0.012;
  } else if ( made < 4.5 ) { // Leaves and grass.
    vec4 g = grained( vAt * 0.75, sides, lean ), h = grained( vAt * 0.13, sides, lean2 );
    diffuseColor.rgb *= vec3( 0.80, 0.84, 0.72 ) + vec3( 0.46, 0.38, 0.30 ) * g.x * h.y + vec3( 0.16, 0.14, 0.05 ) * h.y; bump = lean * 0.17; rim = 0.55; glowOf = 0.0;
  } else if ( made < 5.5 ) { // Sand, earth, stone.
    vec4 g = grained( vAt * 0.9, sides, lean ), h = grained( vAt * 0.19, sides, lean2 );
    diffuseColor.rgb *= 0.86 + 0.16 * g.x + 0.16 * h.y; bump = lean * 0.1 + lean2 * 0.05; rim = 0.12;
    float white = smoothstep( 0.62, 0.8, min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) );
    if ( white > 0.0 ) { // Snow: here and there a flake flashes for a moment.
      vec3 c = vAt * 26.0, o = floor( c ); float s = fract( sin( dot( o, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ); rim = 0.3;
      glitter = white * step( 0.97, s ) * ( 1.0 - smoothstep( 0.12, 0.45, length( c - o - 0.5 ) ) ) * pow( max( 0.0, sin( uTime * 1.3 + s * 4000.0 + vSpot.x * 3.0 + vSpot.z * 2.0 ) ), 10.0 );
    }
  } else if ( made < 6.5 ) { // Cloth.
    vec4 g = grained( vAt * 3.1, sides, lean ); diffuseColor.rgb *= 0.9 + 0.2 * g.x; bump = lean * 0.03; rim = 0.5;
  } else if ( made < 7.5 ) { // Water: two waves over one another, foam that comes in to the shore, rings where he touched it.
    float t = uTime; vec4 g = grained( vAt * 0.085 + vec3( t * 0.010, 0.0, t * 0.014 ), sides, lean ), h = grained( vAt * 0.19 - vec3( t * 0.021, 0.0, t * 0.009 ), sides, lean2 );
    float shore = vLook.z, wave = sin( ( shore * 2.4 - t * 0.16 + h.y * 0.30 + g.y * 0.35 ) * 6.2832 ), foam = smoothstep( 0.72, 0.96, wave ) * smoothstep( 0.18, 0.75, shore ) * ( 0.35 + 0.65 * g.x ) + smoothstep( 0.88, 0.97, shore + ( g.x - 0.5 ) * 0.10 );
    diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.82 + 0.5 * g.x * h.x + 0.16 * h.y ), vec3( 0.86, 0.97, 1.0 ), clamp( foam, 0.0, 1.0 ) );
    bump = ( lean * 0.55 + lean2 * 0.45 ) * 0.16; roughOf = mix( 0.13, 0.7, clamp( foam, 0.0, 1.0 ) ); glowOf = 0.0; rim = 0.25;
    vec3 far = vSpot - uPoke.xyz; float r = length( far ) + 0.001, ring = clamp( uPoke.w * 5.0 - r * 2.6, 0.0, 12.566 ); bump += ( far / r ) * sin( ring ) * exp( -uPoke.w * 1.1 ) * ( 1.0 - smoothstep( 0.2, 6.0, r ) ) * 0.35;
  } else if ( made < 8.5 ) { vec4 g = grained( vAt * vec3( 0.35, 6.0, 6.0 ), sides, lean ); roughOf += 0.16 * ( g.x - 0.4 ); diffuseColor.rgb *= 0.93 + 0.12 * g.x; // Brushed steel.
  } else if ( made < 9.5 ) { // The clouds of a great planet: streaks that run round it, curl and drift to and fro. Counted on the ball, not in units, so that a small and a large one look the same.
    float turn = 0.22 * sin( uTime * 0.06 ) * sin( vOwn.y * 13.0 ); vec3 o = vec3( vOwn.x * cos( turn ) - vOwn.z * sin( turn ), vOwn.y, vOwn.x * sin( turn ) + vOwn.z * cos( turn ) );
    vec4 h = grained( o * vec3( 0.6, 1.5, 0.6 ), sides, lean2 ), g = grained( vec3( o.x * 0.42, o.y * 3.2 + ( h.y - 0.5 ) * 0.55 + ( h.x - 0.5 ) * 0.14, o.z * 0.42 ), sides, lean );
    diffuseColor.rgb *= 0.76 + 0.36 * g.x + 0.16 * h.y; rim = 0.45;
  } else { // Bare ground of a planet or a moon: pits and dust, fine and coarse.
    vec4 g = grained( vOwn * 0.9, sides, lean ), h = grained( vOwn * 3.4, sides, lean2 );
    diffuseColor.rgb *= 0.74 + 0.24 * g.y + 0.26 * h.x; bump = lean * 0.12 + lean2 * 0.09; rim = 0.15;
  }
}`;

const patch = (m, coat) => {
  m.glow = { value: 1 }; // How bright lamps and eyes are, all at once.
  m.lit = { value: new Color(0, 0, 0) }; // A soft shine over the whole thing: "this one".
  air.tGrain.value ||= grain();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, { uGlow: m.glow, uLit: m.lit });
    s.vertexShader = VERTEX + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLook = look; vAt = position; vOwn = normal;").replace("#include <project_vertex>", "#include <project_vertex>" + SWAY);
    s.fragmentShader = s.fragmentShader.replace("void main() {", FRAGMENT + "void main() {")
      .replace("#include <color_fragment>", "#include <color_fragment>" + SURFACES)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp( roughOf, 0.04, 1.0 );")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalOf;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif ( made > 0.5 ) normal = leaned( normal, bump );")
      .replace("#include <emissivemap_fragment>", "float edge = 1.0 - saturate( dot( normalize( vNormal ), normalize( vViewPosition ) ) ); totalEmissiveRadiance += vColor.rgb * glowOf * uGlow * 1.5 + uLit * ( 0.35 + 0.65 * edge * edge ) + vec3( glitter ); if ( made > 6.5 && made < 7.5 ) totalEmissiveRadiance += vec3( 0.42, 0.74, 0.92 ) * pow( edge, 5.0 ) * 0.5; // The rim of the sea glows where it goes down behind the world.\nif ( uWave.w > 0.0 ) { float band = ( vSpot.y - uWave.z ) * 2.6; totalEmissiveRadiance += ( vColor.rgb * 0.9 + vec3( 0.95, 0.62, 0.22 ) * 0.5 ) * uWave.w * exp( -band * band ) * ( 1.0 - smoothstep( 2.0, 2.9, distance( vSpot.xz, uWave.xy ) ) ); }")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>" + (coat ? "\nmaterial.clearcoat *= made > 6.5 && made < 7.5 ? 0.0 : ( 1.0 - smoothstep( 0.4, 0.55, vLook.x ) ) * ( 1.0 - step( 0.5, metalOf ) );" : ""))
      .replace("#include <opaque_fragment>", "outgoingLight = mix( outgoingLight, uHaze.rgb, uHaze.w * smoothstep( uDeep * 2.5, uDeep * 9.0, length( vViewPosition ) ) );\n#include <opaque_fragment>")
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= vLook.w * ( 1.0 + rim * edge * edge * 1.6 );\nreflectedLight.directDiffuse *= mix( 1.0, vLook.w, 0.35 );\nreflectedLight.indirectSpecular *= mix( vLook.w, 1.0, 0.2 );" + (coat ? "\nclearcoatSpecularIndirect *= vLook.w;" : ""));
  };
  m.customProgramCacheKey = () => "toy" + (coat ? 1 : 0);
  return m;
};
const NONE = 0; // The engine's "no blending": looks the same for a solid thing, and lets it share its program with the clear ones.
export const solid = (good = true) => (good ? patch(new MeshPhysicalMaterial({ vertexColors: true, blending: NONE, clearcoat: 1, clearcoatRoughness: 0.08 }), true) : patch(new MeshStandardMaterial({ vertexColors: true, blending: NONE }), false));
export const glass = (good = true) => { const m = Object.assign(solid(good), { blending: NormalBlending, transparent: true, opacity: 0.46, depthWrite: false }); m.color.setScalar(1.43); return m; };
export const unlit = (how) => new MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, blending: how?.transparent ? NormalBlending : NONE, ...how });
/** Paint that only darkens what lies behind it: white changes nothing, black makes it black (the night side of a planet). three's own way to multiply would need a program more. */
export const shade = () => unlit({ transparent: true, depthWrite: false, blending: 5, blendSrc: 200, blendDst: 202 }); // CustomBlending: nothing of its own, times what is there.
