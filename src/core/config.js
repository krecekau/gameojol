// Skala 1:10 dari peta kota besar (~1.090 m x 1.600 m) — Jaringan jalan ORGANIK KOMPLEKS khas Jakarta
export const WORLD_WIDTH = 1090; // Sumbu X (-545 .. +545 m)
export const WORLD_DEPTH = 1600; // Sumbu Z (-800 .. +800 m)
export const WORLD_SIZE = WORLD_DEPTH;

export const SHIFT_START_MIN = 23 * 60;
export const SHIFT_END_MIN = 28 * 60 + 30;
export const GAME_SECONDS_PER_HOUR = 65;
export const TARGET_EARNINGS = 180000;
export const MAX_REJECTS = 3;

/**
 * 24 ruas jalan organik & semrawut khas Jakarta (Single Source of Truth untuk 3D, Traffic, NPC, & Mini-Map!)
 * Terdiri dari: arteri berkelok, diagonal lintas distrik, ring road bengkok, 16 gang tikus/pintas,
 * jalan buntu seram, dan 2 bundaran besar.
 */
export const ROAD_PATHS = [
  // === ARTERI UTAMA (main) ===
  // 1. Poros Sudirman-Thamrin-Senayan (Utara-Selatan berkelok)
  { id: 'sudirman', width: 16, sidewalk: 3.0, kind: 'main', pts: [[14, -710], [-22, -520], [18, -320], [-8, -140], [0, 0], [16, 175], [-20, 420], [8, 660]] },
  // 2. Poros Barat-Timur Miring (Jl. Gatot Subroto - MT Haryono)
  { id: 'protokol_ew', width: 15, sidewalk: 2.8, kind: 'main', pts: [[-485, 115], [-310, 42], [-145, 22], [0, 0], [165, -48], [325, -18], [480, 58]] },
  // 3. Diagonal Kuningan-Rasuna Said (Timur Laut ke Barat Daya)
  { id: 'rasuna_diag', width: 14, sidewalk: 2.6, kind: 'main', pts: [[385, -525], [275, -355], [140, -210], [55, -80], [0, 0], [-95, 170], [-195, 320], [-365, 425]] },
  // 4. Jalur Pesisir Utara Berkelok (Ancol-Pluit-Tanjung Priok)
  { id: 'pesisir_n', width: 13, sidewalk: 2.2, kind: 'main', pts: [[-425, -565], [-245, -665], [-80, -695], [14, -710], [195, -650], [385, -525]] },

  // === RING ROAD & KOLEKTOR BENGKOK (ring) ===
  // 5. Lingkar Dalam Utara
  { id: 'ring_nw', width: 12, sidewalk: 2.2, kind: 'ring', pts: [[-435, -145], [-315, -285], [-160, -255], [-8, -140], [140, -210], [305, -235], [455, -95]] },
  // 6. Lingkar Dalam Selatan
  { id: 'ring_se', width: 12, sidewalk: 2.2, kind: 'ring', pts: [[-445, 240], [-290, 365], [-125, 305], [16, 175], [185, 255], [345, 195], [465, 115]] },
  // 7. Lingkar Luar Barat (berkelok lewat TPU)
  { id: 'lingkar_luar_w', width: 11, sidewalk: 2.0, kind: 'ring', pts: [[-425, -565], [-465, -365], [-435, -145], [-485, 115], [-445, 240], [-365, 425], [-255, 590], [-20, 420]] },
  // 8. Lingkar Luar Timur (Industri -> Rawa Timur -> Selatan)
  { id: 'lingkar_luar_e', width: 11, sidewalk: 2.0, kind: 'ring', pts: [[385, -525], [475, -310], [455, -95], [480, 58], [465, 115], [415, 355], [275, 565], [8, 660]] },

  // === GANG TIKUS, JALAN PINTAS & KAMPUNG (alley) — 16 Ruas Rumit! ===
  // 9. Gang Kemang Barat (diagonal) — PORTAL 1
  { id: 'gang_kemang_w', width: 7.4, sidewalk: 1.4, kind: 'alley', pts: [[-310, 42], [-220, 125], [-145, 210], [-125, 305]] },
  // 10. Gang Menteng Timur — PORTAL 2
  { id: 'gang_menteng_e', width: 7.4, sidewalk: 1.4, kind: 'alley', pts: [[16, 175], [120, 120], [215, 65], [345, 195]] },
  // 11. Gang Tebet Utara — PORTAL 3
  { id: 'gang_tebet_n', width: 7.2, sidewalk: 1.4, kind: 'alley', pts: [[-315, -285], [-245, -140], [-145, 22]] },
  // 12. Gang Cempaka Timur — PORTAL 4
  { id: 'gang_cempaka_e', width: 7.2, sidewalk: 1.4, kind: 'alley', pts: [[140, -210], [225, -135], [325, -18]] },
  // 13. Gang Sunter Dalam — PORTAL 5 (menuju Utara)
  { id: 'gang_sunter_n', width: 7.2, sidewalk: 1.3, kind: 'alley', pts: [[195, -650], [250, -505], [275, -355]] },
  // 14. Pintasan Slipi-Petamburan
  { id: 'gang_slipi', width: 7.5, sidewalk: 1.4, kind: 'alley', pts: [[-435, -145], [-310, -70], [-195, -50], [-8, -140]] },
  // 15. Pintasan Rawamangun
  { id: 'gang_rawamangun', width: 7.5, sidewalk: 1.4, kind: 'alley', pts: [[305, -235], [395, -215], [475, -310]] },
  // 16. Pintasan Blok M - Radio Dalam
  { id: 'gang_blok_m', width: 7.5, sidewalk: 1.4, kind: 'alley', pts: [[-290, 365], [-160, 445], [-20, 420]] },
  // 17. Pintasan Kalibata - Pasar Minggu
  { id: 'gang_kalibata', width: 7.6, sidewalk: 1.4, kind: 'alley', pts: [[185, 255], [140, 395], [8, 660]] },
  // 18. Gang Kampung Pulo (menembus tengah selatan)
  { id: 'gang_kmp_pulo', width: 7.0, sidewalk: 1.3, kind: 'alley', pts: [[-95, 170], [45, 260], [185, 255]] },
  // 19. Gang Pluit Lama (barat laut berkelok)
  { id: 'gang_pluit', width: 7.2, sidewalk: 1.3, kind: 'alley', pts: [[-245, -665], [-290, -490], [-315, -285]] },
  // 20. Gang Manggarai Sempit (serong dekat rel)
  { id: 'gang_manggarai', width: 6.8, sidewalk: 1.2, kind: 'alley', pts: [[-160, -255], [-60, -340], [18, -320]] },
  // 21. Gang Buntu Utara (Seram — ujung h_buntu)
  { id: 'buntu_utara', width: 6.8, sidewalk: 1.2, kind: 'alley', pts: [[275, -355], [355, -405], [425, -430]] },
  // 22. Gang Buntu Rawa Timur (Seram — ujung h_rumah_kosong)
  { id: 'buntu_rawa', width: 6.8, sidewalk: 1.2, kind: 'alley', pts: [[345, 195], [360, 300], [375, 410]] },
  // 23. Gang Buntu Kebun Selatan (Seram — ujung h_kebun)
  { id: 'buntu_selatan', width: 6.8, sidewalk: 1.2, kind: 'alley', pts: [[140, 395], [185, 520], [225, 635]] },
  // 24. Gang Buntu Belakang TPU (Seram — gerbang TPU)
  { id: 'buntu_tpu', width: 6.8, sidewalk: 1.2, kind: 'alley', pts: [[-445, 240], [-395, 330], [-365, 405]] }
];

