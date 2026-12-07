// Tes minimalisasi DFA (spesifikasi bagian 9.5, tahap 7a).
// Contoh dari buku: Peter Linz, An Introduction to Formal Languages and
// Automata (2016), bagian 2.4, ditulis ulang sebagai teks .fa.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseFa } = require('../src/parser');
const { validateDfa, warnDfa } = require('../src/validator');
const { simulate } = require('../src/simulator');
const { minimizeDfa } = require('../src/minimizer');

const dfaDari = (teks) => parseFa(teks, 'fa', { type: 'DFA' }).automaton;
const ringkas = (pasangan) => pasangan.map((x) => `${x.p},${x.q}`);
// String pembeda sebagai teks; [] = λ.
const teksW = (w) => (w.length === 0 ? 'λ' : w.join(''));

// Linz, Contoh 2.15 (Gambar 2.18). Teks contoh menulis δ(q2, 0) = q3, tetapi
// Gambar 2.18 dan 2.19 menunjukkan δ(q2, 0) = q1; tes mengikuti gambar.
const LINZ_2_15 = dfaDari(`states: q0 q1 q2 q3 q4
alphabet: 0 1
start: q0
accept: q2 q4
q0 0 -> q1
q0 1 -> q3
q1 0 -> q2
q1 1 -> q4
q2 0 -> q1
q2 1 -> q4
q3 0 -> q2
q3 1 -> q4
q4 0 -> q4
q4 1 -> q4
`);

// Linz, Contoh 2.14 (Gambar 2.17a): q5 tak terjangkau.
const LINZ_2_14 = dfaDari(`states: q0 q1 q2 q3 q4 q5
alphabet: 0 1
start: q0
accept: q3 q4
q0 0 -> q1
q0 1 -> q2
q1 0 -> q2
q1 1 -> q3
q2 0 -> q2
q2 1 -> q4
q3 0 -> q3
q3 1 -> q3
q4 0 -> q4
q4 1 -> q4
q5 0 -> q5
q5 1 -> q4
`);

// Linz, Latihan 1 bagian 2.4 (halaman 71).
const LINZ_LATIHAN_1 = dfaDari(`states: q0 q1 q2 q3
alphabet: a b
start: q0
accept: q2
q0 a -> q2
q0 b -> q2
q1 a -> q2
q1 b -> q2
q2 a -> q3
q2 b -> q3
q3 a -> q3
q3 b -> q1
`);

// δ*(q, w) untuk DFA.
function deltaBintang(dfa, q, w) {
  let s = q;
  for (const a of w) s = dfa.transitions.find((t) => t.from === s && t.symbol === a).to;
  return s;
}

// Semua string atas Σ sepanjang 0 sampai n.
function semuaString(alfabet, n) {
  let lapis = [[]];
  const hasil = [[]];
  for (let k = 1; k <= n; k++) {
    lapis = lapis.flatMap((w) => alfabet.map((a) => [...w, a]));
    hasil.push(...lapis);
  }
  return hasil;
}

// Cari string pembeda p dan q dengan penelusuran melebar pada pasangan state
// (cara lain dari prosedur mark, untuk memeriksa hasilnya). null = tidak ada.
function cariPembeda(dfa, p, q) {
  const F = new Set(dfa.accept);
  const dilihat = new Set([JSON.stringify([p, q])]);
  const antrean = [[p, q, []]];
  while (antrean.length > 0) {
    const [x, y, w] = antrean.shift();
    if (F.has(x) !== F.has(y)) return w;
    for (const a of dfa.alphabet) {
      const berikut = [deltaBintang(dfa, x, [a]), deltaBintang(dfa, y, [a])];
      const kunci = JSON.stringify(berikut);
      if (!dilihat.has(kunci)) {
        dilihat.add(kunci);
        antrean.push([...berikut, [...w, a]]);
      }
    }
  }
  return null;
}

