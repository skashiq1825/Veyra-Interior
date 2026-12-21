

(function (V) {
  'use strict';
  const U = V.utils, C = V.CONFIG;

  document.addEventListener('DOMContentLoaded', () => {
    const reduced = U.prefersReducedMotion();
    const viewNames = Object.keys(C.views);
    let rig = null, lighting = null;

    const ui = V.createUI({
      views: C.views,
      onView: (name) => rig && rig.goTo(name),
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
    V.boot3D = () => new Promise((resolve) => {
      // pehle loader ka aakhri frame screen pe aane do, phir heavy kaam
      requestAnimationFrame(() => setTimeout(() => boot().then(resolve), 0));
    });

           V.show3D = () => {
      // loader upar jaa chuka hai, ab dheere se fade in
      gsap.to(".hero-sec", { opacity: 1, duration: 1.5, ease: "power1.inOut" });

      if (!rig) return;
      stage.release();
      ui.reveal();
      rig.intro();
    };
  });
})((window.VEYRA = window.VEYRA || {}));