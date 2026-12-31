import { LANDMARKS } from '../core/config.js';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Bank kombinatorial luas — menghasilkan ratusan variasi orderan realistis & horor non-repetitif
const REAL_NAMES = [
  'Rina', 'Agus', 'Sari', 'Pak Hendra', 'Nadia', 'Bima', 'Taufik', 'Lestari',
  'Gilang', 'Dewi', 'Fajar', 'Mbak Yuni', 'Kevin', 'Reza', 'Siska', 'Darmawan',
  'Putri', 'Ilham', 'Bagas', 'Wulan', 'Andi', 'Cici', 'Hafiz', 'Rendi'
];
const REAL_PLACES = [
  'Kost Melati Lt. 2', 'Pos Ronda RT 04', 'Ruko Jaya Blok B', 'Apartemen Neo-Tower',
  'Studio Edit Malam', 'Warnet 24 Jam', 'Gudang Logistik', 'Lobby Hotel Pesisir',
  'Cluster Kamboja', 'Garasi Motor Depan', 'Klinik Malam', 'Kontrakan Ujung'
];
const REAL_ITEMS = [
  'Nasi Goreng Kampung + Es Teh', 'Mie Tek-Tek Kuah Pedas', 'Sate Taichan 10 Tusuk',
  'Ayam Geprek Sambal Matah + Nasi', 'Martabak Telur Bebek Spesial', 'Pecel Lele + Tahu Tempe',
  'Kopi Susu Gula Aren (2 Cup)', 'Bubur Ayam Malam Tanpa Seledri', 'Soto Betawi + Emping',
  '3 Kopi Hitam + Gorengan Mix', 'Ketoprak Pedas Sedang', 'Nasi Uduk Komplit + Kerupuk',
  'Ramen Pedas Level 3 + Ocha', 'Roti Bakar Cokelat Keju', 'Pisang Goreng Madu (1 Box)'
];
const REAL_NOTES = [
  'Pagar hijau tua, lampu teras nyala kok.',
  'Titip di meja satpam depan saja ya Mas.',
  'Kalau sudah sampai bel sekali atau klakson pelan.',
  'Maaf pesan dini hari, lagi kejar deadline.',
  'Rolling door kebuka setengah, langsung taruh kursi.',
  'Hati-hati tikungan depan agak licin habis gerimis.',
  'Bapak-bapak lagi ngopi di pos, ramai kok.',
  'Uang pas ya, tip tambahan nyusul di aplikasi.'
];
const REAL_CHATS = [
  'Halo Mas, ditunggu ya di depan pagar, terima kasih!',
  'Makasih banyak udah mau ambil orderan malam-malam.',
  'Santai aja Mas, jangan ngebut jalanan basah.',
  'Nanti kalau udah dekat tinggal kabari di sini ya.',
  'Saya sudah siap di lobby bawah, jaket biru.',
  'Aduh laper banget habis lembur, makasih Mas!',
  'Hati-hati di portal gang sebelah, kadang dikunci jam segini.'
];

const FAKE_NAMES = [
  'Tamu Lama', 'Nomor Tidak Terdaftar', 'Ibu K***', 'Warga Baru (2019)',
  'Penjaga Lama', 'Anak Kos Kamar 13', 'Akun Terhapus', 'Suara dari Loteng',
  'Seseorang di Ujung', 'Pelanggan #000'
];
const FAKE_ITEMS = [
  'Nasi Putih Saja (Tanpa Lauk, Tanpa Sendok)',
  '1 Porsi Soto Panas (Jangan Dikasih Jeruk)',
  '3 Teh Manis Hangat (Minta Es di Luar)',
  'Kembang Tujuh Rupa (Coret: Mie Kuah)',
  'Bubur Polos Dingin (Tanpa Garam)',
  'Kopi Hitam Pahit — 4 Gelas (Saya Sendiri)'
];
const FAKE_NOTES = [
  'Taruh dekat gerbang belakang TPU, jangan menoleh ke dalam.',
  'Rumah gelap memang sengaja. Ketuk kaca jendela tiga kali.',
  'Lurus terus sampai pohon beringin jalan buntu.',
  'Ikuti suara jangkrik yang tiba-tiba berhenti.',
  'Jangan matikan mesin motor. Saya tunggu di balik pagar besi.',
  'Di aplikasi tertulis lantai 2, tapi rumah ini cuma satu lantai.'
];
const FAKE_CHATS = [
  'Jangan matikan lampu motornya. Saya sudah menunggu sejak tahun lalu.',
  'Lampu rumah memang mati semua. Kalau dengar suara dari loteng, abaikan.',
  'Mas sudah sampai tikungan? Saya lihat jaketmu dari atas pohon.',
  'Kami cuma bertiga… eh tidak, di belakang motor Mas ada satu lagi.',
  'Kenapa berhenti di lampu merah? Tidak ada siapa-siapa di jalan ini.',
  'Taro saja di tanah. Saya tidak punya tangan buat nerima plastiknya.'
];

