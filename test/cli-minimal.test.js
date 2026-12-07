// Tes CLI perintah `minimal` dan konversiFa arah 'minimal' (sub tahap 7b,
// spesifikasi bagian 9.5).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { main } = require('../src/cli');
const { konversiFa } = require('../src/fas');
const { parseFa } = require('../src/parser');

function jalankanCli(argv) {
  const out = [];
  const err = [];
  const kode = main(argv, { out: (t) => out.push(t), err: (t) => err.push(t) });
  return { kode, out, err };
}

// Folder sementara berisi file-file uji; dihapus sesudah dipakai.
function denganFolder(file, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fas-cli-min-'));
  for (const [nama, isi] of Object.entries(file)) fs.writeFileSync(path.join(dir, nama), isi);
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// Linz (2016), Contoh 2.15 (Gambar 2.18).
const LINZ_2_15 =
  'type: DFA\nstates: q0 q1 q2 q3 q4\nalphabet: 0 1\nstart: q0\naccept: q2 q4\n' +
  'q0 0 -> q1\nq0 1 -> q3\nq1 0 -> q2\nq1 1 -> q4\nq2 0 -> q1\nq2 1 -> q4\n' +
  'q3 0 -> q2\nq3 1 -> q4\nq4 0 -> q4\nq4 1 -> q4\n';
const NFA_01 = 'type: NFA\nstates: q0 q1 q2\nalphabet: 0 1\nstart: q0\naccept: q2\nq0 0 -> {q0, q1}\nq0 1 -> q0\nq1 1 -> q2\n';

test('minimal: Linz Contoh 2.15, keluaran lengkap dan file hasil bawaan <nama>-min.fa', () => {
  denganFolder({ 'linz.fa': LINZ_2_15 }, (dir) => {
    const { kode, out, err } = jalankanCli(['minimal', path.join(dir, 'linz.fa')]);
    assert.equal(kode, 0);
    assert.deepEqual(err, []);
    const tujuan = path.join(dir, 'linz-min.fa');
    assert.deepEqual(out, [
      'Minimalisasi DFA (Linz 2016, bagian 2.4: prosedur mark dan reduce)',
      '',
      'Langkah 1: buang state tak terjangkau: tidak ada',
      'Langkah 2: tandai pasangan dengan satu state ∈ F dan yang lain ∉ F',
      '  Partisi: {q0, q1, q3}, {q2, q4}',
      'Langkah 3: putaran penandaan',
      '  Putaran 1: ditandai (q0, q1), (q0, q3), (q2, q4)',
      '    Partisi: {q0}, {q1, q3}, {q2}, {q4}',
      '  Putaran 2: tidak ada tanda baru, selesai',
      '',
      'Tabel pasangan:',
      '  Pasangan | Ditandai  | Alasan                                                | String pembeda',
      '  ---------+-----------+-------------------------------------------------------+---------------',
      '  (q0, q1) | putaran 1 | δ(q0, 0) = q1, δ(q1, 0) = q2, (q1, q2) sudah ditandai | 0',
      '  (q0, q2) | langkah 2 | q2 ∈ F, q0 ∉ F                                        | λ',
      '  (q0, q3) | putaran 1 | δ(q0, 0) = q1, δ(q3, 0) = q2, (q1, q2) sudah ditandai | 0',
      '  (q0, q4) | langkah 2 | q4 ∈ F, q0 ∉ F                                        | λ',
      '  (q1, q2) | langkah 2 | q2 ∈ F, q1 ∉ F                                        | λ',
      '  (q1, q3) | -         | tak dapat dibedakan                                   | -',
      '  (q1, q4) | langkah 2 | q4 ∈ F, q1 ∉ F                                        | λ',
      '  (q2, q3) | langkah 2 | q2 ∈ F, q3 ∉ F                                        | λ',
      '  (q2, q4) | putaran 1 | δ(q2, 0) = q1, δ(q4, 0) = q4, (q1, q4) sudah ditandai | 0',
      '  (q3, q4) | langkah 2 | q4 ∈ F, q3 ∉ F                                        | λ',
      '',
      'Langkah 4: kelas ekuivalen (tak dapat dibedakan): {q0}, {q1, q3}, {q2}, {q4}',
      '',
      'Pemetaan state:',
      '  State lama | State hasil',
      '  -----------+------------',
      '  q0         | q0',
      '  q1         | [q1,q3]',
      '  q2         | q2',
      '  q3         | [q1,q3]',
      '  q4         | q4',
      '',
      'Langkah 5: tabel transisi DFA minimal (→ state awal, * state akhir):',
      '  State      | 0       | 1',
      '  -----------+---------+--------',
      '  →  q0      | [q1,q3] | [q1,q3]',
      '     [q1,q3] | q2      | q4',
      '   * q2      | [q1,q3] | q4',
      '   * q4      | q4      | q4',
      '',
      'Jumlah state: 5 -> 4',
      `Hasil disimpan ke ${tujuan}`,
    ]);
    const hasil = parseFa(fs.readFileSync(tujuan, 'utf8'), 'fa');
    assert.equal(hasil.type, 'DFA');
    assert.deepEqual(hasil.automaton.states, ['q0', '[q1,q3]', 'q2', 'q4']);
  });
});

test('minimal: state tak terjangkau dibuang dan tampil di pemetaan; nama hasil boleh diberikan', () => {
  const teks = 'states: a b c\nalphabet: 0\nstart: a\naccept: a\na 0 -> a\nb 0 -> a\nc 0 -> c\n';
  denganFolder({ 'x.dfa': teks }, (dir) => {
    const tujuan = path.join(dir, 'kecil.fa');
    const { kode, out } = jalankanCli(['minimal', path.join(dir, 'x.dfa'), tujuan]);
    assert.equal(kode, 0);
    assert.ok(out.includes('Langkah 1: buang state tak terjangkau: b, c'));
    assert.ok(out.includes('  tidak ada putaran (hanya satu state)'));
    assert.ok(out.includes('  b          | (dibuang: tak terjangkau)'));
    // satu state tersisa: tidak ada tabel pasangan
    assert.ok(!out.includes('Tabel pasangan:'));
    assert.match(fs.readFileSync(tujuan, 'utf8'), /^# state tak terjangkau dibuang: b c$/m);
  });
});

test('minimal: DFA yang sudah minimal diberi keterangan', () => {
  const teks = fs.readFileSync(path.join(__dirname, '..', 'contoh', 'berakhiran-01.dfa'), 'utf8');
  denganFolder({ 'b.dfa': teks }, (dir) => {
    const { kode, out } = jalankanCli(['minimal', path.join(dir, 'b.dfa')]);
    assert.equal(kode, 0);
    assert.ok(out.includes('DFA sudah minimal: tidak ada state yang dibuang maupun digabung.'));
    assert.ok(fs.existsSync(path.join(dir, 'b-min.fa')));
  });
});

test('minimal: Σ kosong dan semua pasangan ditandai di langkah 2', () => {
  denganFolder(
    {
      'kosong.fa': 'type: DFA\nstates: p q\nalphabet:\nstart: p\naccept: p\n',
      'dua.fa': 'type: DFA\nstates: p q\nalphabet: 0\nstart: p\naccept: p\np 0 -> q\nq 0 -> p\n',
    },
    (dir) => {
      // q tak terjangkau (Σ kosong), jadi tinggal satu state
      assert.ok(jalankanCli(['minimal', path.join(dir, 'kosong.fa')]).out.includes('  tidak ada putaran (hanya satu state)'));
      const { out } = jalankanCli(['minimal', path.join(dir, 'dua.fa')]);
      assert.ok(out.includes('  tidak ada putaran (semua pasangan sudah ditandai)'));
      assert.ok(out.includes('DFA sudah minimal: tidak ada state yang dibuang maupun digabung.'));
    }
  );
});

test('konversiFa arah minimal, Σ kosong: tanpa putaran, satu state', () => {
  const k = konversiFa('states: p\nalphabet:\nstart: p\naccept:\n', 'fa', 'DFA', 'minimal');
  assert.deepEqual(k.hasil.passes, []);
  assert.deepEqual(k.hasil.dfa.states, ['p']);
});

test('minimal: tidak menimpa file yang sudah ada (ditolak sebelum tabel dicetak)', () => {
  denganFolder({ 'linz.fa': LINZ_2_15, 'linz-min.fa': 'lama\n' }, (dir) => {
    const { kode, out, err } = jalankanCli(['minimal', path.join(dir, 'linz.fa')]);
    assert.equal(kode, 1);
    assert.deepEqual(out, []);
    assert.match(err[0], /sudah ada; pilih nama lain/);
    assert.equal(fs.readFileSync(path.join(dir, 'linz-min.fa'), 'utf8'), 'lama\n');
  });
});

test('minimal: NFA ditolak dengan saran konversi; DFA tidak valid ditolak', () => {
  denganFolder(
    { 'n.fa': NFA_01, 'rusak.dfa': 'states: q0 q1\nalphabet: 0\nstart: q0\naccept: q1\nq0 0 -> q1\n' },
    (dir) => {
      const nfa = jalankanCli(['minimal', path.join(dir, 'n.fa')]);
      assert.equal(nfa.kode, 1);
      assert.match(nfa.err[0], /n\.fa': automata ini NFA; minimalisasi hanya untuk DFA, konversi dulu NFA -> DFA/);
      const rusak = jalankanCli(['minimal', path.join(dir, 'rusak.dfa')]);
      assert.equal(rusak.kode, 1);
      assert.equal(rusak.out[0], 'File bukan DFA yang valid:');
      assert.match(rusak.out[1], /δ\(q1, 0\)/);
      assert.ok(!fs.existsSync(path.join(dir, 'n-min.fa')));
      assert.ok(!fs.existsSync(path.join(dir, 'rusak-min.fa')));
    }
  );
});

test('minimal: argumen salah mencetak pemakaian', () => {
  for (const argv of [['minimal'], ['minimal', 'a.fa', 'b.fa', 'c.fa'], ['minimal', 'a.fa', '--buang-dead-state']]) {
    const { kode, out } = jalankanCli(argv);
    assert.equal(kode, 1);
    assert.equal(out[0], 'Pemakaian:');
    assert.ok(out.includes('  node src/cli.js minimal <file.fa|file.dfa> [hasil.fa]'));
  }
});

test('konversiFa arah minimal: jenis dari luar teks, hasil dan automata asal', () => {
  const teks = LINZ_2_15.replace('type: DFA\n', '');
  const k = konversiFa(teks, 'fa', 'DFA', 'minimal');
  assert.equal(k.type, 'DFA');
  assert.deepEqual(k.errors, []);
  assert.equal(k.automaton.states.length, 5);
  assert.deepEqual(k.hasil.dfa.states, ['q0', '[q1,q3]', 'q2', 'q4']);
  // .fa tanpa type: adalah NFA, jadi ditolak
  assert.throws(() => konversiFa(teks, 'fa', undefined, 'minimal'), /minimalisasi hanya untuk DFA/);
});
