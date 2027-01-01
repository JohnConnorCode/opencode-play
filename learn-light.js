/* The light on the world: takes the finished 2D scene and adds glow, sun rays, moving water,
   shock waves and touch ripples on the graphics chip. Without WebGL 2 the plain scene shows. */
(function () {
  "use strict";
  const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const HEAD = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D a; uniform vec2 px;`;
  // Keep only what is bright or richly coloured, then soften it in two passes.
  const PICK = HEAD + `
void main(){ vec3 c = texture(a, uv).rgb; float m = max(c.r, max(c.g, c.b)), n = min(c.r, min(c.g, c.b));
  o = vec4(c * smoothstep(.8, 1.05, m) * (.25 + .75 * smoothstep(.25, .75, m - n)), 1.); }`;
  const BLUR = HEAD + `uniform vec2 dir;
void main(){ vec3 c = texture(a, uv).rgb * .227; vec2 d = dir * px;
  c += (texture(a, uv + d * 1.385).rgb + texture(a, uv - d * 1.385).rgb) * .316;
  c += (texture(a, uv + d * 3.231).rgb + texture(a, uv - d * 3.231).rgb) * .070; o = vec4(c, 1.); }`;
  const MIX = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D a, b; uniform vec2 size; uniform float t, dark, glow; uniform vec3 sun;
uniform vec4 pool; uniform vec4 rings[6]; uniform vec4 tint;
void main(){
  vec2 q = uv, at = vec2(uv.x, 1. - uv.y) * size; float lift = 0.;
  // Water: the picture bends, and light dances on it.
  if (pool.w > 0. && at.y > pool.x && at.y < pool.y) {
    vec2 e = (at - vec2(pool.z, (pool.x + pool.y) * .5)) / vec2(pool.w, (pool.y - pool.x) * .5);
    float inside = smoothstep(1., .82, dot(e, e) < 4. ? (pool.w > size.x ? abs(e.y) : length(e)) : 2.);
    float w = sin(at.y * .16 - t * 2.1 + sin(at.x * .017 + t) * 2.) + sin(at.x * .05 + at.y * .09 + t * 1.6);
    vec4 here = texture(a, uv); float wet = inside * smoothstep(.02, .22, min(here.b, here.g) - here.r);
    q += vec2(w * 1.7, w * .8) / size * wet;
    float ca = sin(at.x * .045 + t * 1.1 + sin(at.y * .11 + t)) * sin(at.y * .15 - t * .9 + sin(at.x * .06 - t * .7) * 1.6);
    lift += wet * pow(max(0., ca), 5.) * .27;
  }
  // Every touch and every finished word sends a wave of bent light through the scene.
  for (int i = 0; i < 6; i++) { vec4 r = rings[i]; if (r.w <= 0.) continue;
    vec2 d = at - r.xy; float l = length(d), k = (l - r.z) / 26., s = exp(-k * k) * r.w;
    q -= vec2(d.x, -d.y) / max(l, 1.) * s * 15. / size; lift += s * .12; }
  vec3 c = texture(a, q).rgb;
  // Sun rays fan out from wherever the sun is standing.
  if (sun.z > 0.) { vec2 d = at - sun.xy; float g = atan(d.y, d.x), l = length(d) / size.y;
    float ray = pow(.5 + .5 * sin(g * 9. + t * .22), 3.) * .6 + pow(.5 + .5 * sin(g * 17. - t * .31), 4.) * .5;
    c += vec3(1., .86, .52) * ray * sun.z * smoothstep(1.15, .06, l) * smoothstep(.02, .14, l) * .3; }
  c += texture(b, q).rgb * glow + lift;
  float v = dot(c, vec3(.299, .587, .114));
  c = mix(vec3(v), c, 1.09); c = mix(c, c * tint.rgb, tint.a);
  c = mix(c, c * c * (3. - 2. * c), .16);
  vec2 e = uv - .5; c *= 1. - dot(e, e) * mix(.18, .5, dark);
  o = vec4(min(c, 1.), 1.); }`;
  function create(source) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) return null;
    const small = matchMedia("(pointer: coarse)").matches;
    let ok = true, slow = 0, frames = 0;
    const program = (frag, names) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, "p");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) ok = false;
      return { p, u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) };
    };
    const pick = program(PICK, ["a", "px"]), blur = program(BLUR, ["a", "px", "dir"]);
    const mix = program(MIX, ["a", "b", "size", "t", "dark", "glow", "sun", "pool", "rings", "tint"]);
    if (!ok) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const texture = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const scene = texture(), halves = [0, 1].map(() => ({ t: texture(), f: gl.createFramebuffer() }));
    let bw = 1, bh = 1;
    const rings = [];
    canvas.id = "light";
    canvas.setAttribute("aria-hidden", "true");
    source.after(canvas);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      quit();
    });
    function quit() {
      ok = false;
      canvas.remove(); // The plain scene is underneath and keeps playing.
    }
    function resize() {
      canvas.width = source.width;
      canvas.height = source.height;
      bw = Math.max(1, source.width >> 2);
      bh = Math.max(1, source.height >> 2);
      for (const h of halves) {
        gl.bindTexture(gl.TEXTURE_2D, h.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, h.f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, h.t, 0);
      }
    }
    const pass = (to, w, h) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to);
      gl.viewport(0, 0, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    function draw(s, dt) {
      if (!ok) return;
      if (canvas.width !== source.width || canvas.height !== source.height) resize();
      // A phone or computer that can not keep up quietly goes back to the plain scene.
      if (++frames > 30 && dt > 0.045) slow++;
      else slow = Math.max(0, slow - 0.4);
      if (slow > 45 && !window.LearnLight.keep) return quit();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.useProgram(pick.p);
      pass(halves[0].f, bw, bh);
      gl.useProgram(blur.p);
      gl.uniform2f(blur.u.px, 1 / bw, 1 / bh);
      for (let i = 0; i < (small ? 2 : 3); i++) {
        gl.uniform2f(blur.u.dir, 1 + i * 1.6, 0);
        gl.bindTexture(gl.TEXTURE_2D, halves[0].t);
        pass(halves[1].f, bw, bh);
        gl.uniform2f(blur.u.dir, 0, 1 + i * 1.6);
        gl.bindTexture(gl.TEXTURE_2D, halves[1].t);
        pass(halves[0].f, bw, bh);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        if (r.age > r.life) rings.splice(i, 1);
      }
      const flat = new Float32Array(24);
      rings.slice(-6).forEach((r, i) => flat.set([r.x, r.y, r.age * r.speed, r.power * (1 - r.age / r.life)], i * 4));
      gl.useProgram(mix.p);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, halves[0].t);
      gl.uniform1i(mix.u.a, 0);
      gl.uniform1i(mix.u.b, 1);
      gl.uniform2f(mix.u.size, s.W, s.H);
      gl.uniform1f(mix.u.t, s.time % 1000);
      gl.uniform1f(mix.u.dark, s.dark);
      gl.uniform1f(mix.u.glow, 0.5 + 0.2 * s.dark);
      gl.uniform3f(mix.u.sun, ...s.sun);
      gl.uniform4f(mix.u.pool, ...s.pool);
      gl.uniform4fv(mix.u.rings, flat);
      gl.uniform4f(mix.u.tint, ...s.tint);
      pass(null, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
    }
    return {
      draw,
      quit,
      ring(x, y, power = 1, speed = 520, life = 0.9) {
        if (rings.length < 12) rings.push({ x, y, power, speed, life, age: 0 });
      },
    };
  }
  window.LearnLight = { create, keep: false };
})();
