// Minimalisasi DFA. Acuan: spesifikasi-fa.md bagian 9.5, mengikuti
// Peter Linz, An Introduction to Formal Languages and Automata (2016),
// bagian 2.4: prosedur mark (Teorema 2.3) dan prosedur reduce (Teorema 2.4).
//
// Istilah (Definisi 2.8): state p dan q DAPAT DIBEDAKAN jika ada string w
// (string pembeda) dengan δ*(p, w) ∈ F dan δ*(q, w) ∉ F, atau sebaliknya.
// Jika tidak ada, p dan q TAK DAPAT DIBEDAKAN. "Tak dapat dibedakan" adalah
// relasi ekuivalen, jadi state terbagi menjadi kelas ekuivalen; setiap kelas
// menjadi satu state di DFA minimal.

const { parseFa, SIMBOL_DICADANGKAN_FA, alasanNamaTakSahFa } = require('./parser');
const { findUnreachable } = require('./validator');
const { namaHimpunan } = require('./converter');

/**
 * Satu pasangan state (p, q), p sebelum q menurut baris `states:`.
 *
 * @typedef {object} Pasangan
 * @property {string} p
 * @property {string} q
 * @property {number|null} markedAt  0 = ditandai di langkah 2 (p ∈ F, q ∉ F
 *   atau sebaliknya); n ≥ 1 = ditandai di putaran ke-n; null = tidak pernah
 *   ditandai (p dan q tak dapat dibedakan)
 * @property {{ symbol: string, pa: string, qa: string }|null} reason
 *   alasan penandaan di putaran: δ(p, symbol) = pa, δ(q, symbol) = qa, dan
 *   pasangan (pa, qa) sudah ditandai sebelum putaran itu. null untuk langkah 2
 *   dan untuk pasangan yang tidak ditandai.
 * @property {string[]|null} witness  string pembeda sebagai deretan simbol;
 *   [] berarti λ (langkah 2). Panjangnya sama dengan markedAt.
 */

/**
 * Hasil minimalisasi DFA.
 *
 * @typedef {object} HasilMinimalisasi
 * @property {string} text  isi file .fa (dengan `type: DFA`) untuk DFA minimal
 * @property {import("./parser").Dfa} dfa  objek DFA minimal (hasil parse `text`)
 * @property {string[]} removedStates  state tak terjangkau yang dibuang (langkah 1)
 * @property {string[]} states  state yang tersisa sesudah langkah 1
 * @property {Pasangan[]} pairs  semua pasangan state yang tersisa
 * @property {string[][]} initialPartition  partisi sesudah langkah 2 ({F, Q-F})
 * @property {{ number: number, marked: Pasangan[], partition: string[][] }[]} passes
 *   putaran penandaan (langkah 3); putaran terakhir tidak menandai apa pun
 * @property {{ name: string, states: string[], isStart: boolean, isAccept: boolean,
 *   transitions: { symbol: string, toName: string }[] }[]} table
 *   tabel transisi DFA minimal, satu baris per kelas ekuivalen
 * @property {{ state: string, toName: string|null }[]} mapping
 *   state lama -> state hasil; toName null untuk state tak terjangkau yang dibuang
 * @property {boolean} alreadyMinimal  tidak ada yang dibuang maupun digabung
 */

/**
 * Minimalisasi DFA dengan prosedur mark dan reduce (Linz bagian 2.4):
 *   1. Buang state tak terjangkau dari q₀.
 *   2. Tandai setiap pasangan (p, q) dengan satu state ∈ F dan yang lain ∉ F.
 *   3. Putaran: untuk pasangan (p, q) yang belum ditandai dan setiap a ∈ Σ,
 *      jika (δ(p, a), δ(q, a)) sudah ditandai, tandai (p, q). Ulangi sampai
 *      tidak ada tanda baru.
 *   4. Pasangan yang tidak pernah ditandai tak dapat dibedakan: digabung
 *      menjadi kelas ekuivalen.
 *   5. Satu state per kelas; δ̂(X, a) = kelas yang memuat δ(p, a), p di X.
 *
 * @param {import("./parser").Dfa} dfa DFA yang sudah lolos validator (δ total)
 * @returns {HasilMinimalisasi}
 * @throws {Error} jika nama/simbol DFA (dari file .dfa lama) tidak sah di
 *   file .fa, atau jika dua kelas menghasilkan nama state yang sama
 */