// 2 Bundaran Besar Jakarta
export const ROUNDABOUTS = [
  { x: 0, z: 0, radius: 24, name: 'Bundaran HI Cyber-2099' },
  { x: -20, z: 420, radius: 18, name: 'Bundaran Senayan Selatan' }
];

// 5 Portal Jalan Kampung Malam — SEMUA tepat di tengah gang dengan rotY tegak lurus sumbu jalan!
export const ROAD_PORTALS = [
  { id: 'pt_1', x: -182.5, z: 167.5, rotY: Math.atan2(75, 85), label: 'Portal Gang Kemang' },
  { id: 'pt_2', x: 167.5, z: 92.5, rotY: Math.atan2(95, -55), label: 'Portal Gang Menteng' },
  { id: 'pt_3', x: -245.0, z: -140.0, rotY: Math.atan2(100, 162), label: 'Portal RT 04 Tebet' },
  { id: 'pt_4', x: 225.0, z: -135.0, rotY: Math.atan2(100, 117), label: 'Portal Cempaka' },
  { id: 'pt_5', x: 250.0, z: -505.0, rotY: Math.atan2(25, 150), label: 'Portal Sunter Utara' }
];

// 4 Pom bensin eceran / Pertamini darurat — tepat di pinggir trotoar jalan!
export const FUEL_KIOSKS = [
  { id: 'pm_1', name: 'Pertamini Eceran Mas Yudi', x: 162, z: -232, price: 20000, refill: 45 },
  { id: 'pm_2', name: 'Bensin Eceran Botol Bu Sri', x: -168, z: 330, price: 20000, refill: 45 },
  { id: 'pm_3', name: 'Pertamini Darurat Timur', x: 332, z: 175, price: 20000, refill: 45 },
  { id: 'pm_4', name: 'Pertamini Pesisir Utara', x: -92, z: -682, price: 20000, refill: 45 }
];

