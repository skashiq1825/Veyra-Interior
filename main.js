(function (V) {
  'use strict';
  const U = V.utils, C = V.CONFIG;

  document.addEventListener('DOMContentLoaded', () => {
    const reduced = U.prefersReducedMotion();
    const viewNames = Object.keys(C.views);
    let rig = null, lighting = null;

    // ===== HERO TEXT =====
    const heroText = document.querySelectorAll('.hero-eyebrow, .hero-typography h1, .hero-description');
    gsap.set(heroText, { opacity: 0 });
    const showText = (delay = 0) => gsap.to(heroText, { opacity: 1, duration: 0.8, delay, overwrite: true });
    const hideText = () => gsap.to(heroText, { opacity: 0, duration: 0.5, overwrite: true });
    const isWide = () => !rig || rig.current === 'wide';

    const canvas = document.getElementById('scene');
    let startX = null, hidden = false;
    canvas.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    window.addEventListener('pointermove', (e) => {
      if (startX === null || hidden || Math.abs(e.clientX - startX) < 6) return;
      hidden = true;
      hideText();
    });
    const endDrag = () => {
      startX = null;
      if (hidden) { hidden = false; if (isWide()) showText(0.3); }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    const ui = V.createUI({
      views: C.views,
      onView: (name) => {
        if (rig) rig.goTo(name);
        name === 'wide' ? showText(0.3) : hideText();
      },
      onToggle: (name, on) => {
        if (!lighting) return;
        if (name === 'lights') lighting.setArtificial(on); else lighting.setDaylight(on);
        ui.setToggle(name, on);
      }
    });

    if (!U.hasWebGL() || !window.THREE || !window.THREE.GLTFLoader) {
      ui.fallback('Your browser could not start the 3D viewer. Please try a recent version of Chrome, Safari, Edge or Firefox.');
      return;
    }

    const stage = V.createStage(document.getElementById('stage'), document.getElementById('scene'));
    const { renderer, scene, camera, controls } = stage;

    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); stage.stop();
      ui.fallback('The graphics context was lost. Reload the page to restore the 3D view.');
    });

    async function boot() {
      try {
        let root;
        if (C.source === 'procedural') {
          root = V.buildRoom();
          const report = await V.loadFurniture(root, C.furniture, () => {});
          if (report.length) console.info('[VEYRA] furniture:', report.join(' | '));
        } else {
          const gltf = await V.loadModel({
            url: C.model.url, embeddedId: C.model.embeddedId, approxBytes: C.model.approxBytes, onProgress: () => {}
          });
          root = gltf.scene;
        }
        scene.add(root);
        root.updateMatrixWorld(true);

        const info = V.prepareModel(root, { renderer, config: C });
        const outlines = V.createOutlines(root, {
  threshold: 28,
  architecturalOpacity: 0.68,
  furnitureOpacity: 0.38,
  color: 0x171713,
  enabled: true
});
        const curtains = V.createCurtains(info.curtainMeshes, { config: { ...C, curtain: { ...C.curtain, rows: stage.quality.curtainRows } }, reduced });
        lighting = V.createLighting({ scene, renderer, root, info, config: C, quality: stage.quality });
        rig = V.createCameraRig({ camera, controls, stage, config: C, reduced, onViewChange: (n) => ui.setView(n) });

        stage.onTick((t) => { curtains.update(t); rig.update(); });
        ui.setView('wide'); ui.setToggle('lights', true); ui.setToggle('daylight', true);
        rig.goTo('wide', { immediate: true });

        renderer.compile(scene, camera);
        renderer.shadowMap.needsUpdate = true;
        renderer.render(scene, camera);
        stage.start();

       V.debug.ctx = {
  root,
  scene,
  camera,
  controls,
  renderer,
  lighting,
  curtains,
  outlines,
  info,
  config: C
};
        console.info('[VEYRA] model ready —', info.stats.meshes, 'meshes,', Math.round(info.stats.tris), 'triangles');

        // loader ke peeche 3D poora draw karke ek frame pe roko
        const nextFrame = () => new Promise(requestAnimationFrame);
        await nextFrame(); await nextFrame(); await nextFrame();
        rig.prepareIntro();
        renderer.render(scene, camera);
        await nextFrame(); await nextFrame();
      } catch (err) {
        console.error('[VEYRA] failed to load model', err);
        // Error handling bina loader ke console ya fallback ke through
      }
    }
    // script.js ka loader inhe call karta hai
    V.boot3D = () => new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(() => boot().then(resolve), 0));
    });

    V.show3D = () => {
      // opening: text neeche se aaye
      gsap.fromTo(heroText, { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, delay: 0.4, stagger: 0.15, ease: 'power3.out', overwrite: true });
      gsap.to('.hero-sec', { opacity: 1, duration: 1.5, ease: 'power1.inOut' });
      setTimeout(() => {
        document.querySelectorAll('.behance-sec img').forEach((img) => img.decode().catch(() => {}));
      }, 2000);

      if (!rig) return;
      stage.release();
      ui.reveal();
      rig.intro();
    };
  });
})((window.VEYRA = window.VEYRA || {}));