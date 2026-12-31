import nipplejs from 'nipplejs';

export function createInputController(callbacks) {
  const keys = new Set();
  const touchState = {
    steer: 0,
    throttle: 0,
    brake: 0,
    boost: false
  };

  let joystick = null;
  const touchControlsEl = document.getElementById('touch-controls');

  function detectTouchDevice() {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  }

  function applyTouchMode(mode = 'auto') {
    const show = mode === 'on' ? true : mode === 'off' ? false : detectTouchDevice();
    touchControlsEl.classList.toggle('hidden', !show);

    if (show && !joystick) {
      const zone = document.getElementById('joystick-zone');
      joystick = nipplejs.create({
        zone,
        mode: 'static',
        position: { left: '50%', top: '50%' },
        color: '#22c55e',
        size: 112
      });
      joystick.on('move', (_, data) => {
        if (data.vector) {
          touchState.steer = Math.max(-1, Math.min(1, data.vector.x));
        }
      });
      joystick.on('end', () => {
        touchState.steer = 0;
      });
    }
  }

  // Bind touch action buttons
  const bindHold = (id, onDown, onUp) => {
    const el = document.getElementById(id);
    if (!el) return;
    const start = (e) => {
      e.preventDefault();
      onDown();
    };
    const end = (e) => {
      e.preventDefault();
      onUp();
    };
    el.addEventListener('touchstart', start, { passive: false });
    el.addEventListener('touchend', end, { passive: false });
    el.addEventListener('mousedown', start);
    el.addEventListener('mouseup', end);
    el.addEventListener('mouseleave', end);
  };

  bindHold('tbtn-gas', () => { touchState.throttle = 1; }, () => { touchState.throttle = 0; });
  bindHold('tbtn-brake', () => { touchState.brake = 1; }, () => { touchState.brake = 0; });

  document.getElementById('tbtn-beam')?.addEventListener('click', () => callbacks.onToggleBeam?.());
  document.getElementById('tbtn-horn')?.addEventListener('click', () => callbacks.onHorn?.());
  document.getElementById('tbtn-phone')?.addEventListener('click', () => callbacks.onTogglePhone?.());
  document.getElementById('tbtn-interact')?.addEventListener('click', () => callbacks.onInteract?.());

  // Keyboard events
  const onKeyDown = (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const code = e.code;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }

    if (!keys.has(code)) {
      if (code === 'Tab' || code === 'KeyM') callbacks.onTogglePhone?.();
      if (code === 'KeyE') callbacks.onInteract?.();
      if (code === 'KeyH') callbacks.onHorn?.();
      if (code === 'ShiftLeft' || code === 'ShiftRight') callbacks.onToggleBeam?.();
    }
    keys.add(code);
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Gamepad API polling
  let prevButtons = [];
  function readGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads.find(Boolean);
    if (!gp) return { steer: 0, throttle: 0, brake: 0, boost: false };

    const deadzone = (v) => (Math.abs(v) < 0.14 ? 0 : v);
    const steer = deadzone(gp.axes[0] || 0);
    const throttle = gp.buttons[7]?.value || (gp.buttons[0]?.pressed ? 1 : 0);
    const brake = gp.buttons[6]?.value || (gp.buttons[1]?.pressed ? 1 : 0);
    const boost = Boolean(gp.buttons[4]?.pressed);

    const edge = (idx, fn) => {
      const pressed = Boolean(gp.buttons[idx]?.pressed);
      if (pressed && !prevButtons[idx]) fn();
    };
    edge(2, () => callbacks.onInteract?.()); // X / Square
    edge(3, () => callbacks.onTogglePhone?.()); // Y / Triangle
    edge(5, () => callbacks.onToggleBeam?.()); // RB
    edge(9, () => callbacks.onHorn?.()); // Start/Horn alt
    prevButtons = gp.buttons.map((b) => Boolean(b.pressed));

    return { steer, throttle, brake, boost };
  }

  function poll() {
    const gp = readGamepad();
    const kbThrottle = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
    const kbBrake = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space') ? 1 : 0;
    const kbSteer =
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const kbBoost = keys.has('ShiftLeft') || keys.has('ShiftRight');

    return {
      throttle: Math.max(kbThrottle, touchState.throttle, gp.throttle),
      brake: Math.max(kbBrake, touchState.brake, gp.brake),
      steer: Math.max(-1, Math.min(1, kbSteer + touchState.steer + gp.steer)),
      boost: kbBoost || touchState.boost || gp.boost
    };
  }

  return {
    applyTouchMode,
    poll,
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      joystick?.destroy();
    }
  };
}