let remotePool = [];
const recentKeys = [];

function rememberKey(key) {
  recentKeys.push(key);
  if (recentKeys.length > 10) recentKeys.shift();
}

export function setRemoteOrders(remoteList) {
  if (!Array.isArray(remoteList) || remoteList.length === 0) return;
  remotePool = remoteList
    .filter((o) => o && o.customer && o.item)
    .map((o, idx) => ({
      id: o.id || `gas_${idx}`,
      isFake: String(o.isFake).toLowerCase() === 'true' || o.isFake === true,
      customer: String(o.customer),
      item: String(o.item),
      pay: Number(o.pay) || 26000,
      note: String(o.note || ''),
      chat: String(o.chat || 'Ditunggu ya Mas.'),
      restoId: o.restoId || LANDMARKS.restos[idx % LANDMARKS.restos.length].id,
      dropoffId:
        o.dropoffId ||
        (String(o.isFake).toLowerCase() === 'true'
          ? LANDMARKS.hauntedDropoffs[idx % LANDMARKS.hauntedDropoffs.length].id
          : LANDMARKS.safeDropoffs[idx % LANDMARKS.safeDropoffs.length].id)
    }));
}

function buildProceduralOrder(forceFake = null) {
  const isFake = forceFake !== null ? forceFake : Math.random() < 0.38;
  const resto = pick(LANDMARKS.restos);
  const dropoff = isFake ? pick(LANDMARKS.hauntedDropoffs) : pick(LANDMARKS.safeDropoffs);
  const distMeters = Math.round(Math.hypot(dropoff.x - resto.x, dropoff.z - resto.z) * 4.5);
  const distPay = Math.round(distMeters / 120) * 1000;

  if (isFake) {
    return {
      id: `proc_f_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      isFake: true,
      customer: pick(FAKE_NAMES),
      item: pick(FAKE_ITEMS),
      pay: 58000 + Math.min(28000, distPay),
      note: pick(FAKE_NOTES),
      chat: pick(FAKE_CHATS),
      restoId: resto.id,
      dropoffId: dropoff.id
    };
  }

  return {
    id: `proc_r_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    isFake: false,
    customer: `${pick(REAL_NAMES)} (${pick(REAL_PLACES)})`,
    item: pick(REAL_ITEMS),
    pay: 22000 + Math.min(22000, distPay),
    note: pick(REAL_NOTES),
    chat: pick(REAL_CHATS),
    restoId: resto.id,
    dropoffId: dropoff.id
  };
}

export function resolveOrderLocations(order) {
  const resto =
    LANDMARKS.restos.find((r) => r.id === order.restoId) || LANDMARKS.restos[0];
  const allDrops = [...LANDMARKS.safeDropoffs, ...LANDMARKS.hauntedDropoffs];
  const dropoff =
    allDrops.find((d) => d.id === order.dropoffId) ||
    (order.isFake ? LANDMARKS.hauntedDropoffs[0] : LANDMARKS.safeDropoffs[0]);
  return { resto, dropoff };
}

export function generateNextOrder() {
  let picked = null;
  // Campur orderan dari Google Sheets (jika banyak & tidak baru muncul) dengan generator dinamis anti-repetitif
  const eligibleRemote = remotePool.filter((o) => !recentKeys.includes(o.id) && !recentKeys.includes(o.customer));
  if (eligibleRemote.length > 0 && Math.random() < 0.55) {
    picked = pick(eligibleRemote);
  } else {
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = buildProceduralOrder();
      if (!recentKeys.includes(cand.customer) && !recentKeys.includes(cand.item)) {
        picked = cand;
        break;
      }
      picked = cand;
    }
  }

  rememberKey(picked.id);
  rememberKey(picked.customer);
  rememberKey(picked.item);

  const { resto, dropoff } = resolveOrderLocations(picked);
  const distMeters = Math.round(Math.hypot(dropoff.x - resto.x, dropoff.z - resto.z) * 4.5);

  return {
    ...picked,
    resto,
    dropoff,
    distMeters,
    phase: 'offer'
  };
}
