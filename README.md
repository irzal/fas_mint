# Finite Automata Simulator (FAS)

Webapp dan CLI Node.js untuk mensimulasikan DFA dan NFA, serta mengonversi
NFA ke DFA (konstruksi subset) dan sebaliknya. Format file mengikuti
[`spesifikasi-fa.md`](spesifikasi-fa.md). Tanpa library eksternal: tidak perlu `npm install`.

## Menjalankan

Butuh Node.js 18 atau lebih baru.

```
npm start          # server web di http://localhost:3000 (ganti port: PORT=8080 npm start)
npm run dev        # sama, tetapi server restart otomatis saat file berubah
npm test           # menjalankan semua tes (node --test)
npm run cli -- contoh/berakhiran-01.dfa 0101
```

CLI (`src/cli.js`) membaca file `.fa` dan `.dfa`; DFA atau NFA ditentukan oleh
ekstensi dan baris `type:`:

```
node src/cli.js <file.fa|file.dfa> [string-input] [--pohon] # jalankan string (kosong = ε); --pohon: pohon komputasi NFA
node src/cli.js ke-dfa <file.fa> [hasil.fa]                # NFA -> DFA, cetak tabel langkah
node src/cli.js ke-nfa <file.fa|file.dfa> [hasil.fa] [--buang-dead-state]   # DFA -> NFA
node src/cli.js minimal <file.fa|file.dfa> [hasil.fa]       # minimalisasi DFA (Linz 2.4), cetak langkah
```

Tanpa nama file hasil, konversi menulis `<nama>-dfa.fa` atau `<nama>-nfa.fa`,
dan minimalisasi menulis `<nama>-min.fa`, di folder yang sama. File yang sudah ada tidak pernah ditimpa.

## Memakai halaman web

1. Mulai dari "NFA baru" atau "DFA baru", pilih contoh di "Muat contoh", atau
   buka file `.fa`/`.dfa` dari komputer (tombol Buka…, atau seret file ke
   kotak definisi).
2. "Jenis automata" menunjukkan apakah dokumen dibaca sebagai DFA atau NFA.
   Untuk dokumen `.fa` jenisnya bisa diganti di sini; baris `type:` tidak
   ditulis di kotak definisi, tetapi ditambahkan otomatis saat menyimpan.
   Dokumen `.dfa` (file lama) selalu DFA; "Jadikan .fa (type: DFA)" mengubahnya
   menjadi dokumen `.fa`, dan "Jadikan .dfa" sebaliknya (hanya untuk DFA).
3. Kotak "Pemeriksaan" langsung memberi tahu jika automata belum valid,
   misalnya `δ(q1, 1) belum didefinisikan`. Diagram state ikut diperbarui
   saat mengetik.
4. Tulis string input (kosongkan untuk ε), lalu tekan Jalankan (atau Enter).
   Hasil DITERIMA/DITOLAK dan tabel jejak muncul, lalu jejaknya diputar di
   diagram: state aktif, panah δ yang dipakai, dan simbol yang dibaca
   disorot. Pakai tombol Awal, Mundur, Putar/Jeda, dan Maju untuk mengikuti
   per langkah. Untuk NFA, yang disorot adalah seluruh himpunan state aktif
   beserta panah δ dan ε-nya; tabel jejak memisahkan gabungan δ dan
   ε-closure, dan "Pohon komputasi" (bisa dibuka) menunjukkan setiap
   kemungkinan jalan untuk input pendek.
5. Jika diagram kurang rapi, ganti tata letak atau seret state ke tempat lain.
   Dengan keyboard: Tab ke state, lalu tombol panah (Shift + panah: geser halus).