test('Linz Contoh 2.15: partisi sesudah langkah 2 dan putaran 1 sama dengan buku', () => {
  const h = minimizeDfa(LINZ_2_15);
  assert.deepEqual(h.removedStates, []);
  assert.deepEqual(h.initialPartition, [['q0', 'q1', 'q3'], ['q2', 'q4']]);
  assert.equal(h.passes.length, 2);
  assert.deepEqual(ringkas(h.passes[0].marked), ['q0,q1', 'q0,q3', 'q2,q4']);
  assert.deepEqual(h.passes[0].partition, [['q0'], ['q1', 'q3'], ['q2'], ['q4']]);
  // putaran terakhir: tidak ada tanda baru
  assert.deepEqual(h.passes[1].marked, []);
  // alasan buku: δ(q0, 0) = q1 dan δ(q1, 0) = q2, (q1, q2) sudah ditandai
  const q0q1 = h.pairs.find((x) => x.p === 'q0' && x.q === 'q1');
  assert.deepEqual(q0q1.reason, { symbol: '0', pa: 'q1', qa: 'q2' });
  assert.equal(teksW(q0q1.witness), '0');
  const q1q3 = h.pairs.find((x) => x.p === 'q1' && x.q === 'q3');
  assert.equal(q1q3.markedAt, null);
  assert.equal(q1q3.witness, null);
});

test('Linz Contoh 2.16: DFA minimal sama dengan Gambar 2.19 (label 13 = [q1,q3])', () => {
  const h = minimizeDfa(LINZ_2_15);
  assert.equal(
    h.text,
    [
      'type: DFA',
      '# hasil minimalisasi DFA (Linz 2016, bagian 2.4)',
      '# digabung (tak dapat dibedakan): [q1,q3] = {q1, q3}',
      'states: q0 [q1,q3] q2 q4',
      'alphabet: 0 1',
      'start: q0',
      'accept: q2 q4',
      '',
      'q0 0 -> [q1,q3]',
      'q0 1 -> [q1,q3]',
      '[q1,q3] 0 -> q2',
      '[q1,q3] 1 -> q4',
      'q2 0 -> [q1,q3]',
      'q2 1 -> q4',
      'q4 0 -> q4',
      'q4 1 -> q4',
      '',
    ].join('\n')
  );
  assert.deepEqual(
    h.mapping.map((m) => `${m.state}->${m.toName}`),
    ['q0->q0', 'q1->[q1,q3]', 'q2->q2', 'q3->[q1,q3]', 'q4->q4']
  );
  assert.equal(h.alreadyMinimal, false);
  assert.deepEqual(validateDfa(h.dfa), []);
});