function minimizeDfa(dfa) {
  periksaNamaFa(dfa);

  // δ sebagai peta: "state simbol" -> tujuan. DFA valid, jadi δ total.
  const delta = new Map();
  for (const t of dfa.transitions) delta.set(kunciDelta(t.from, t.symbol), t.to);
  const d = (q, a) => delta.get(kunciDelta(q, a));
  const alfabet = [...new Set(dfa.alphabet)];
  const F = new Set(dfa.accept);

  // ---- Langkah 1: buang state tak terjangkau ----
  const removedStates = findUnreachable(dfa);
  const dibuang = new Set(removedStates);
  const states = [...new Set(dfa.states)].filter((q) => !dibuang.has(q));

  // Semua pasangan (p, q) dengan p sebelum q menurut baris states:.
  // Peta `pasanganDari` mencari pasangan tanpa peduli urutan (p, q) atau (q, p).
  const pairs = [];
  const pasanganDari = new Map();
  for (let i = 0; i < states.length; i++) {
    for (let j = i + 1; j < states.length; j++) {
      const pasangan = { p: states[i], q: states[j], markedAt: null, reason: null, witness: null };
      pairs.push(pasangan);
      pasanganDari.set(kunciPasangan(states[i], states[j]), pasangan);
      pasanganDari.set(kunciPasangan(states[j], states[i]), pasangan);
    }
  }
  const cari = (p, q) => pasanganDari.get(kunciPasangan(p, q));

  // ---- Langkah 2: tandai pasangan (∈ F, ∉ F); string pembedanya λ ----
  for (const pasangan of pairs) {
    if (F.has(pasangan.p) !== F.has(pasangan.q)) {
      pasangan.markedAt = 0;
      pasangan.witness = [];
    }
  }
  const initialPartition = partisi(states, cari);

  // ---- Langkah 3: putaran penandaan ----
  // Di putaran ke-n hanya dipakai tanda dari putaran SEBELUMNYA (markedAt < n),
  // sesuai bukti Teorema 2.3: sesudah putaran ke-n, semua pasangan yang dapat
  // dibedakan oleh string sepanjang ≤ n sudah ditandai. Karena itu string
  // pembeda pasangan yang ditandai di putaran n panjangnya tepat n:
  //   w(p, q) = a · w(δ(p, a), δ(q, a))
  const passes = [];
  let n = 0;
  while (alfabet.length > 0 && pairs.some((x) => x.markedAt === null)) {
    n++;
    const marked = [];
    for (const pasangan of pairs) {
      if (pasangan.markedAt !== null) continue;
      for (const a of alfabet) {
        const pa = d(pasangan.p, a);
        const qa = d(pasangan.q, a);
        if (pa === qa) continue; // pasangan (r, r) tidak pernah dapat dibedakan
        const tujuan = cari(pa, qa);
        if (tujuan.markedAt !== null && tujuan.markedAt < n) {
          pasangan.reason = { symbol: a, pa, qa };
          pasangan.witness = [a, ...tujuan.witness];
          marked.push(pasangan);
          break;
        }
      }
    }
    // Tanda baru dipasang sesudah semua pasangan diperiksa.
    for (const pasangan of marked) pasangan.markedAt = n;
    passes.push({ number: n, marked, partition: partisi(states, cari) });
    if (marked.length === 0) break;
  }

  // ---- Langkah 4: kelas ekuivalen ----
  const kelas = partisi(states, cari);
  const namaKelas = kelas.map((anggota) => (anggota.length === 1 ? anggota[0] : namaHimpunan(anggota)));
  periksaTabrakanNama(kelas, namaKelas);
  const kelasDari = new Map();
  kelas.forEach((anggota, i) => anggota.forEach((q) => kelasDari.set(q, namaKelas[i])));

  // ---- Langkah 5: DFA hasil (prosedur reduce) ----
  // δ̂(X, a) diambil dari anggota pertama X; anggota lain pasti menuju kelas
  // yang sama, karena mereka tak dapat dibedakan.
  const table = kelas.map((anggota, i) => ({
    name: namaKelas[i],
    states: anggota,
    isStart: anggota.includes(dfa.start),
    isAccept: anggota.some((q) => F.has(q)),
    transitions: alfabet.map((a) => ({ symbol: a, toName: kelasDari.get(d(anggota[0], a)) })),
  }));

  const mapping = [...new Set(dfa.states)].map((q) => ({ state: q, toName: kelasDari.get(q) ?? null }));
  const alreadyMinimal = removedStates.length === 0 && kelas.every((anggota) => anggota.length === 1);

  const text = tulisTeks(table, alfabet, removedStates, alreadyMinimal);
  const hasil = parseFa(text, 'fa').automaton;
  return {
    text,
    dfa: hasil,
    removedStates,
    states,
    pairs,
    initialPartition,
    passes,
    table,
    mapping,
    alreadyMinimal,
  };
}

