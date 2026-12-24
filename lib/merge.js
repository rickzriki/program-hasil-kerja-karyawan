// Penggabungan dokumen saat menyimpan (perbaikan 14 Des 2026).
//
// Masalah lama: setiap perangkat mengirim SELURUH dokumen dari halaman yang
// sedang dibuka. Kalau halaman sudah terbuka lama atau dua orang menyimpan
// berdekatan, simpanan terakhir menimpa simpanan sebelumnya — entri orang
// lain hilang tanpa pesan error ("sudah diisi tapi tidak tersimpan").
//
// Sekarang server menggabungkan dokumen yang masuk dengan dokumen tersimpan:
// - entri/driver digabung per id (union), jadi entri yang belum terlihat di
//   perangkat pengirim tidak ikut terhapus;
// - id yang sama dari pengirim menang (itu hasil edit);
// - penghapusan hanya berlaku untuk id yang disebut eksplisit di
//   deletedEntryIds / deletedDriverIds (dikirim klien baru);
// - klien lama yang belum mengirim daftar hapus tetap aman: tambahannya
//   tersimpan dan tidak menimpa punya orang lain, hanya penghapusannya yang
//   belum berlaku sampai halamannya diperbarui;
// - daftar karyawan mengikuti server, kecuali pengirim menandai
//   employeesChanged (menu Kelola) — supaya halaman lama tidak
//   mengembalikan daftar lama, tetapi tambah/edit/hapus karyawan
//   dari menu Kelola tetap tersimpan.

function mergeList(serverList, incomingList, deletedIds) {
  const deleted = new Set(Array.isArray(deletedIds) ? deletedIds : []);
  const byId = new Map();
  const order = [];
  const noId = [];

  const put = (item, overwrite) => {
    if (!item || typeof item !== 'object') return;
    if (item.id === undefined || item.id === null || item.id === '') {
      noId.push(item);
      return;
    }
    if (!byId.has(item.id)) order.push(item.id);
    if (overwrite || !byId.has(item.id)) byId.set(item.id, item);
  };

  (Array.isArray(serverList) ? serverList : []).forEach((item) => put(item, false));
  (Array.isArray(incomingList) ? incomingList : []).forEach((item) => put(item, true));

  const merged = [];
  for (const id of order) {
    if (!deleted.has(id)) merged.push(byId.get(id));
  }
  // Entri tanpa id tidak bisa dideduplikasi per id; pertahankan yang unik.
  const seen = new Set(merged.map((item) => JSON.stringify(item)));
  for (const item of noId) {
    const key = JSON.stringify(item);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

export function mergeDocs(serverDoc, incomingDoc, deleted) {
  const server = serverDoc || {};
  const incoming = incomingDoc || {};
  const del = deleted || {};
  return {
    employees:
      del.employeesChanged && Array.isArray(incoming.employees)
        ? incoming.employees
        : Array.isArray(server.employees) && server.employees.length
          ? server.employees
          : Array.isArray(incoming.employees)
            ? incoming.employees
            : [],
    entries: mergeList(server.entries, incoming.entries, del.deletedEntryIds),
    driverEntries: mergeList(server.driverEntries, incoming.driverEntries, del.deletedDriverIds),
  };
}
