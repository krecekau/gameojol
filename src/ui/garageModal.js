import { BOX_COLORS, JACKET_COLORS, UPGRADES } from '../core/config.js';
import { formatRupiah } from '../core/storage.js';

export function createGarageModal(state, onApply) {
  const modal = document.getElementById('modal-garage');
  const elBalance = document.getElementById('garage-balance');
  const jacketRow = document.getElementById('jacket-swatches');
  const boxRow = document.getElementById('box-swatches');
  const helmetBtns = document.querySelectorAll('#helmet-options button');
  const jStyleBtns = document.querySelectorAll('#jacket-style-options button');
  const bTierBtns = document.querySelectorAll('#box-tier-options button');
  const upgradeList = document.getElementById('upgrade-list');

  function render() {
    elBalance.textContent = `Rp ${formatRupiah(state.save.bankBalance)}`;

    jacketRow.innerHTML = JACKET_COLORS.map(
      (c) =>
        `<button class="swatch ${state.save.jacketColor === c.hex ? 'active' : ''}" data-color="${c.hex}" title="${c.label}" style="background:${c.hex}"></button>`
    ).join('');
    jacketRow.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.save.jacketColor = btn.dataset.color;
        onApply();
        render();
      });
    });

    boxRow.innerHTML = BOX_COLORS.map(
      (c) =>
        `<button class="swatch ${state.save.boxColor === c.hex ? 'active' : ''}" data-color="${c.hex}" title="${c.label}" style="background:${c.hex}"></button>`
    ).join('');
    boxRow.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.save.boxColor = btn.dataset.color;
        onApply();
        render();
      });
    });

    helmetBtns.forEach((b) => b.classList.toggle('active', b.dataset.helmet === state.save.helmetType));
    jStyleBtns.forEach((b) => b.classList.toggle('active', b.dataset.jstyle === state.save.jacketStyle));
    bTierBtns.forEach((b) => b.classList.toggle('active', b.dataset.btier === state.save.boxTier));

    upgradeList.innerHTML = UPGRADES.map((u) => {
      const lvl = state.save.upgrades[u.id] || 0;
      const isMax = lvl >= u.maxLevel;
      const cost = u.baseCost * (lvl + 1);
      const canBuy = !isMax && state.save.bankBalance >= cost;
      return `
        <div class="upgrade-item">
          <div>
            <small class="up-cat">${u.cat}</small>
            <strong>${u.name} (Lv.${lvl}/${u.maxLevel})</strong>
            <small>${u.desc}</small>
          </div>
          <button data-up="${u.id}" data-cost="${cost}" ${!canBuy ? 'disabled' : ''}>
            ${isMax ? 'MAKS' : `Rp ${formatRupiah(cost)}`}
          </button>
        </div>
      `;
    }).join('');

    upgradeList.querySelectorAll('button[data-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.up;
        const cost = Number(btn.dataset.cost);
        if (state.save.bankBalance < cost) return;
        state.save.bankBalance -= cost;
        state.save.upgrades[id] = (state.save.upgrades[id] || 0) + 1;
        onApply();
        render();
      });
    });
  }

  helmetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.save.helmetType = btn.dataset.helmet;
      onApply();
      render();
    });
  });

  jStyleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.save.jacketStyle = btn.dataset.jstyle;
      onApply();
      render();
    });
  });

  bTierBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.btier === 'pro' && state.save.boxTier !== 'pro') {
        if (state.save.bankBalance < 65000) return;
        state.save.bankBalance -= 65000;
      }
      state.save.boxTier = btn.dataset.btier;
      onApply();
      render();
    });
  });

  function open() {
    render();
    modal.classList.remove('hidden');
  }

  function close() {
    modal.classList.add('hidden');
  }

  document.getElementById('btn-close-garage')?.addEventListener('click', close);
  document.getElementById('btn-save-garage')?.addEventListener('click', close);

  return { open, close };
}
