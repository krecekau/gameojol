import { LANDMARKS, ROAD_PORTALS } from '../core/config.js';

/**
 * Side Quest Malam — koordinat otomatis diambil dari LANDMARKS & ROAD_PORTALS
 * supaya 100% sinkron dengan jalanan organik Jakarta di config.js!
 */
export function createSideQuests() {
  const posBarat = LANDMARKS.safeDropoffs.find((d) => d.id === 'd_pos') || { x: -310, z: -55 };
  const tpu = LANDMARKS.hauntedDropoffs.find((d) => d.id === 'h_kuburan') || { x: -365, z: 405 };
  const portal = ROAD_PORTALS[0] || { x: -182.5, z: 167.5 };

  return [
    {
      id: 'sq_ronda',
      title: 'Sapa Ronda Malam',
      desc: 'Bunyikan klakson (H) dekat Pos Keamanan Sektor Barat (Pintasan Slipi).',
      reward: 25000,
      done: false,
      target: { x: posBarat.x, z: posBarat.z },
      progress: 0,
      goal: 1
    },
    {
      id: 'sq_portal',
      title: 'Cek Portal Kampung',
      desc: 'Lewati / dekati salah satu dari 5 gang yang diportal malam.',
      reward: 30000,
      done: false,
      target: { x: portal.x, z: portal.z },
      progress: 0,
      goal: 1
    },
    {
      id: 'sq_streak',
      title: 'Driver Teladan',
      desc: 'Selesaikan 2 orderan malam ini.',
      reward: 40000,
      done: false,
      target: null,
      progress: 0,
      goal: 2
    },
    {
      id: 'sq_tpu',
      title: 'Nyali Baja TPU',
      desc: 'Dekati TPU Karang Suwung (Gang Buntu Barat) sambil menyalakan lampu jauh.',
      reward: 45000,
      done: false,
      target: { x: tpu.x, z: tpu.z },
      progress: 0,
      goal: 1
    }
  ];
}

export function checkSideQuests(quests, state, events, onComplete) {
  for (let i = 0; i < quests.length; i++) {
    const q = quests[i];
    if (q.done) continue;

    if (q.id === 'sq_ronda' && events.honked) {
      const d = Math.hypot(state.player.x - q.target.x, state.player.z - q.target.z);
      if (d < 28) {
        q.progress = 1;
        q.done = true;
        onComplete(q);
      }
    } else if (q.id === 'sq_portal' && events.nearPortal) {
      q.progress = 1;
      q.done = true;
      onComplete(q);
    } else if (q.id === 'sq_streak') {
      q.progress = Math.min(q.goal, state.ordersCompleted);
      if (q.progress >= q.goal) {
        q.done = true;
        onComplete(q);
      }
    } else if (q.id === 'sq_tpu' && state.highBeam) {
      const d = Math.hypot(state.player.x - q.target.x, state.player.z - q.target.z);
      if (d < 38) {
        q.progress = 1;
        q.done = true;
        onComplete(q);
      }
    }
  }
}
