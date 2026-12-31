import { SHIFT_END_MIN, SHIFT_START_MIN } from '../core/config.js';

export function createPostFx() {
  const vignette = document.getElementById('fx-vignette');
  const danger = document.getElementById('fx-danger');
  const glitch = document.getElementById('fx-glitch');
  const dawn = document.getElementById('fx-dawn');

  function update(horrorLevel, clockMinutes, timeSec, signalLvl = 0) {
    const progress = Math.max(0, Math.min(1, (clockMinutes - SHIFT_START_MIN) / (SHIFT_END_MIN - SHIFT_START_MIN)));
    const dawnFactor = Math.max(0, (progress - 0.62) / 0.38);

    // Signal anti-glitch upgrade reduces visual horror static
    const glitchResist = Math.max(0.35, 1 - signalLvl * 0.2);
    const pulse = horrorLevel > 0.1 ? (Math.sin(timeSec * (6 + horrorLevel * 6)) * 0.5 + 0.5) : 0;

    vignette.style.opacity = String(0.78 + horrorLevel * 0.22);
    danger.style.opacity = String(horrorLevel * (0.42 + pulse * 0.45) * glitchResist);
    glitch.style.opacity =
      horrorLevel > 0.28 && Math.sin(timeSec * 29) > 0.55
        ? String(horrorLevel * 0.72 * glitchResist)
        : '0';
    dawn.style.opacity = String(dawnFactor * 0.85);
  }

  return { update };
}
