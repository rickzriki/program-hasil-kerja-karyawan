// Penyimpanan: Upstash Redis lewat REST API (fetch biasa, tanpa dependensi).
// Env var dari integrasi Vercel Marketplace: KV_REST_API_URL + KV_REST_API_TOKEN
// (cadangan: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).
const KEY = 'hasil-kerja:data';

export const DEFAULT_EMPLOYEES = [
  'AGISTA', 'AISYAH', 'ALI', 'AMEL', 'ANDY', 'ANI', 'AWANG', 'AYU',
  'DARNO', 'DEDE', 'DINA', 'FADIL', 'HAIRIYAH', 'HARIRI', 'IMAS', 'JONI',
  'JUA', 'KARTIKA', 'MEGA', 'NOVI', 'NUR', 'PETTY', 'RIDHO', 'RIZKY',
  'SALMA', 'SITI M', 'SYAHRUL', 'TAMAH', 'TETI', 'TIARA', 'TIAS', 'TUGI',
];

export function emptyDoc() {
  return { employees: [...DEFAULT_EMPLOYEES], entries: [], driverEntries: [] };
}

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Env var Upstash Redis (KV_REST_API_URL/KV_REST_API_TOKEN) belum terpasang');
  return { url: url.replace(/\/+$/, ''), token };
}

async function fetchDoc() {
  const { url, token } = redisConfig();
  const res = await fetch(`${url}/get/${KEY}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Gagal membaca Upstash Redis (HTTP ${res.status})`);
  const data = await res.json();
  // Kunci belum ada = database memang masih kosong, bukan kegagalan.
  if (!data || data.result === null || data.result === undefined || data.result === '') return emptyDoc();
  if (typeof data.result !== 'string') throw new Error('Respons Upstash Redis tidak dikenal');
  const doc = JSON.parse(data.result);
  return {
    employees: Array.isArray(doc.employees) && doc.employees.length ? doc.employees : [...DEFAULT_EMPLOYEES],
    entries: Array.isArray(doc.entries) ? doc.entries : [],
    driverEntries: Array.isArray(doc.driverEntries) ? doc.driverEntries : [],
  };
}

export async function readDoc() {
  try {
    return await fetchDoc();
  } catch {
    return emptyDoc();
  }
}

// Untuk jalur simpan: kegagalan membaca TIDAK boleh dianggap dokumen kosong,
// karena hasil gabungan lalu ditulis menimpa data asli. Lempar error supaya
// penyimpanan dibatalkan dan pengguna melihat pesan gagal simpan.
export async function readDocStrict() {
  return fetchDoc();
}

export async function writeDoc(doc) {
  const clean = {
    employees: Array.isArray(doc.employees) && doc.employees.length ? doc.employees : [...DEFAULT_EMPLOYEES],
    entries: Array.isArray(doc.entries) ? doc.entries : [],
    driverEntries: Array.isArray(doc.driverEntries) ? doc.driverEntries : [],
  };
  const { url, token } = redisConfig();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(['SET', KEY, JSON.stringify(clean)]),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Gagal menyimpan ke Upstash Redis (HTTP ${res.status})`);
  }
}
