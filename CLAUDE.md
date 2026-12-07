# Instruksi Project: Finite Automata Simulator (FAS)

## Tujuan
Membangun Finite Automata Simulator (FAS) berbasis Node.js untuk pembelajaran mahasiswa S1 pada mata kuliah teori bahasa dan automata.

Tahap pengembangan (dikerjakan berurutan):
1. Format file definisi DFA (`.dfa`) (selesai)
2. Parser dan validator (selesai)
3. Simulator (menjalankan string, menampilkan jejak langkah demi langkah) (selesai)
4. Antarmuka CLI (selesai)
5. Antarmuka web (visualisasi diagram state) (selesai)
6. Format `.fa`, NFA (dengan ε), dan konversi NFA <-> DFA di CLI dan web (selesai; rincian sub tahap di `README.md`)
7. Minimalisasi DFA mengikuti Linz (2016) bagian 2.4 di CLI dan web (selesai; acuan `spesifikasi-fa.md` bagian 9.5, sub tahap di `README.md`)
8. Daftar string L: string yang diterima/ditolak sampai panjang n (direncanakan; `spesifikasi-fa.md` bagian 11)
9. Melengkapi DFA (tambah dead state) dan membuang state tak terjangkau (direncanakan)
10. ε-NFA -> NFA tanpa ε (direncanakan)
11. Operasi bahasa: komplemen, gabungan/irisan/selisih dengan konstruksi hasil kali (direncanakan)
12. Masalah keputusan: L kosong, L hingga, ekuivalensi dua automata (direncanakan)
13. Editor diagram transisi grafis di web (direncanakan)
14. Regex (dokumen `.re`, peragaan regex) dan konversi NFA <-> regex, acuan Linz bab 3 dan Hopcroft-Motwani-Ullman bab 3 (direncanakan, ditunda)

Rencana tahap 8-14, urutannya, dan pertanyaan terbuka ada di `spesifikasi-fa.md` bagian 11 dan 13; rincian setiap tahap dibahas sebelum dikerjakan.

## Lokasi kode
Seluruh kode project ada di folder ini (folder yang berisi `CLAUDE.md` ini):
- `src/` modul `parser`, `validator`, `simulator`, `converter` (konversi NFA <-> DFA), `minimizer` (minimalisasi DFA, tahap 7), `cli`, dan `web/server.js`
- `public/` file antarmuka web
- `test/` tes (`node --test`)
- `contoh/` contoh file `.dfa` dan `.fa`
- `spesifikasi-fa.md` acuan utama format `.dfa` dan `.fa`

Gagasan jangka panjang yang belum diputuskan (Tutor AI untuk DFA/NFA/regex,
latihan dengan pemeriksaan hasil mahasiswa) dicatat di `spesifikasi-fa.md`
bagian 11. Jangan dikerjakan sebelum diputuskan. Editor diagram grafis dan
daftar string L sudah diputuskan untuk dikerjakan (bagian 11, "Peragaan
pembuatan DFA/NFA"), rinciannya belum dibahas.

## Pengguna sasaran
Mahasiswa S1 yang baru belajar DFA. Mereka harus bisa membaca file `.dfa` dan langsung mencocokkannya dengan definisi 5-tuple (Q, Σ, δ, q₀, F) di buku teks.

## Keputusan yang sudah diambil
- Format file: teks biasa, satu baris satu informasi (bukan JSON). Rincian lengkap ada di [`spesifikasi-fa.md`](spesifikasi-fa.md). File itu adalah acuan utama.
- Ekstensi file: `.fa` untuk NFA maupun DFA (sejak tahap 6); jenisnya ditentukan baris `type:` (tanpa `type:` = NFA, `type: DFA` = DFA). `.dfa` hanya untuk kompatibilitas file lama, tidak memerlukan baris `type:`, dan selalu dibaca sebagai DFA (baris `type:` di `.dfa` diabaikan; selain `type: DFA` diberi peringatan). Rincian di `spesifikasi-fa.md` bagian 8-10.
- Pesan error memakai notasi buku teks, misalnya `δ(q1, 1) belum didefinisikan`.
- Teknologi: Node.js, tanpa library eksternal untuk parser, validator, dan simulator. Tes memakai test runner bawaan Node (`node --test`).
- Kode dipisah per modul (`parser`, `validator`, `simulator`, `cli`) agar bisa dipakai ulang oleh antarmuka web nanti.
- DFA dan NFA (dengan ε-transisi) didukung sejak tahap 6, bersama konversi NFA -> DFA dan DFA -> NFA. Format `.dfa` lama tetap berlaku tanpa perubahan.

## Cara Claude bekerja di project ini
- Gunakan Bahasa Indonesia. Istilah teknis boleh dalam bahasa Inggris jika memang itu istilah bakunya (misalnya parser, trace).
- Selalu rujuk `spesifikasi-fa.md` di folder ini. Jika permintaan bertentangan dengan spesifikasi, tunjukkan pertentangannya dan tanyakan dulu, jangan diam-diam menyimpang.
- Jika sebuah keputusan baru diambil, sarankan agar dicatat ke `spesifikasi-fa.md` (bagian "Riwayat keputusan") supaya percakapan berikutnya konsisten.
- Jaga kode dan penjelasan tetap sederhana. Mahasiswa S1 harus bisa membacanya. Pilih kode yang jelas daripada yang ringkas dan rumit.
- Beri komentar di kode dalam Bahasa Indonesia pada bagian yang berkaitan dengan teori (misalnya fungsi transisi δ).
- Setiap modul baru disertai tes, termasuk kasus tepi (alfabet kosong, state akhir kosong, string input kosong).

## Hal yang sudah diputuskan (dulu terbuka)
Rinciannya di `spesifikasi-fa.md` bagian 12 (Riwayat keputusan):
- Dead state implisit: tidak ada. Dead state harus ditulis eksplisit.
- Komentar di akhir baris: didukung. `#` memulai komentar sampai akhir baris.
- Format jejak simulasi: `{ accepted, finalState, steps: [{ from, symbol, to }] }`.
