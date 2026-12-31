/**
 * Google Apps Script Backend untuk "Ojol Malam: Jakarta 2099"
 * Deploy sebagai Web App:
 *   - Execute as: Me
 *   - Who has access: Anyone
 *
 * Fitur Baru:
 *   - autoGenerateOrders(count): membuat puluhan orderan realistis & horor unik otomatis (non-template berulang!)
 *   - doGet?action=getOrders otomatis menambah orderan baru bila tab Orders masih < 12 baris!
 *   - doGet?action=generateOrders&count=20 bisa dipanggil langsung lewat URL browser untuk mengisi Sheet.
 */

const ORDER_HEADERS = ['id', 'isFake', 'customer', 'item', 'pay', 'note', 'chat', 'restoId', 'dropoffId'];

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheet_(name, headers) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  }
  return sheet;
}

function pick_(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildGeneratedRow_(idx, isFake) {
  const restos = ['r_warteg', 'r_nasgor', 'r_angkringan', 'r_mie'];
  const safeDrops = ['d_perum_a', 'd_perum_b', 'd_toko', 'd_pos', 'd_gang_hijau'];
  const hauntedDrops = ['h_kuburan', 'h_rumah_kosong', 'h_buntu', 'h_kebun'];

  const realNames = [
    'Rina', 'Agus', 'Sari', 'Pak Hendra', 'Nadia', 'Bima', 'Taufik', 'Lestari',
    'Gilang', 'Dewi', 'Fajar', 'Mbak Yuni', 'Kevin', 'Reza', 'Siska', 'Putri', 'Ilham', 'Bagas'
  ];
  const realPlaces = [
    'Kost Melati Lt. 2', 'Pos Ronda RT 04', 'Ruko Jaya Blok B', 'Apartemen Neo-Tower',
    'Studio Edit Malam', 'Warnet 24 Jam', 'Gudang Logistik', 'Lobby Hotel Pesisir', 'Cluster Kamboja'
  ];
  const realItems = [
    'Nasi Goreng Kampung + Es Teh', 'Mie Tek-Tek Kuah Pedas', 'Sate Taichan 10 Tusuk',
    'Ayam Geprek Sambal Matah', 'Martabak Telur Bebek Spesial', 'Pecel Lele + Tahu Tempe',
    'Kopi Susu Gula Aren (2 Cup)', 'Bubur Ayam Malam Tanpa Seledri', 'Soto Betawi + Emping',
    '3 Kopi Hitam + Gorengan Mix', 'Ketoprak Pedas Sedang', 'Nasi Uduk Komplit + Kerupuk',
    'Ramen Pedas Level 3 + Ocha', 'Roti Bakar Cokelat Keju'
  ];
  const realNotes = [
    'Pagar hijau tua, lampu teras nyala.', 'Titip meja satpam depan saja ya.',
    'Kalau dekat klakson pelan sekali.', 'Maaf pesan dini hari, lagi kejar deadline.',
    'Rolling door kebuka setengah, taruh kursi.', 'Hati-hati tikungan depan habis gerimis.',
    'Bapak-bapak lagi ronda di pos depan.'
  ];
  const realChats = [
    'Halo Mas, ditunggu di depan pagar ya!', 'Makasih sudah mau ambil orderan malam.',
    'Santai aja Mas, jalanan licin.', 'Nanti kalau udah dekat kabari di chat ya.',
    'Saya tunggu di lobby bawah, jaket biru.', 'Laper banget habis lembur, makasih Mas!'
  ];

  const fakeNames = [
    'Tamu Lama', 'Nomor Tidak Terdaftar', 'Ibu K***', 'Warga Baru (2019)',
    'Penjaga Lama', 'Anak Kos Kamar 13', 'Akun Terhapus', 'Suara dari Loteng'
  ];
  const fakeItems = [
    'Nasi Putih Saja (Tanpa Lauk)', '1 Porsi Soto Panas (Tanpa Sendok)',
    '3 Teh Manis Hangat (Dingin Sekali)', 'Kembang Tujuh Rupa (Edit: Mie Kuah)',
    'Bubur Polos Dingin (Tanpa Garam)', 'Kopi Hitam Pahit — 4 Gelas'
  ];
  const fakeNotes = [
    'Taruh dekat gerbang belakang TPU, jangan menoleh.',
    'Rumah gelap memang sengaja. Ketuk kaca tiga kali.',
    'Lurus terus sampai pohon beringin jalan buntu.',
    'Ikuti suara jangkrik yang berhenti.',
    'Jangan matikan mesin motor. Saya di balik pagar besi.'
  ];
  const fakeChats = [
    'Jangan matikan lampu motor. Saya menunggu sejak tahun lalu.',
    'Kalau dengar suara dari loteng, abaikan saja.',
    'Saya lihat jaketmu dari atas pohon di tikungan.',
    'Kami cuma bertiga… di belakang motormu ada satu lagi.',
    'Taro saja di tanah. Jangan lihat ke jendela.'
  ];

  const ts = new Date().getTime().toString(36);
  if (isFake) {
    return [
      'gs_f_' + ts + '_' + idx,
      true,
      pick_(fakeNames),
      pick_(fakeItems),
      58000 + Math.floor(Math.random() * 6) * 4000,
      pick_(fakeNotes),
      pick_(fakeChats),
      pick_(restos),
      pick_(hauntedDrops)
    ];
  }
  return [
    'gs_r_' + ts + '_' + idx,
    false,
    pick_(realNames) + ' (' + pick_(realPlaces) + ')',
    pick_(realItems),
    22000 + Math.floor(Math.random() * 5) * 3000,
    pick_(realNotes),
    pick_(realChats),
    pick_(restos),
    pick_(safeDrops)
  ];
}

/**
 * Jalankan fungsi ini dari editor Google Apps Script untuk mengisi otomatis puluhan orderan unik!
 */
function autoGenerateOrders(count) {
  const total = Math.max(5, Math.min(80, Number(count) || 24));
  const ordersSheet = ensureSheet_('Orders', ORDER_HEADERS);
  const existing = ordersSheet.getDataRange().getValues();
  const seen = {};
  for (let i = 1; i < existing.length; i++) {
    seen[String(existing[i][2]) + '|' + String(existing[i][3])] = true;
  }

  let added = 0;
  for (let i = 0; i < total * 2 && added < total; i++) {
    const isFake = (added % 3 === 1); // ~33% orderan anomali/horor
    const row = buildGeneratedRow_(added + 1, isFake);
    const key = String(row[2]) + '|' + String(row[3]);
    if (seen[key]) continue;
    seen[key] = true;
    ordersSheet.appendRow(row);
    added++;
  }
  return added;
}

/**
 * Setup awal Google Sheets (header + 24 order otomatis).
 */
function setupSheets() {
  const ordersSheet = ensureSheet_('Orders', ORDER_HEADERS);
  if (ordersSheet.getLastRow() < 12) {
    autoGenerateOrders(24);
  }
  ensureSheet_('Leaderboard', ['name', 'earnings', 'timeLabel', 'rating', 'date']);
  ensureSheet_('Telemetry', ['timestamp', 'event', 'name', 'earnings']);
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'getOrders';

    if (action === 'generateOrders') {
      const n = (e && e.parameter && e.parameter.count) ? Number(e.parameter.count) : 20;
      const added = autoGenerateOrders(n);
      return jsonOut_({ ok: true, added: added });
    }

    if (action === 'getOrders') {
      const sheet = ensureSheet_('Orders', ORDER_HEADERS);
      // Jika orderan di Sheet masih sedikit (< 12 baris), otomatis isi order unik baru!
      if (sheet.getLastRow() < 12) {
        autoGenerateOrders(20);
      }
      const rows = sheet.getDataRange().getValues();
      const orders = [];
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (!r[2] && !r[3]) continue;
        orders.push({
          id: r[0] || ('gs_' + i),
          isFake: String(r[1]).toLowerCase() === 'true',
          customer: String(r[2] || ''),
          item: String(r[3] || ''),
          pay: Number(r[4]) || 25000,
          note: String(r[5] || ''),
          chat: String(r[6] || ''),
          restoId: String(r[7] || 'r_warteg'),
          dropoffId: String(r[8] || '')
        });
      }
      return jsonOut_({ ok: true, count: orders.length, orders: orders });
    }

    if (action === 'getLeaderboard') {
      const sheet = ensureSheet_('Leaderboard', ['name', 'earnings', 'timeLabel', 'rating', 'date']);
      const rows = sheet.getDataRange().getValues();
      const list = [];
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        if (!r[0]) continue;
        list.push({
          name: String(r[0]),
          earnings: Number(r[1]) || 0,
          timeLabel: String(r[2] || '04:30'),
          rating: Number(r[3]) || 5.0,
          date: String(r[4] || '')
        });
      }
      list.sort(function (a, b) { return b.earnings - a.earnings; });
      return jsonOut_({ ok: true, leaderboard: list.slice(0, 15) });
    }

    return jsonOut_({ ok: false, error: 'Action tidak dikenal' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const action = data.action || '';

    if (action === 'submitScore' && data.payload) {
      const p = data.payload;
      const lb = ensureSheet_('Leaderboard', ['name', 'earnings', 'timeLabel', 'rating', 'date']);
      lb.appendRow([
        String(p.name || 'Driver').slice(0, 20),
        Number(p.earnings) || 0,
        String(p.timeLabel || '04:30'),
        Number(p.rating) || 5.0,
        String(p.date || new Date().toISOString().slice(0, 10))
      ]);

      const log = ensureSheet_('Telemetry', ['timestamp', 'event', 'name', 'earnings']);
      log.appendRow([new Date().toISOString(), 'shift_end', String(p.name || ''), Number(p.earnings) || 0]);
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: 'Payload tidak valid' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}
