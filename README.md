# Jalan Kuliah 🎓

Teman belajar all-in-one buat anak SMA yang lagi siap-siap masuk kuliah. Bisa dipakai di HP maupun laptop, bisa di-install sebagai aplikasi (PWA), jalan offline, dan datanya bisa disinkron antar perangkat lewat Vercel Blob dengan enkripsi end-to-end.

## Fitur

| Kelompok | Halaman | Isi |
|---|---|---|
| Utama | **Beranda** | Sapaan, hitung mundur UTBK, statistik hari ini, tugas terdekat, grafik fokus 7 hari, skor tryout terakhir, jadwal & agenda, check-in kebiasaan |
| Belajar | **Timer Fokus** | Pomodoro (fokus / istirahat pendek / panjang), pilih mapel, suara latar (white/pink/brown noise, hujan), notifikasi, statistik 7/30/90 hari, riwayat & catat manual |
| | **Tugas** | Prioritas, deadline, subtugas, filter & cari, tambah cepat |
| | **Jadwal Pelajaran** | Jadwal mingguan (bisa banyak hari sekaligus), sorotan "Sekarang" |
| | **Flashcard** | Dek, impor massal, belajar dengan *spaced repetition* (SM-2), mode cram |
| | **Catatan** | Catatan markdown sederhana, pin, simpan otomatis |
| Menuju kampus | **Skor Tryout** | Catat 7 subtes UTBK (PU, PPU, PBM, PK, LBI, LBE, PM), grafik perkembangan, subtes terlemah + saran belajar |
| | **Target Kampus** | Daftar PTN/prodi incaran, keketatan, selisih dengan skor tryout |
| | **Rapor SNBP** | Nilai semester 1–5, rata-rata, tren, mapel pendukung |
| | **Agenda & SNPMB** | Jadwal resmi SNPMB 2027 (sumber: snpmb.id), agenda sendiri, tampilan daftar & kalender |
| | **Checklist Kuliah** | Persiapan dokumen, pendaftaran, sampai daftar ulang |
| | **Panduan** | Jalur masuk, subtes UTBK, memilih jurusan, teknik belajar, biaya & KIP-K, tips hari H |
| Kehidupan | **Kebiasaan** | Habit tracker mingguan, streak, peta 13 minggu |
| | **Keuangan** | Uang saku, pengeluaran per kategori, anggaran bulanan, target tabungan |
| | **Kalkulator IPK** | IPS/IPK per semester, skala A/B/C atau +/−, simulasi target |
| Lainnya | **Pengaturan** | Profil, tema terang/gelap, mapel, sinkronisasi cloud, backup/restore JSON |

Pintasan: `Ctrl/Cmd + K` atau `/` buat cari & pindah halaman, `Spasi` buat mulai/jeda timer, `1–4` buat menilai kartu.

## Penyimpanan data

- **Default:** semua data tersimpan di perangkat (localStorage), jadi langsung bisa dipakai tanpa akun.
- **Sinkronisasi cloud (opsional):** di *Pengaturan → Sinkronisasi*, aplikasi membuat **kode sinkron** 16 karakter.
  - Data dienkripsi di browser (AES-GCM 256, kunci dari PBKDF2 kode sinkron) sebelum dikirim ke `/api/sync`.
  - Server cuma menyimpan data terenkripsi di **Vercel Blob** (private). Tanpa kode, isinya nggak bisa dibaca, termasuk oleh server.
  - Masukkan kode yang sama di HP/laptop lain buat menyambungkan. Sinkron berjalan otomatis.
  - Simpan kodenya baik-baik. Kalau hilang, data di cloud nggak bisa dibuka lagi.

## Teknologi

React 19, Vite, TypeScript, Tailwind CSS 4, Zustand, lucide-react, vite-plugin-pwa, Vercel Functions + `@vercel/blob`.

## Jalankan lokal

```bash
npm install
npm run dev      # http://localhost:5173 (API sinkron diemulasikan di folder .dev-sync/)
npm run build    # typecheck + build produksi ke dist/
```

## Deploy ke Vercel

1. Import repo ini ke Vercel (framework: Vite).
2. Buat **Blob store** (akses *private*) dan hubungkan ke project. Ini otomatis mengisi `BLOB_READ_WRITE_TOKEN`.
3. Redeploy. Selesai.