// Kunci peta yang tidak bisa tertukar walau nama berisi spasi atau koma.
function kunciDelta(q, a) {
  return JSON.stringify([q, a]);
}
function kunciPasangan(p, q) {
  return JSON.stringify([p, q]);
}

// Partisi menurut tanda saat ini: p dan q sekelas jika pasangan (p, q) belum
// ditandai. Kelas diurutkan menurut anggota pertamanya di baris states:,
// anggota di dalam kelas juga menurut baris states:.
function partisi(states, cari) {
  const sudah = new Set();
  const hasil = [];
  for (const p of states) {
    if (sudah.has(p)) continue;
    const anggota = [p, ...states.filter((q) => q !== p && !sudah.has(q) && cari(p, q).markedAt === null)];
    anggota.forEach((q) => sudah.add(q));
    hasil.push(anggota);
  }
  return hasil;
}

// DFA dari file .dfa lama boleh memakai nama/simbol yang tidak sah di .fa
// (sama dengan konversi DFA -> NFA, bagian 9.2).
function periksaNamaFa(dfa) {
  for (const q of dfa.states) {
    const alasan = alasanNamaTakSahFa(q);
    if (alasan) {
      throw new Error(`minimalisasi gagal: nama state '${q}' ${alasan} di file .fa; ganti namanya dulu`);
    }
  }
  for (const a of dfa.alphabet) {
    if (SIMBOL_DICADANGKAN_FA.includes(a)) {
      throw new Error(
        `minimalisasi gagal: simbol '${a}' dicadangkan untuk string kosong di file .fa; ganti simbolnya dulu`
      );
    }
  }
}

// Dua kelas berbeda tidak boleh bernama sama, mis. state asli bernama
// '[q1,q3]' dan kelas {q1, q3}.
function periksaTabrakanNama(kelas, namaKelas) {
  const pemilik = new Map();
  namaKelas.forEach((nama, i) => {
    if (pemilik.has(nama)) {
      const lain = kelas[pemilik.get(nama)];
      throw new Error(
        `minimalisasi gagal: kelas {${lain.join(', ')}} dan {${kelas[i].join(', ')}} sama-sama bernama '${nama}'; ganti nama state DFA`
      );
    }
    pemilik.set(nama, i);
  });
}

// Menulis DFA minimal sebagai teks .fa ber-`type: DFA` (bagian 9.5).
function tulisTeks(table, alfabet, removedStates, alreadyMinimal) {
  const awal = table.find((r) => r.isStart);
  const baris = ['type: DFA', '# hasil minimalisasi DFA (Linz 2016, bagian 2.4)'];
  if (alreadyMinimal) baris.push('# DFA sudah minimal: tidak ada state yang dibuang maupun digabung');
  if (removedStates.length > 0) baris.push(`# state tak terjangkau dibuang: ${removedStates.join(' ')}`);
  for (const r of table) {
    if (r.states.length > 1) baris.push(`# digabung (tak dapat dibedakan): ${r.name} = {${r.states.join(', ')}}`);
  }
  baris.push(
    `states: ${table.map((r) => r.name).join(' ')}`,
    `alphabet: ${alfabet.join(' ')}`.trimEnd(),
    `start: ${awal.name}`,
    `accept: ${table.filter((r) => r.isAccept).map((r) => r.name).join(' ')}`.trimEnd()
  );
  const transisi = table.flatMap((r) => r.transitions.map((t) => `${r.name} ${t.symbol} -> ${t.toName}`));
  if (transisi.length > 0) baris.push('', ...transisi);
  return baris.join('\n') + '\n';
}

module.exports = { minimizeDfa };
