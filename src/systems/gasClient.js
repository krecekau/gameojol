/**
 * Google Apps Script (GAS) client dengan fallback offline otomatis.
 * Menggunakan Content-Type text/plain pada POST agar bebas CORS preflight.
 */
export async function fetchRemoteOrders(gasUrl) {
  if (!gasUrl || !gasUrl.startsWith('http')) {
    return { ok: false, source: 'offline', orders: [] };
  }
  try {
    const url = `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=getOrders`;
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (Array.isArray(data.orders) && data.orders.length > 0) {
      return { ok: true, source: 'sheets', orders: data.orders };
    }
    return { ok: false, source: 'offline', orders: [] };
  } catch {
    return { ok: false, source: 'offline', orders: [] };
  }
}

export async function fetchRemoteLeaderboard(gasUrl) {
  if (!gasUrl || !gasUrl.startsWith('http')) return null;
  try {
    const url = `${gasUrl}${gasUrl.includes('?') ? '&' : '?'}action=getLeaderboard`;
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.leaderboard) ? data.leaderboard : null;
  } catch {
    return null;
  }
}

export async function submitScore(gasUrl, entry) {
  if (!gasUrl || !gasUrl.startsWith('http')) return false;
  try {
    await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'submitScore',
        payload: entry
      })
    });
    return true;
  } catch {
    return false;
  }
}
