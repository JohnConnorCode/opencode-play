/* The window onto the big 3D pages (run.js, garage.js): the picture fills the screen, the sunlight follows the toy, and a slow tablet
   draws fewer points instead of fewer pictures. */
(function () {
  "use strict";
  // step(seconds) moves everything; it is called before each picture. Null when the browser can not draw in 3D.
  window.BigStage = function (canvas, step) {
    const stage = window.LessonBase.studio(canvas);
    if (!stage) return null;
    const { T } = window.LessonScene, { renderer, scene } = stage, camera = new T.PerspectiveCamera(46, 1, 0.1, 420), sun = scene.children.find((c) => c.castShadow), sky = scene.children.find((c) => c.isHemisphereLight), shade = sun.shadow.camera;
    Object.assign(shade, { left: -12, right: 12, top: 12, bottom: -12, near: 2, far: 52 });
    sun.shadow.mapSize.set(2048, 2048);
    shade.updateProjectionMatrix();
    sun.shadow.normalBias = 0.05;
    scene.add(sun.target);
    let then = performance.now(), slow = 0, ratio = Math.min(devicePixelRatio || 1, 2);
    const me = {
      scene, camera, shine: stage.shine, shape: 1, frames: 0,
      // A place: its haze, and what stands in it.
      show(group, place) { scene.add(group); scene.background = new T.Color(place.fog); scene.fog = new T.Fog(new T.Color(place.fog), 60, 165); stage.shine(group);
        // Out here the sun is strong and warm, and the shade takes the colour of the sky above and of the ground below.
        const { col } = window.LessonScene, [color, strong] = place.sun || ["#fff1d8", 1.3];
        sun.color.copy(col(color)); sun.intensity = strong;
        sky.color.copy(col(place.mid || place.sky[0])).lerp(new T.Color("#ffffff"), 0.45); sky.groundColor.copy(col(place.sand)); sky.intensity = place.stars ? 0.75 : 0.62;
        renderer.toneMappingExposure = 0.8;
      },
      // What is no longer needed gives its memory back.
      free(group) { group.parent?.remove(group); group.traverse((m) => { if (!m.isMesh) return; m.geometry.dispose(); for (const x of [m.material].flat()) x.dispose(); }); },
      // The sun stands behind whoever looks, a little to the left: his face is bright from the front, and so are the walls.
      light(x, z) { sun.target.position.set(x, 0, z); sun.position.set(x - 11, 20, z + 16 * Math.max(-1, Math.min(1, (camera.position.z - z) / 4))); },
      ray(e) { const r = new T.Raycaster(); r.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }, camera); return r.ray; },
    };
    function size() { me.shape = innerWidth / innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); me.onsize?.(); }
    addEventListener("resize", size);
    size();
    requestAnimationFrame(function frame(now) {
      requestAnimationFrame(frame);
      const gap = now - then;
      then = now;
      if (stage.lost || document.hidden) return;
      slow = gap > 26 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 50 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; size(); }
      step(Math.min(0.05, Math.max(0.001, gap / 1000)));
      renderer.render(scene, camera);
      me.frames++;
    });
    return me;
  };
})();
