import GUI from 'lil-gui';

/**
 * Dev Visual Tuner (toggle dengan tombol F2 atau tambahkan ?dev=1 di URL).
 * Memungkinkan atur kabut, bloom, exposure, petir, dan preview horor secara real-time.
 */
export function createDevGui(sceneMgr, state, audio) {
  let gui = null;
  let visible = false;

  function ensureGui() {
    if (gui) return gui;
    gui = new GUI({ title: 'Ojol 2099 — Visual Tuner (F2)' });
    const o = sceneMgr.debugOverrides;

    const visual = gui.addFolder('Atmosfer & Bloom');
    visual.add(o, 'fogMult', 0.2, 2.5, 0.05).name('Kepadatan Kabut');
    visual.add(o, 'bloomStrength', 0, 1.5, 0.02).name('Kekuatan Bloom');
    visual.add(o, 'bloomThreshold', 0.1, 1.2, 0.02).name('Threshold Bloom');
    visual.add(o, 'exposure', 0.6, 2.2, 0.02).name('Exposure');
    visual.add(o, 'envIntensity', 0, 1.2, 0.02).name('Pantulan Env');
    visual.open();

    const fx = gui.addFolder('Test Horor & Audio');
    const actions = {
      petir: () => {
        sceneMgr.triggerLightning();
        setTimeout(() => audio.playThunder(), 350);
      },
      jumpscare: () => audio.playJumpscare(),
      bisikan: () => audio.playWhisper(),
      toggleHorror: () => {
        state.horrorLevel = state.horrorLevel > 0.4 ? 0 : 0.85;
      }
    };
    fx.add(actions, 'petir').name('Picu Petir + Guntur');
    fx.add(actions, 'jumpscare').name('Tes SFX Jumpscare');
    fx.add(actions, 'bisikan').name('Tes SFX Bisikan');
    fx.add(actions, 'toggleHorror').name('Toggle Mode Horor');
    fx.open();

    return gui;
  }

  function toggle() {
    const g = ensureGui();
    visible = !visible;
    if (visible) g.show();
    else g.hide();
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F2') {
      e.preventDefault();
      toggle();
    }
  });

  if (new URLSearchParams(window.location.search).has('dev')) {
    visible = true;
    ensureGui().show();
  }

  return { toggle };
}