export const DISTRICTS = [
  { id: 'pusat', name: 'Pusat Kota Neo-Jakarta', x: 0, z: 0 },
  { id: 'pesisir', name: 'Pesisir Utara & Jembatan', x: 0, z: -650 },
  { id: 'industri', name: 'Kawasan Industri Bekasi-2099', x: 340, z: -120 },
  { id: 'rawa', name: 'Rawa Kabut Timur', x: 360, z: 360 },
  { id: 'barat', name: 'Pinggiran Barat & TPU', x: -365, z: 380 },
  { id: 'selatan', name: 'Bundaran Senayan Selatan', x: -20, z: 420 }
];

export const GRAPHICS_PRESETS = {
  low: { pixelRatio: 1.0, shadows: false, shadowSize: 512, fogDensity: 0.011, rainCount: 160, antialias: false, bloom: false },
  medium: { pixelRatio: 1.5, shadows: true, shadowSize: 1024, fogDensity: 0.0085, rainCount: 420, antialias: true, bloom: true },
  high: { pixelRatio: 2.0, shadows: true, shadowSize: 2048, fogDensity: 0.007, rainCount: 720, antialias: true, bloom: true }
};

export const JACKET_COLORS = [
  { id: 'cyber_green', label: 'Hijau Cyber', hex: '#16a34a' },
  { id: 'tactical_teal', label: 'Teal Taktis', hex: '#0d9488' },
  { id: 'neon_amber', label: 'Kuning Neon', hex: '#d97706' },
  { id: 'night_indigo', label: 'Biru Malam', hex: '#1d4ed8' },
  { id: 'crimson_ops', label: 'Merah Ops', hex: '#be123c' }
];

export const BOX_COLORS = [
  { id: 'green_box', label: 'Hijau Cyber', hex: '#22c55e' },
  { id: 'cyan_box', label: 'Cyan Hologram', hex: '#06b6d4' },
  { id: 'orange_box', label: 'Oranye Panas', hex: '#f97316' },
  { id: 'purple_box', label: 'Ungu Neo', hex: '#a855f7' }
];

