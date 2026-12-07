// Teks untuk menampilkan hasil minimalisasi DFA (sub tahap 7b dan 7c,
// spesifikasi bagian 9.5). Dipakai bersama oleh CLI (src/cli.js) dan halaman
// web (public/app.js), supaya keduanya menulis kalimat yang sama.
// Fungsi murni tanpa DOM; hasilnya dari minimizeDfa di src/minimizer.js.

(function (root) {
  // Kelas atau partisi untuk dibaca manusia: {q0}, {q1, q3}, {q2}
  function teksPartisi(kelas) {
    return kelas.map((k) => `{${k.join(', ')}}`).join(', ');
  }

  // String pembeda: deretan simbol; kosong = λ (Linz memakai λ untuk string kosong).
  function teksPembeda(w) {
    return w.length === 0 ? 'λ' : w.join('');
  }

  /**
   * Alasan penandaan sebagai bagian-bagian (CLI menggabungkannya dengan koma,
   * halaman web menulis satu bagian per baris):
   *   langkah 2:  ['q2 ∈ F, q0 ∉ F']
   *   putaran n:  ['δ(p, a) = pa', 'δ(q, a) = qa', '(pa, qa) sudah ditandai']
   *   tidak pernah ditandai: ['tak dapat dibedakan']
   * @param {object} x pasangan dari minimizeDfa
   * @param {string[]} accept F dari DFA asal
   * @returns {string[]}
   */
  function bagianAlasan(x, accept) {
    if (x.markedAt === null) return ['tak dapat dibedakan'];
    if (x.markedAt === 0) {
      // Langkah 2: satu state ∈ F, yang lain ∉ F.
      const [masuk, keluar] = new Set(accept).has(x.p) ? [x.p, x.q] : [x.q, x.p];
      return [`${masuk} ∈ F, ${keluar} ∉ F`];
    }
    const r = x.reason;
    return [`δ(${x.p}, ${r.symbol}) = ${r.pa}`, `δ(${x.q}, ${r.symbol}) = ${r.qa}`, `(${r.pa}, ${r.qa}) sudah ditandai`];
  }

  /**
   * Satu baris tabel pasangan: [pasangan, kapan ditandai, alasan, string pembeda].
   *   langkah 2:  q2 ∈ F, q0 ∉ F                         (string pembeda λ)
   *   putaran n:  δ(p, a) = pa, δ(q, a) = qa, (pa, qa) sudah ditandai
   *   tidak pernah ditandai: tak dapat dibedakan
   *
   * @param {{ p: string, q: string, markedAt: number|null,
   *   reason: { symbol: string, pa: string, qa: string }|null,
   *   witness: string[]|null }} x pasangan dari minimizeDfa
   * @param {string[]} accept F dari DFA asal
   * @returns {string[]}
   */
  function barisPasangan(x, accept) {
    const alasan = bagianAlasan(x, accept).join(', ');
    const pasangan = `(${x.p}, ${x.q})`;
    if (x.markedAt === null) return [pasangan, '-', alasan, '-'];
    const kapan = x.markedAt === 0 ? 'langkah 2' : `putaran ${x.markedAt}`;
    return [pasangan, kapan, alasan, teksPembeda(x.witness)];
  }

  /**
   * Langkah 1 sampai 3 sebagai baris teks dengan tingkat indentasi
   * (0 = judul langkah, 1 = isi, 2 = partisi sesudah putaran).
   * @param {object} h hasil minimizeDfa
   * @returns {{ tingkat: number, teks: string }[]}
   */
  function barisLangkah(h) {
    const baris = [];
    const tambah = (tingkat, teks) => baris.push({ tingkat, teks });
    tambah(
      0,
      h.removedStates.length > 0
        ? `Langkah 1: buang state tak terjangkau: ${h.removedStates.join(', ')}`
        : 'Langkah 1: buang state tak terjangkau: tidak ada'
    );
    tambah(0, 'Langkah 2: tandai pasangan dengan satu state ∈ F dan yang lain ∉ F');
    tambah(1, `Partisi: ${teksPartisi(h.initialPartition)}`);
    tambah(0, 'Langkah 3: putaran penandaan');
    if (h.passes.length === 0) {
      // Σ kosong tidak perlu pesan sendiri: tanpa simbol hanya q₀ yang
      // terjangkau, jadi tinggal satu state.
      tambah(1, h.pairs.length === 0 ? 'tidak ada putaran (hanya satu state)' : 'tidak ada putaran (semua pasangan sudah ditandai)');
    }
    for (const p of h.passes) {
      if (p.marked.length === 0) {
        tambah(1, `Putaran ${p.number}: tidak ada tanda baru, selesai`);
      } else {
        tambah(1, `Putaran ${p.number}: ditandai ${p.marked.map((x) => `(${x.p}, ${x.q})`).join(', ')}`);
        tambah(2, `Partisi: ${teksPartisi(p.partition)}`);
      }
    }
    return baris;
  }

  const api = { teksPartisi, teksPembeda, bagianAlasan, barisPasangan, barisLangkah };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Minimalisasi = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
