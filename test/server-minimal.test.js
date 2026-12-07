// Tes API minimalisasi DFA dan teks bersama public/minimalisasi.js
// (sub tahap 7c, spesifikasi bagian 9.5).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buatServer } = require('../src/web/server');
const { parseFa } = require('../src/parser');
const { minimizeDfa } = require('../src/minimizer');
const M = require('../public/minimalisasi');

let server;
let alamat;

before(async () => {
  server = buatServer();
  await new Promise((resolve) => server.listen(0, resolve));
  alamat = `http://localhost:${server.address().port}`;
});

after(() => server.close());

const post = async (body) => {
  const res = await fetch(alamat + '/api/konversi', { method: 'POST', body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

// Linz (2016), Contoh 2.15 (Gambar 2.18), tanpa baris type: (jenis dari field type).
const LINZ_2_15 =
  'states: q0 q1 q2 q3 q4\nalphabet: 0 1\nstart: q0\naccept: q2 q4\n' +
  'q0 0 -> q1\nq0 1 -> q3\nq1 0 -> q2\nq1 1 -> q4\nq2 0 -> q1\nq2 1 -> q4\n' +
  'q3 0 -> q2\nq3 1 -> q4\nq4 0 -> q4\nq4 1 -> q4\n';

// ---------- API ----------

test('API minimal: hasil minimizeDfa dan automata asal', async () => {
  const { status, data } = await post({ teks: LINZ_2_15, format: 'fa', type: 'DFA', arah: 'minimal' });
  assert.equal(status, 200);
  assert.equal(data.type, 'DFA');
  assert.deepEqual(data.errors, []);
  assert.deepEqual(data.automaton.accept, ['q2', 'q4']);
  assert.deepEqual(data.hasil.table.map((r) => r.name), ['q0', '[q1,q3]', 'q2', 'q4']);
  assert.deepEqual(data.hasil.initialPartition, [['q0', 'q1', 'q3'], ['q2', 'q4']]);
  assert.equal(data.hasil.passes.length, 2);
  assert.match(data.hasil.text, /^type: DFA\n/);
  assert.equal(data.hasil.alreadyMinimal, false);
});

test('API minimal: file .dfa lama juga bisa', async () => {
  const teks = fs.readFileSync(path.join(__dirname, '..', 'contoh', 'berakhiran-01.dfa'), 'utf8');
  const { status, data } = await post({ teks, format: 'dfa', arah: 'minimal' });
  assert.equal(status, 200);
  assert.equal(data.hasil.alreadyMinimal, true);
});

test('API minimal: NFA dijawab 400 dengan saran konversi; DFA tidak valid 200 dengan errors', async () => {
  const nfa = await post({ teks: LINZ_2_15, format: 'fa', type: 'NFA', arah: 'minimal' });
  assert.equal(nfa.status, 400);
  assert.match(nfa.data.error, /minimalisasi hanya untuk DFA, konversi dulu NFA -> DFA/);
  const rusak = await post({ teks: 'states: q0 q1\nalphabet: 0\nstart: q0\naccept: q1\nq0 0 -> q1\n', format: 'dfa', arah: 'minimal' });
  assert.equal(rusak.status, 200);
  assert.equal(rusak.data.hasil, null);
  assert.equal(rusak.data.errors.length, 1);
});

test('API minimal: tabrakan nama dijawab 400', async () => {
  const teks =
    'states: q0 q1 q3 [q1,q3]\nalphabet: 0 1\nstart: q0\naccept: [q1,q3]\n' +
    'q0 0 -> q1\nq0 1 -> [q1,q3]\nq1 0 -> q3\nq1 1 -> q1\nq3 0 -> q1\nq3 1 -> q3\n' +
    '[q1,q3] 0 -> [q1,q3]\n[q1,q3] 1 -> [q1,q3]\n';
  const { status, data } = await post({ teks, format: 'fa', type: 'DFA', arah: 'minimal' });
  assert.equal(status, 400);
  assert.match(data.error, /minimalisasi gagal: .*sama-sama bernama/);
});

// ---------- teks bersama (public/minimalisasi.js) ----------

test('teksPartisi dan teksPembeda', () => {
  assert.equal(M.teksPartisi([['q0'], ['q1', 'q3']]), '{q0}, {q1, q3}');
  assert.equal(M.teksPartisi([]), '');
  assert.equal(M.teksPembeda([]), 'λ');
  assert.equal(M.teksPembeda(['0', '1']), '01');
});

test('barisPasangan: langkah 2, putaran, dan tak dapat dibedakan', () => {
  const dfa = parseFa(LINZ_2_15, 'fa', { type: 'DFA' }).automaton;
  const h = minimizeDfa(dfa);
  const cari = (p, q) => M.barisPasangan(h.pairs.find((x) => x.p === p && x.q === q), dfa.accept);
  assert.deepEqual(cari('q0', 'q2'), ['(q0, q2)', 'langkah 2', 'q2 ∈ F, q0 ∉ F', 'λ']);
  assert.deepEqual(cari('q2', 'q3'), ['(q2, q3)', 'langkah 2', 'q2 ∈ F, q3 ∉ F', 'λ']);
  assert.deepEqual(cari('q0', 'q1'), [
    '(q0, q1)',
    'putaran 1',
    'δ(q0, 0) = q1, δ(q1, 0) = q2, (q1, q2) sudah ditandai',
    '0',
  ]);
  assert.deepEqual(cari('q1', 'q3'), ['(q1, q3)', '-', 'tak dapat dibedakan', '-']);
});

test('bagianAlasan: bagian-bagian alasan, sama dengan kolom alasan barisPasangan', () => {
  const dfa = parseFa(LINZ_2_15, 'fa', { type: 'DFA' }).automaton;
  const h = minimizeDfa(dfa);
  const q0q1 = h.pairs.find((x) => x.p === 'q0' && x.q === 'q1');
  assert.deepEqual(M.bagianAlasan(q0q1, dfa.accept), ['δ(q0, 0) = q1', 'δ(q1, 0) = q2', '(q1, q2) sudah ditandai']);
  for (const x of h.pairs) assert.equal(M.bagianAlasan(x, dfa.accept).join(', '), M.barisPasangan(x, dfa.accept)[2]);
});

test('barisLangkah: tingkat judul, isi, dan partisi; kasus satu state', () => {
  const h = minimizeDfa(parseFa(LINZ_2_15, 'fa', { type: 'DFA' }).automaton);
  assert.deepEqual(M.barisLangkah(h), [
    { tingkat: 0, teks: 'Langkah 1: buang state tak terjangkau: tidak ada' },
    { tingkat: 0, teks: 'Langkah 2: tandai pasangan dengan satu state ∈ F dan yang lain ∉ F' },
    { tingkat: 1, teks: 'Partisi: {q0, q1, q3}, {q2, q4}' },
    { tingkat: 0, teks: 'Langkah 3: putaran penandaan' },
    { tingkat: 1, teks: 'Putaran 1: ditandai (q0, q1), (q0, q3), (q2, q4)' },
    { tingkat: 2, teks: 'Partisi: {q0}, {q1, q3}, {q2}, {q4}' },
    { tingkat: 1, teks: 'Putaran 2: tidak ada tanda baru, selesai' },
  ]);
  const satu = minimizeDfa(parseFa('states: a b\nalphabet:\nstart: a\naccept:\n', 'fa', { type: 'DFA' }).automaton);
  assert.deepEqual(
    M.barisLangkah(satu).map((b) => b.teks),
    [
      'Langkah 1: buang state tak terjangkau: b',
      'Langkah 2: tandai pasangan dengan satu state ∈ F dan yang lain ∉ F',
      'Partisi: {a}',
      'Langkah 3: putaran penandaan',
      'tidak ada putaran (hanya satu state)',
    ]
  );
});

test('halaman web memuat minimalisasi.js sebelum app.js dan tombol Minimalkan DFA', async () => {
  const html = await (await fetch(alamat + '/')).text();
  assert.ok(html.indexOf('minimalisasi.js') > 0 && html.indexOf('minimalisasi.js') < html.indexOf('app.js'));
  assert.match(html, /id="tombol-minimal"/);
  const js = await fetch(alamat + '/minimalisasi.js');
  assert.equal(js.status, 200);
});
