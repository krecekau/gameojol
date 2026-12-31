/**
 * Tutorial Interaktif Awal Permainan — otomatis menyesuaikan perangkat aktif:
 * - PC / Keyboard
 * - Mobile / Tablet (Touch Virtual Joystick)
 * - Gamepad / Controller
 * Bisa dibuka ulang kapan saja lewat tombol F1.
 */
export function createTutorialOverlay(state, onSave) {
  const overlay = document.createElement('div');
  overlay.id = 'tutorial-overlay';
  overlay.style.cssText = [
    'position:fixed', 'inset:0', 'z-index:90', 'display:none',
    'align-items:center', 'justify-content:center',
    'background:rgba(4,8,18,0.82)', 'backdrop-filter:blur(10px)',
    'padding:16px', 'font-family:inherit'
  ].join(';');

  const guides = {
    pc: {
      label: 'PC / Keyboard',
      rows: [
        ['W / S / ↑ / ↓', 'Gas, Rem, & Mundur'],
        ['A / D / ← / →', 'Belok kiri / kanan'],
        ['Shift', 'Boost kecepatan'],
        ['Tab', 'Buka / tutup HP (wajib berhenti dulu)'],
        ['L', 'Lampu jauh anti-kabut & tembus anomali'],
        ['H', 'Klakson — usir anomali di dekatmu (+Rp 10.000)'],
        ['E', 'Ambil pesanan, antar, isi SPBU / Pertamini'],
        ['F1 / F2', 'Buka Tutorial / Visual Tuner (lil-gui)']
      ]
    },
    mobile: {
      label: 'HP / Tablet',
      rows: [
        ['Joystick Kiri', 'Dorong atas/bawah untuk gas & rem, kiri/kanan belok'],
        ['Tombol Boost', 'Ngebut kabur dari pengejaran anomali'],
        ['Tombol Lampu', 'Nyalakan lampu jauh di area kabut / TPU'],
        ['Tombol Klakson', 'Usir anomali pejalan kaki untuk bonus +Rp 10.000'],
        ['Tombol HP', 'Cek order, chat, misi sampingan, & mini-MOBA (berhenti dulu)'],
        ['Tombol Aksi', 'Muncul otomatis dekat resto, tujuan, SPBU, & Pertamini']
      ]
    },
    gamepad: {
      label: 'Gamepad',
      rows: [
        ['Stik Kiri', 'Belok kiri / kanan'],
        ['RT / R2', 'Gas & akselerasi'],
        ['LT / L2', 'Rem / mundur'],
        ['A / Cross', 'Ambil / antar pesanan & isi bensin'],
        ['B / Circle', 'Klakson pengusir anomali (+Rp 10.000)'],
        ['X / Square', 'Lampu jauh anti-kabut'],
        ['Y / Triangle', 'Buka / tutup HP (wajib berhenti dulu)']
      ]
    }
  };

  function detectDevice() {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    if (pads.length > 0) return 'gamepad';
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouch && window.innerWidth <= 1024) return 'mobile';
    return 'pc';
  }

  let activeTab = detectDevice();

  function render() {
    const g = guides[activeTab];
    const rowsHtml = g.rows.map(([key, desc]) => `
      <div style="display:flex;justify-content:space-between;gap:12px;padding:7px 10px;border-bottom:1px solid rgba(148,163,184,0.16);font-size:12.5px">
        <strong style="color:#00f0ff;white-space:nowrap">${key}</strong>
        <span style="color:#e2e8f0;text-align:right">${desc}</span>
      </div>
    `).join('');

    const tabsHtml = Object.entries(guides).map(([id, info]) => `
      <button data-tut-tab="${id}" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid ${id === activeTab ? '#00f0ff' : 'rgba(148,163,184,0.28)'};background:${id === activeTab ? 'rgba(0,240,255,0.16)' : 'rgba(15,23,42,0.7)'};color:${id === activeTab ? '#00f0ff' : '#cbd5e1'};font-weight:700;font-size:12px;cursor:pointer">
        ${info.label}
      </button>
    `).join('');

    overlay.innerHTML = `
      <div style="width:100%;max-width:520px;background:rgba(8,14,28,0.96);border:1px solid rgba(0,240,255,0.45);border-radius:16px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.65)">
        <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;color:#38bdf8;margin-bottom:4px">OJOL MALAM 2099 — PANDUAN SHIFT</div>
        <h3 style="margin:0 0 12px;font-size:19px;color:#f8fafc">Cara Bermain (${g.label})</h3>
        <div style="display:flex;gap:8px;margin-bottom:12px">${tabsHtml}</div>
        <div style="background:rgba(2,6,23,0.75);border-radius:10px;border:1px solid rgba(148,163,184,0.18);margin-bottom:12px">${rowsHtml}</div>
        <div style="font-size:11.5px;color:#fde68a;background:rgba(217,119,6,0.14);border:1px solid rgba(245,158,11,0.35);border-radius:8px;padding:8px 10px;margin-bottom:14px">
          Tips: Waspadai orderan bernada janggal &amp; alamat sepi (TPU / jalan buntu). Tekan klakson dekat anomali untuk bonus <strong>+Rp 10.000</strong>.
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#94a3b8;cursor:pointer">
            <input id="tut-dont-show" type="checkbox" ${state.save.tutorialDone ? 'checked' : ''} />
            Jangan tampilkan lagi
          </label>
          <button id="tut-start-btn" class="btn-primary" style="padding:10px 22px;font-size:13px;cursor:pointer">SIAP NARIK!</button>
        </div>
      </div>
    `;

    overlay.querySelectorAll('[data-tut-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tutTab;
        render();
      });
    });

    overlay.querySelector('#tut-start-btn')?.addEventListener('click', () => {
      const checked = Boolean(overlay.querySelector('#tut-dont-show')?.checked);
      if (checked !== state.save.tutorialDone) {
        state.save.tutorialDone = checked;
        onSave?.();
      }
      hide();
    });
  }

  function show() {
    activeTab = detectDevice();
    render();
    overlay.style.display = 'flex';
  }

  function hide() {
    overlay.style.display = 'none';
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
      e.preventDefault();
      if (overlay.style.display === 'flex') hide();
      else show();
    }
  });

  document.body.appendChild(overlay);
  return { show, hide };
}