6. "Konversi NFA → DFA" (untuk NFA) menampilkan langkah konstruksi subset dan
   tabel transisi DFA; "Konversi DFA → NFA" (untuk DFA, boleh dengan "buang
   dead state") menampilkan tabel pemetaan. "Buka hasil sebagai dokumen baru"
   membuka hasilnya di tab browser baru, jadi automata asal tetap ada.
7. "Minimalkan DFA" (hanya untuk DFA) menjalankan prosedur mark dan reduce
   dari Linz (2016) bagian 2.4: state tak terjangkau dibuang, pasangan state
   ditandai per putaran beserta alasan dan string pembedanya, partisi
   sesudah tiap putaran, lalu kelas ekuivalen dan tabel transisi DFA
   minimal. Hasilnya juga bisa dibuka di tab baru.
8. Simpan menyimpan definisi ke komputer sesuai format dokumen (`.fa` atau `.dfa`).

Halaman bisa dipakai di ponsel. Di layar sempit, diagram yang lebar bisa
digulung ke samping.

## Struktur folder

```
fas/
├── contoh/              file .dfa dan .fa contoh (yang diawali tidak-valid- sengaja salah)
├── src/
│   ├── parser.js        teks .dfa/.fa -> objek (Q, Σ, δ, q₀, F)
│   ├── validator.js     cek aturan V1-V6b (DFA) dan V1-V5 (NFA)
│   ├── simulator.js     jalankan string, hasilkan jejak (DFA dan NFA)
│   ├── converter.js     konversi NFA -> DFA (konstruksi subset) dan DFA -> NFA
│   ├── minimizer.js     minimalisasi DFA (prosedur mark dan reduce, Linz 2.4)
│   ├── fas.js           gabungan parse -> validasi -> simulasi (dipakai CLI dan web)
│   ├── cli.js           antarmuka baris perintah
│   └── web/server.js    tahap 5: server http bawaan Node + API JSON
├── public/              halaman web (HTML, CSS, JS polos)
│   ├── graf.js          model graf (node, sisi) dan tata letak; tanpa DOM
│   ├── gambar.js        penggambar diagram state (geometri + elemen SVG)
│   ├── animasi.js       animasi jejak di atas diagram (keadaan tiap langkah + sorotan)
│   ├── berkas.js        pembantu simpan/buka file .fa/.dfa
│   ├── minimalisasi.js  teks langkah dan alasan minimalisasi (dipakai juga oleh CLI)
│   └── app.js           penghubung halaman dengan API
└── test/                tes per modul
```

Alur data: `public/app.js` -> `POST /api/simulasi` -> `src/fas.js` ->
parser -> validator -> simulator. CLI memakai `src/fas.js` yang sama.

Diagram state: `POST /api/analisis` (saat mengetik) memberi `dfa` ->
`Graf.buatGraf` -> `Graf.hitungTataLetak` -> `Gambar.susunGambar` ->
`Gambar.buatSvg`. Semuanya berjalan di browser, kecuali parse di server.
Posisi hasil geser pengguna disisipkan lewat `Graf.terapkanGeser` sebelum
`Gambar.susunGambar`.

## Deploy ke hosting (mis. Hostinger Node.js)

Konfigurasi yang dipakai sekarang (sudah berjalan di Hostinger):

| Pengaturan | Isi |
|---|---|
| File masuk (entry file) | `server.js` (di akar proyek) |
| Skrip start di `package.json` | `node server.js` (`npm start`) |
| Build command dan output directory | dikosongkan (tidak ada dependensi dan tidak ada yang dikompilasi) |
| Environment variables | dikosongkan (`PORT` diberikan hosting) |
| Versi Node.js | 18 atau lebih baru |
| Port | dibaca dari variabel `PORT` yang diberikan hosting (bawaan 3000) |

`server.js` adalah file masuk yang **wajib** dipakai di Hostinger. Hostinger memuat file
masuk lewat `require()` dan tidak mendukung penjaga `if (require.main === module)` yang
dipakai `src/web/server.js` (server hanya menyala jika dijalankan langsung). Dengan file
masuk `src/web/server.js`, log Hostinger menulis "App did not call listen() within 3
seconds" dan halaman tidak terbuka (403). `server.js` memanggil `listen()` tanpa syarat,
jadi aman dimuat dengan cara apa pun. Jangan mengganti file masuk menjadi
`src/web/server.js`. Tesnya ada di `test/server-masuk.test.js`.

## API

| Method | Path                   | Keterangan                                   |
|--------|------------------------|----------------------------------------------|
| GET    | `/api/contoh`          | daftar file `.dfa` dan `.fa` di `contoh/`    |
| GET    | `/api/contoh/<nama>`   | isi satu file contoh (teks)                  |
| GET    | `/healthz`             | menjawab `ok` jika proses hidup (untuk diagnosis hosting) |
| POST   | `/api/simulasi`        | body `{ "teks": "...", "input": "0101", "format": "fa", "type": "NFA" }` |
| POST   | `/api/analisis`        | body `{ "teks": "...", "format": "fa", "type": "NFA" }`; periksa tanpa simulasi |
| POST   | `/api/konversi`        | body `{ "teks": "...", "arah": "ke-dfa", "format": "fa", "type": "NFA", "buangDeadState": false }` |

- `teks`: isi file, boleh teks `.dfa` maupun `.fa`. Nama lama `dfa` tetap
  diterima supaya klien lama tetap jalan (jika keduanya ada, `teks` dipakai).
- `format` (opsional): `"fa"` atau `"dfa"`, yaitu format file yang isinya
  dikirim. Menentukan cara membaca (spesifikasi bagian 8.1): `.fa` tanpa
  `type:` adalah NFA, `.dfa` selalu DFA. Bawaan `"dfa"`. Nilai lain dijawab `400`.
- `type` (opsional, hanya dengan `"format": "fa"`): `"DFA"` atau `"NFA"`, jenis
  yang dipilih di luar teks (pilihan jenis di halaman web). Teks lalu tidak
  boleh berisi baris `type:` yang sah. Nomor baris di pesan error tetap sesuai
  teks yang dikirim.

`/api/simulasi` menjawab `200` dengan
`{ type, errors, warnings, automaton, dfa, result, tree }`:

- `type`: `"DFA"` atau `"NFA"`.
- `errors`: pelanggaran aturan (DFA: V1-V6b, NFA: V1-V5); jika tidak kosong,
  `result` adalah `null`.
- `warnings`: peringatan yang tidak menghentikan simulasi (mis. state tak
  terjangkau, baris `type:` yang diabaikan di `.dfa`, tujuan ganda di NFA).
- `automaton`: hasil parse (`states`, `alphabet`, `start`, `accept`,
  `transitions`), selalu ada, bahan untuk menggambar graf. Pada NFA, `to` di
  setiap transisi berupa daftar state. `dfa` berisi hal yang sama (untuk
  klien lama).
- `result`: DFA `{ accepted, finalState, steps }` (spesifikasi bagian 7);
  NFA `{ accepted, start, steps, finalStates }` (spesifikasi bagian 8.6).
- `tree`: pohon komputasi NFA `{ root, jumlahSimpul, terlaluBesar, maksSimpul }`
  (spesifikasi bagian 8.6); `null` untuk DFA atau jika ada error.

Sintaks yang salah atau simbol input di luar Σ dijawab `400` dengan
`{ error: "..." }`. Untuk simbol di luar Σ ada field tambahan `position`
(posisi simbol itu, mulai dari 1).

`/api/analisis` dipakai halaman untuk pemeriksaan langsung saat mengetik. Ia
selalu menjawab `200` dengan `{ syntaxError, type, errors, warnings, automaton, dfa }`:
sintaks yang salah dilaporkan di `syntaxError` (teks pesan, memuat nomor baris)
dan `type`, `automaton`, `dfa` menjadi `null`. Body yang bukan JSON atau tanpa
field `teks`/`dfa` dijawab `400`.

`/api/konversi` mengonversi NFA -> DFA (`"arah": "ke-dfa"`, konstruksi subset)
atau DFA -> NFA (`"arah": "ke-nfa"`, boleh dengan `"buangDeadState": true`),
atau meminimalkan DFA (`"arah": "minimal"`).
Menjawab `200` dengan `{ type, errors, automaton, hasil }` (`automaton` adalah
automata asal); `hasil` adalah hasil
`nfaToDfa` atau `dfaToNfa` dari `src/converter.js`, atau `minimizeDfa` dari
`src/minimizer.js` (teks `.fa`, objek automata, dan tabel langkah/pemetaan),
atau `null` jika automata belum valid. Sintaks
salah, arah tidak dikenal, jenis yang tidak sesuai arah, atau konversi yang
gagal (mis. tabrakan nama) dijawab `400` dengan `{ error }`.

## Rencana tahap 5 (web)

| Sub tahap | Isi | Status |
|---|---|---|
| 5a | Tampilan hasil, jejak, peringatan, pemeriksaan langsung saat mengetik | selesai (dicoba di Chromium) |
| 5b | Model graf (node, sisi digabung) dan tata letak berlapis/melingkar, `public/graf.js` | selesai |
| 5c | Gambar graf SVG, menu pilihan tata letak, `public/gambar.js` | selesai (dicoba di Chromium) |
| 5d | Animasi jejak di atas graf (Awal/Mundur/Putar/Maju, pita input, sorot baris tabel), `public/animasi.js` | selesai (dicoba di Chromium) |
| 5e | Penyelesaian: layar kecil (tanpa gulung samping halaman, huruf isian 16px, tombol 44px, diagram minimal 75% lalu digulung), aksesibilitas (SVG `role="group"`, ikon tidak dibacakan, teks langkah tidak diumumkan selama diputar, kontras), README | selesai (dicoba di Chromium, lebar 320, 375, dan 1000 px) |
| 5f | Menggeser node dengan mouse/sentuh atau tombol panah, tombol "Kembalikan posisi"; posisi per tata letak, hanya selama halaman terbuka (`Graf.terapkanGeser`) | selesai (dicoba di Chromium) |
| 5g | Simpan dan Buka file `.dfa` di sisi browser (unduh / pemilih file / seret-lepas) | selesai (dicoba di Chromium) |
| nanti | Konfigurasi gambar graf di file terpisah (lihat spesifikasi bagian 11) | belum |
| nanti | Simpan per pengguna (akun) di server, selain simpan ke komputer sendiri di 5g. Butuh identitas pengguna, penyimpanan di server, dan perlindungan akses | belum |

## Rencana tahap 6 (NFA dan konversi)

Acuan: [`spesifikasi-fa.md`](spesifikasi-fa.md) bagian 8 sampai 10. Urutan
dikerjakan dari atas; setiap sub tahap disertai tes, termasuk kasus tepi.
Logika (6a sampai 6e) tetap tanpa library eksternal dan dipakai bersama oleh
CLI dan web.

| Sub tahap | Isi | Status |
|---|---|---|
| 6a | Parser `.fa`: baris `type:` (baris bermakna pertama, nilai DFA/NFA), string kosong `ε`/`eps`/`λ`/`lam`, notasi himpunan `{q0, q1}` dan `{}`, aturan nama state `.fa` (tanpa `{ }`, koma hanya di dalam kurung siku); `.dfa` tetap seperti sekarang, baris `type:` diabaikan (selain `type: DFA` diberi peringatan). Fungsi `parseFa(teks, format)` di `src/parser.js`; `parseDfa` tetap untuk `.dfa` | selesai (tes `test/parser-fa.test.js`) |
| 6b | Validator NFA: V1-V5 (V4 menerima tulisan string kosong), `type:` tak dikenal = error, tujuan ganda digabung + peringatan, W1 dengan ε-transisi; `.fa` ber-`type: DFA` memakai V1-V6b dan menolak `{...}` dan ε. Fungsi `validateNfa` dan `warnNfa` di `src/validator.js`; pesan V4 DFA memberi petunjuk "ε-transisi hanya untuk NFA" | selesai (tes `test/validator-nfa.test.js`) |
| 6c | Simulator NFA: ε-closure, himpunan state per langkah, jejak `{ accepted, start, steps: [{ from, symbol, moved, edges, to, epsilonEdges }], finalStates }`. Fungsi `simulateNfa`, `epsilonClosure`, `move` di `src/simulator.js` | selesai (tes `test/simulator-nfa.test.js`) |
| 6d | Konversi NFA -> DFA (konstruksi subset, hanya himpunan terjangkau): nama `[q0,q1]` dan `[]`, deteksi tabrakan nama, tabel langkah demi langkah dan tabel transisi subset. Fungsi `nfaToDfa` di `src/converter.js`, hasil berupa teks `.fa` (`type: DFA`), objek DFA, dan kedua tabel | selesai (tes `test/converter-nfa-dfa.test.js`) |
| 6e | Konversi DFA -> NFA: tujuan ditulis `{p}`, pilihan buang dead state (state awal tidak pernah dibuang), tabel pemetaan. Fungsi `dfaToNfa` dan `findDeadStates` di `src/converter.js`; nama/simbol `.dfa` yang tidak sah di `.fa` menghentikan konversi dengan pesan | selesai (tes `test/converter-dfa-nfa.test.js`) |
| 6f | CLI: membaca `.fa` dan `.dfa`, jejak NFA, perintah konversi kedua arah (mencetak tabel dan menulis file hasil `.fa`). Perintah `ke-dfa` dan `ke-nfa`; fungsi bersama `periksaFa`/`jalankanFa` di `src/fas.js` | selesai (tes `test/cli-fa.test.js`) |
| 6g | Contoh `.fa` (NFA, NFA dengan ε, DFA ber-`type: DFA`, contoh tidak valid) dan server/API untuk `.fa` (daftar contoh, analisis, simulasi). Field `format` di API; halaman web sementara hanya menampilkan contoh `.dfa` sampai 6h-6i | selesai (tes `test/server-fa.test.js`, `test/contoh-fa.test.js`; halaman lama dicoba di Chromium) |
| 6h | Web, dokumen: widget jenis automata (terkunci untuk `.dfa`), baris `type:` disembunyikan dari kotak definisi, menu "DFA baru"/"NFA baru", dokumen awal NFA satu state, Simpan sesuai format dokumen, menu "Jadikan .fa (type: DFA)"/"Jadikan .dfa". Field `type` di API; diagram dan tabel jejak dasar untuk NFA (tanpa animasi) | selesai (dicoba di Chromium, termasuk lebar 320 px) |
| 6i | Web, NFA: diagram dengan ε-transisi, tabel jejak NFA (kolom hasil δ dan ε-closure terpisah), animasi yang menyorot beberapa state dan panah sekaligus. Fungsi `keadaanJejakNfa` di `public/animasi.js`; `sorotDiagram` umum untuk DFA dan NFA | selesai (tes `test/animasi-nfa.test.js`; dicoba di Chromium) |
| 6j | Web, konversi: menu konversi kedua arah, tabel langkah/pemetaan; hasil dibuka sebagai dokumen baru di tab browser baru. API `/api/konversi`, fungsi `konversiFa` di `src/fas.js` | selesai (tes di `test/server-fa.test.js`; dicoba di Chromium, lebar 1000 dan 375 px) |
| 6k | Penyelesaian: konfirmasi sebelum mengganti dokumen yang berubah, lingkaran untuk nama state panjang (jarak antar state ikut diperbesar), ringkasan hasil untuk pembaca layar, README, contoh lama tetap jalan | selesai (tes `test/kompatibilitas.test.js` dan tambahan di `test/gambar.test.js`; dicoba di Chromium) |

## Rencana tahap 7 (minimalisasi DFA)

Acuan: [`spesifikasi-fa.md`](spesifikasi-fa.md) bagian 9.5, mengikuti
Linz (2016) bagian 2.4 (prosedur mark dan reduce). Urutan dikerjakan dari
atas; setiap sub tahap disertai tes, termasuk kasus tepi.

| Sub tahap | Isi | Status |
|---|---|---|
| 7a | Algoritma: buang state tak terjangkau, tandai pasangan ∈ F/∉ F (string pembeda λ), putaran penandaan (hanya memakai tanda putaran sebelumnya, dengan alasan dan string pembeda), partisi per putaran, kelas ekuivalen, DFA hasil (nama `[q1,q3]`, deteksi tabrakan nama), teks `.fa` hasil. Fungsi `minimizeDfa` di modul baru `src/minimizer.js` | selesai (tes `test/minimizer.test.js`, termasuk Contoh 2.14-2.16 dan Latihan 1 Linz) |
| 7b | CLI: perintah `minimal <file> [hasil.fa]` (hasil bawaan `<nama>-min.fa`, tidak menimpa file), mencetak daftar state dibuang, tabel pasangan, partisi, pemetaan, dan tabel transisi hasil; fungsi bersama di `src/fas.js` (`konversiFa` arah `minimal`) | selesai (tes `test/cli-minimal.test.js`) |
| 7c | API dan web: `/api/konversi` dengan `arah: "minimal"`, tombol "Minimalkan DFA" (hanya mode DFA), tabel di tab asal, hasil dibuka di tab baru. Teks langkah dan alasan di `public/minimalisasi.js`, dipakai bersama CLI | selesai (tes `test/server-minimal.test.js`; dicoba di Chromium, lebar 1000, 375, dan 320 px) |
| 7d | Penyelesaian: contoh `contoh/dfa-belum-minimal.fa`, README, spesifikasi, dicoba di Chromium (lebar 320, 375, 1000 px) | selesai (tes di `test/contoh-fa.test.js`; dicoba di Chromium) |

## Rencana tahap 8 (daftar string L, belum dikerjakan)

Acuan: [`spesifikasi-fa.md`](spesifikasi-fa.md) bagian 11 ("Peragaan
pembuatan DFA/NFA"). Menampilkan string yang diterima dan yang ditolak
automata sampai panjang n, di CLI dan web. Rincian (batas n, batas jumlah
string, tampilan) dibahas saat sub tahap disusun.

## Rencana tahap 9-13 (melengkapi DFA/NFA, editor grafis; belum dikerjakan)

Acuan: [`spesifikasi-fa.md`](spesifikasi-fa.md) bagian 11. Rincian dan sub
tahap disusun saat tahap itu dimulai.

| Tahap | Isi | Status |
|---|---|---|
| 9 | Melengkapi DFA (tambah dead state) dan membuang state tak terjangkau | belum |
| 10 | ε-NFA -> NFA tanpa ε (Hopcroft 2.5) | belum |
| 11 | Operasi bahasa: komplemen, gabungan/irisan/selisih (konstruksi hasil kali) | belum |
| 12 | Masalah keputusan: L kosong, L hingga, ekuivalensi dua automata (string tandingan) | belum |
| 13 | Editor diagram transisi grafis di web | belum |

## Rencana tahap 14 (regex dan konversi NFA <-> regex, belum dikerjakan)

Semula tahap 8, lalu 9; ditunda supaya fitur DFA/NFA dilengkapi lebih dulu.
Acuan: [`spesifikasi-fa.md`](spesifikasi-fa.md) bagian 11 (tahap 14) dan
pertanyaan terbuka di bagian 13; Linz (2016) bab 3 dan Hopcroft-Motwani-Ullman
bab 3. Sudah diputuskan: notasi regex (gabungan `+` atau `|`, konkatenasi
berdampingan atau `·`/`.`, `*`, string kosong `λ`/`ε`/`lam`/`eps`, himpunan
kosong `∅`/`{}`), pilihan gaya buku Linz/Hopcroft, konstruksi kedua arah, dan
aturan penyederhanaan, simbol satu karakter, dokumen `.re` (`alphabet:` boleh
kosong, `regex:`), peragaan regex (pohon, uraian L(r), daftar string, uji
string); rincian lain dibahas sebelum dikerjakan.

| Sub tahap | Isi | Status |
|---|---|---|
| 14a | Dokumen `.re` dan parser regex: notasi di atas, prioritas `*` > konkatenasi > gabungan, pesan error dengan posisi | belum |
| 14b | Peragaan regex: pohon pengelompokan, uraian L(r) (Definisi 3.2 Linz), daftar string L(r), uji string | belum |
| 14c | Regex -> NFA, gaya Linz (Teorema 3.1) dan gaya Hopcroft (Teorema 3.7), langkah per sub-ekspresi, hasil `.fa` `type: NFA` | belum |
| 14d | NFA -> regex dengan eliminasi state, gaya Linz (*nfa-to-rex*) dan gaya Hopcroft (per state akhir), urutan eliminasi bisa dipilih, penyederhanaan dengan kolom "langsung substitusi"/"disederhanakan" | belum |
| 14e | CLI | belum |
| 14f | API dan web (widget DFA / NFA / Regex) | belum |
| 14g | Penyelesaian: contoh, README, spesifikasi, dicoba di Chromium | belum |

## Status

- Tahap 1-5 (DFA, format `.dfa`, CLI, web) selesai.
- Tahap 6 (format `.fa`, NFA dengan ε, konversi NFA <-> DFA di CLI dan web)
  selesai. Format `.dfa` lama tetap didukung tanpa perubahan.
- Tahap 7 (minimalisasi DFA mengikuti Linz 2016 bagian 2.4, di CLI dan web)
  selesai.
- Direncanakan, belum dikerjakan: tahap 8 (daftar string L), tahap 9-12
  (melengkapi fitur DFA/NFA), tahap 13 (editor diagram grafis), tahap 14
  (regex dan konversi NFA <-> regex).
- Yang masih "nanti" ada di tabel tahap 5 (konfigurasi gambar graf di file
  terpisah, simpan per pengguna di server). Gagasan jangka panjang dicatat
  di spesifikasi bagian 11.