export const UPGRADES = [
  { id: 'engine', cat: 'Motor', name: 'Mesin Cyber-Drive', desc: 'Meningkatkan top speed motor.', baseCost: 45000, maxLevel: 3 },
  { id: 'accel', cat: 'Motor', name: 'ECU Akselerasi', desc: 'Tarikan awal & respons gas lebih cepat.', baseCost: 40000, maxLevel: 3 },
  { id: 'handling', cat: 'Motor', name: 'Ban & Suspensi Pro', desc: 'Cengkeraman belok & pengereman lebih mantap.', baseCost: 42000, maxLevel: 3 },
  { id: 'tank', cat: 'Motor', name: 'Tangki & Efisiensi', desc: 'Konsumsi bensin jauh lebih irit.', baseCost: 40000, maxLevel: 3 },
  { id: 'headlight', cat: 'Lampu', name: 'Lampu Depan LED Cyber', desc: 'Sorot lampu lebih jauh & terang.', baseCost: 38000, maxLevel: 3 },
  { id: 'fogBeam', cat: 'Lampu', name: 'Lampu Jauh Anti-Kabut', desc: 'Tembus kabut tebal & melemahkan anomali.', baseCost: 48000, maxLevel: 3 },
  { id: 'battery', cat: 'HP & GPS', name: 'Baterai Lithium-X', desc: 'Baterai HP lebih tahan gangguan anomali.', baseCost: 35000, maxLevel: 3 },
  { id: 'signal', cat: 'HP & GPS', name: 'Antena Anti-Glitch', desc: 'Kurangi gangguan sinyal saat order palsu.', baseCost: 50000, maxLevel: 3 },
  { id: 'radar', cat: 'HP & GPS', name: 'Radar Anomali', desc: 'Peringatan dini horor lebih akurat di HUD.', baseCost: 55000, maxLevel: 3 },
  { id: 'gps', cat: 'HP & GPS', name: 'GPS Hologram Stang', desc: 'Zoom & jangkauan mini-map lebih jelas.', baseCost: 32000, maxLevel: 3 }
];

// Seluruh landmark berada tepat di sisi jalan yang terhubung (mudah diakses & terverifikasi!)
export const LANDMARKS = {
  spbu: { id: 'spbu', name: 'SPBU Cyber 24 Jam', x: -16, z: -92, type: 'fuel' },
  restos: [
    { id: 'r_warteg', name: 'Warteg Neon Bahari 2099', x: -34, z: -135, type: 'resto' },
    { id: 'r_nasgor', name: 'Nasgor Cyber Mas Budi', x: 76, z: -78, type: 'resto' },
    { id: 'r_angkringan', name: 'Angkringan Holo Pak Jo', x: 30, z: 192, type: 'resto' },
    { id: 'r_mie', name: 'Mie Ayam Malam Neo-Berkah', x: 256, z: -116, type: 'resto' }
  ],
  safeDropoffs: [
    { id: 'd_perum_a', name: 'Apartemen Neo-Tower (Pusat)', x: -135, z: -240, area: 'terang' },
    { id: 'd_perum_b', name: 'Hotel Pesisir Utara', x: 42, z: -690, area: 'ramai' },
    { id: 'd_toko', name: 'Gudang Logistik Bekasi-2099', x: 322, z: -225, area: 'terang' },
    { id: 'd_pos', name: 'Pos Keamanan Sektor Barat', x: -310, z: -55, area: 'ramai' },
    { id: 'd_gang_hijau', name: 'Cluster Kamboja Holo Selatan', x: 158, z: 390, area: 'normal' }
  ],
  hauntedDropoffs: [
    { id: 'h_kuburan', name: 'TPU Karang Suwung (Gerbang Lama)', x: -365, z: 405, area: 'kuburan' },
    { id: 'h_rumah_kosong', name: 'Rumah Kosong No. 13 (Rawa Timur)', x: 375, z: 410, area: 'kosong' },
    { id: 'h_buntu', name: 'Ujung Jalan Buntu Utara', x: 425, z: -430, area: 'buntu' },
    { id: 'h_kebun', name: 'Gubuk Terbengkalai Selatan', x: 225, z: 635, area: 'sepi' }
  ]
};