test('Linz Contoh 2.14: q5 tak terjangkau dibuang, hasil 3 state seperti Gambar 2.17b', () => {
  const h = minimizeDfa(LINZ_2_14);
  assert.deepEqual(h.removedStates, ['q5']);
  assert.deepEqual(h.states, ['q0', 'q1', 'q2', 'q3', 'q4']);
  assert.deepEqual(h.table.map((r) => r.name), ['q0', '[q1,q2]', '[q3,q4]']);
  assert.deepEqual(
    h.table.map((r) => r.transitions.map((t) => t.toName)),
    [['[q1,q2]', '[q1,q2]'], ['[q1,q2]', '[q3,q4]'], ['[q3,q4]', '[q3,q4]']]
  );
  assert.equal(h.mapping.find((m) => m.state === 'q5').toName, null);
  assert.match(h.text, /^# state tak terjangkau dibuang: q5$/m);
  // pasangan hanya untuk state yang tersisa
  assert.ok(h.pairs.every((x) => x.p !== 'q5' && x.q !== 'q5'));
});

test('Linz Latihan 1: q0 dan q1 digabung; bahasa tetap sama', () => {
  const h = minimizeDfa(LINZ_LATIHAN_1);
  assert.deepEqual(h.table.map((r) => r.name), ['[q0,q1]', 'q2', 'q3']);
  assert.equal(h.dfa.start, '[q0,q1]');
  assert.deepEqual(h.dfa.accept, ['q2']);
  for (const w of semuaString(['a', 'b'], 7)) {
    assert.equal(simulate(h.dfa, w.join('')).accepted, simulate(LINZ_LATIHAN_1, w.join('')).accepted, w.join(''));
  }
});

test('DFA yang sudah minimal: nama tetap, diberi keterangan', () => {
  const teks = fs.readFileSync(path.join(__dirname, '..', 'contoh', 'berakhiran-01.dfa'), 'utf8');
  const dfa = parseFa(teks, 'dfa').automaton;
  const h = minimizeDfa(dfa);
  assert.equal(h.alreadyMinimal, true);
  assert.deepEqual(h.dfa.states, dfa.states);
  assert.match(h.text, /^# DFA sudah minimal/m);
  assert.doesNotMatch(h.text, /^# (digabung|state tak terjangkau)/m);
});

test('kasus tepi: F kosong -> satu state tanpa state akhir', () => {
  const h = minimizeDfa(dfaDari('states: a b c\nalphabet: 0\nstart: a\naccept:\na 0 -> b\nb 0 -> c\nc 0 -> a\n'));
  assert.deepEqual(h.initialPartition, [['a', 'b', 'c']]);
  assert.equal(h.passes.length, 1);
  assert.deepEqual(h.passes[0].marked, []);
  assert.deepEqual(h.dfa.states, ['[a,b,c]']);
  assert.deepEqual(h.dfa.accept, []);
  assert.match(h.text, /^accept:$/m);
  assert.match(h.text, /^\[a,b,c\] 0 -> \[a,b,c\]$/m);
});

test('kasus tepi: semua state ∈ F -> satu state akhir', () => {
  const h = minimizeDfa(dfaDari('states: a b\nalphabet: 0 1\nstart: a\naccept: a b\na 0 -> b\na 1 -> a\nb 0 -> a\nb 1 -> b\n'));
  assert.deepEqual(h.dfa.states, ['[a,b]']);
  assert.deepEqual(h.dfa.accept, ['[a,b]']);
});

test('kasus tepi: alfabet kosong -> tidak ada putaran; state tak terjangkau tetap dibuang', () => {
  const h = minimizeDfa(dfaDari('states: q0 q1\nalphabet:\nstart: q0\naccept: q0\n'));
  assert.deepEqual(h.removedStates, ['q1']);
  assert.deepEqual(h.passes, []);
  assert.deepEqual(h.pairs, []);
  assert.deepEqual(h.dfa.states, ['q0']);
  assert.match(h.text, /^alphabet:$/m);
  assert.deepEqual(validateDfa(h.dfa), []);
});

test('kasus tepi: satu state sudah minimal', () => {
  const h = minimizeDfa(dfaDari('states: q0\nalphabet: 0 1\nstart: q0\naccept: q0\nq0 0 -> q0\nq0 1 -> q0\n'));
  assert.equal(h.alreadyMinimal, true);
  assert.deepEqual(h.pairs, []);
  assert.deepEqual(h.passes, []);
  assert.deepEqual(h.dfa.states, ['q0']);
});

test('tabrakan nama: state asli bernama [q1,q3] dan kelas {q1, q3}', () => {
  const dfa = dfaDari(`states: q0 q1 q3 [q1,q3]
alphabet: 0
start: q0
accept: q1 q3
q0 0 -> q1
q1 0 -> q3
q3 0 -> q1
[q1,q3] 0 -> q0
`);
  // [q1,q3] tak terjangkau, jadi dibuang dulu: tidak ada tabrakan.
  assert.deepEqual(minimizeDfa(dfa).table.map((r) => r.name), ['q0', '[q1,q3]']);
  const terjangkau = dfaDari(`states: q0 q1 q3 [q1,q3]
alphabet: 0 1
start: q0
accept: [q1,q3]
q0 0 -> q1
q0 1 -> [q1,q3]
q1 0 -> q3
q1 1 -> q1
q3 0 -> q1
q3 1 -> q3
[q1,q3] 0 -> [q1,q3]
[q1,q3] 1 -> [q1,q3]
`);
  assert.throws(() => minimizeDfa(terjangkau), /minimalisasi gagal: .*sama-sama bernama '\[q1,q3\]'/);
});

test('nama state .dfa lama yang tidak sah di .fa menghentikan minimalisasi', () => {
  const dfa = parseFa('states: a,b c\nalphabet: 0\nstart: a,b\naccept: c\na,b 0 -> c\nc 0 -> c\n', 'dfa').automaton;
  assert.throws(() => minimizeDfa(dfa), /minimalisasi gagal: nama state 'a,b'/);
});

function acak(benih) {
  let x = benih;
  return () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x / 2147483648;
  };
}

test('DFA acak: bahasa sama, hasil minimal, string pembeda benar, idempoten', () => {
  const r = acak(11);
  for (let n = 0; n < 300; n++) {
    const k = 1 + Math.floor(r() * 7);
    const Q = Array.from({ length: k }, (_, i) => `q${i}`);
    const S = r() < 0.2 ? ['a'] : ['0', '1'];
    const baris = Q.flatMap((q) => S.map((a) => `${q} ${a} -> ${Q[Math.floor(r() * k)]}`));
    const teks = `states: ${Q.join(' ')}\nalphabet: ${S.join(' ')}\nstart: q0\naccept: ${Q.filter(() => r() < 0.4).join(' ')}\n${baris.join('\n')}\n`;
    const dfa = dfaDari(teks);
    const h = minimizeDfa(dfa);
    const info = `\n${teks}`;

    // Hasil valid, tanpa state tak terjangkau.
    assert.deepEqual(validateDfa(h.dfa), [], info);
    assert.deepEqual(warnDfa(h.dfa), [], info);
    // Bahasa sama (Teorema 2.4, bagian pertama).
    for (const w of semuaString(S, 6)) {
      assert.equal(simulate(h.dfa, w.join('')).accepted, simulate(dfa, w.join('')).accepted, info + w.join(''));
    }
    // Minimal (Teorema 2.4, bagian kedua): setiap dua state hasil dapat dibedakan.
    for (let i = 0; i < h.dfa.states.length; i++) {
      for (let j = i + 1; j < h.dfa.states.length; j++) {
        assert.notEqual(cariPembeda(h.dfa, h.dfa.states[i], h.dfa.states[j]), null, info);
      }
    }
    // Tanda benar (Teorema 2.3): pasangan ditandai punya string pembeda sepanjang
    // markedAt; pasangan tak ditandai memang tak dapat dibedakan.
    const F = new Set(dfa.accept);
    for (const x of h.pairs) {
      if (x.markedAt === null) {
        assert.equal(cariPembeda(dfa, x.p, x.q), null, info);
      } else {
        assert.equal(x.witness.length, x.markedAt, info);
        assert.notEqual(F.has(deltaBintang(dfa, x.p, x.witness)), F.has(deltaBintang(dfa, x.q, x.witness)), info);
        // string pembeda terpendek
        assert.equal(cariPembeda(dfa, x.p, x.q).length, x.markedAt, info);
      }
    }
    // Partisi makin halus dari putaran ke putaran; yang terakhir = kelas hasil.
    const semuaPartisi = [h.initialPartition, ...h.passes.map((p) => p.partition)];
    for (let i = 1; i < semuaPartisi.length; i++) {
      assert.ok(semuaPartisi[i].length >= semuaPartisi[i - 1].length, info);
    }
    assert.deepEqual(semuaPartisi.at(-1), h.table.map((rr) => rr.states), info);
    // Minimalisasi kedua kalinya tidak mengubah apa pun.
    const lagi = minimizeDfa(h.dfa);
    assert.equal(lagi.alreadyMinimal, true, info);
    assert.deepEqual(lagi.dfa.states, h.dfa.states, info);
  }
});
