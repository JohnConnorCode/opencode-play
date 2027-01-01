/* What the reading lessons share (lesson.js, book.js): their sounds, their light, and what they remember. */
(function () {
  "use strict";
  const T = window.THREE, Path = window.LearnPath;
  const slug = (n) => n.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, ""); // A whole sentence is a recording too.
  // An old page brought back by the Back button would write old memories over new ones.
  addEventListener("pageshow", (e) => e.persisted && location.reload());
  function memory() {
    let store = {};
    try { store = JSON.parse(localStorage.getItem("learn-path")) || {}; } catch (_) {}
    return { store, keep() { try { localStorage.setItem("learn-path", JSON.stringify(store)); } catch (_) {} }, today() { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 864e5); } };
  }
  // names: the letters, words and sentences of this page.
  function sound(names) {
    const single = (n) => Path.LETTERS.includes(n), letters = names.filter(single), clips = {}, heard = (window.lessonHeard = []);
    let ctx = null, out = null, live = [];
    function wake() {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        ctx = new A();
        out = ctx.createDynamicsCompressor();
        out.connect(ctx.destination);
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {} // Also when the iPad is set to silent.
      }
      // What is missing is asked for again: a dropped download must not silence a letter for good.
      for (const n of names) if (!clips[n] && !own[n] && !toned(n)) {
        clips[n] = "coming";
        fetch(`audio/path/${slug(n)}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(n)))).then((b) => ctx.decodeAudioData(b)).then((b) => (clips[n] = b)).catch(() => delete clips[n]);
      }
      if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
    }
    for (const e of ["pointerdown", "pointerup", "keydown"]) addEventListener(e, wake, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}));
    function hush() {
      for (const s of live) { try { s.g.gain.cancelScheduledValues(ctx.currentTime); s.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); s.n.stop(ctx.currentTime + 0.12); } catch (_) {} }
      live = [];
    }
    // What a parent recorded on this device (record.html) goes before everything else.
    let own = {};
    const mine = (n) => own[n] && (own[n].buffer ||= window.OwnSounds.buffer(ctx, own[n]));
    window.OwnSounds.all().then((o) => (own = o));
    // A letter nobody has recorded yet: one soft knock, the same for every letter, so that nothing is taken for its sound. Never computer speech. The grown-ups' page says so, and leads to the recording page.
    const toned = (n) => single(n) && [...Path.STAND_IN, ...Path.LATER].includes(n) && !own[n];
    function tone(name, at, long) {
      const n = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at, d = holds(name) ? Math.min(long, 0.9) : 0.12;
      n.frequency.setValueAtTime(250, t);
      n.frequency.exponentialRampToValueAtTime(170, t + 0.12);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      n.connect(g).connect(out);
      n.start(t);
      n.stop(t + 0.14);
      live.push({ n, g });
      heard.push([performance.now() / 1000 + at, name, d, 250]);
      return d;
    }
    // One sound, from `at` for `long` seconds, with soft ends.
    function voice(name, at = 0, long = 9) {
      if (ctx && toned(name)) return tone(name, at, long);
      const b = (ctx && mine(name)) || clips[name];
      if (!ctx || !b?.duration) return 0;
      const n = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + at, d = Math.min(long, b.duration), v = 1;
      n.buffer = b;
      n.connect(g).connect(out);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + 0.012);
      g.gain.setValueAtTime(v, t + Math.max(0.013, d - 0.07));
      g.gain.linearRampToValueAtTime(0, t + d);
      n.start(t, 0, d + 0.02);
      live.push({ n, g });
      heard.push([performance.now() / 1000 + at, name, d]);
      return d;
    }
    const holds = (c) => Path.LONG.includes(c);
    // Wood on wood, a drum, and three warm bars for a word he read alone.
    function knock(freq = 320, long = 0.09, vol = 0.35, at = 0, kind = "sine") {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = kind;
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.72, t + long);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + long);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + long + 0.02);
      heard.push([performance.now() / 1000 + at, "~" + kind, freq, long, vol]);
    }
    const tok = () => (knock(430, 0.07, 0.3), knock(1250, 0.025, 0.12, 0, "triangle"));
    const chime = () => [392, 494, 659].forEach((f, i) => knock(f, 0.5, 0.16, i * 0.09, "triangle"));
    return { hush, voice, holds, knock, tok, chime };
  }
  // Null when this browser can not draw it.
  function studio(canvas) {
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); } catch (_) { return null; }
    const { INK } = window.LessonScene, scene = new T.Scene(), me = { renderer, scene, lost: false };
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene.background = new T.Color(INK.wall); // As it is: neither light nor tone reaches the background and the haze.
    scene.fog = new T.Fog(new T.Color(INK.wall), 24, 46);
    const sun = new T.DirectionalLight("#fff1d8", 0.95), sky = new T.HemisphereLight("#fdf3ff", "#e9b98a", 0.35), back = new T.DirectionalLight("#bfe0ff", 0.3);
    sun.position.set(-5, 9, 7.5);
    back.position.set(6, 5, -6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 4.6, bottom: -3.4, near: 3, far: 22 });
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.03;
    scene.add(sun, sky, back);
    // A soft studio around it, only to be mirrored in the letters, the eyes and the bowl.
    function mirror() {
      const studio = new T.Scene(), lamp = (c, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
      studio.background = new T.Color("#b9a68c");
      lamp("#ffffff", -6, 7, 5, 8, 6);
      lamp("#fff2d8", 7, 5, 4, 5, 7);
      lamp("#cfe6ff", 0, 6, -8, 12, 5);
      const pm = new T.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(studio, 0.038).texture;
      pm.dispose();
    }
    mirror();
    // An iPad may take the graphics away for a while. Then everything waits, and the mirror is drawn anew.
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); me.lost = true; });
    canvas.addEventListener("webglcontextrestored", () => { me.lost = false; mirror(); });
    // When everything stands in the scene: what shines, shines a little.
    me.shine = (g = scene) => g.traverse((m) => m.isMesh && [m.material].flat().forEach((x) => (x.envMapIntensity = 0.45)));
    return me;
  }
  window.LessonBase = { memory, sound, studio, slug };
})();
