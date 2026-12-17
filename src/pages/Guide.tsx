import type { ReactNode } from 'react';
import { BookOpen, Brain, ChevronDown, Compass, ExternalLink, GraduationCap, HandCoins, Route, School, Sparkles } from 'lucide-react';
import { SUBTESTS } from '../lib/defaults';
import { Card, PageHeader } from '../components/ui';

function Section({ icon, title, children, open }: { icon: ReactNode; title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <span className="rounded-xl bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">{icon}</span>
        <span className="flex-1 font-bold">{title}</span>
        <ChevronDown size={18} className="text-slate-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 px-4 pb-5 text-sm leading-relaxed text-slate-700 sm:px-5 dark:text-slate-300">{children}</div>
    </details>
  );
}

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400">
    {children} <ExternalLink size={12} />
  </a>
);

const SUBTEST_DESC: Record<string, string> = {
  pu: 'Logika & penalaran: induktif, deduktif, dan kuantitatif sederhana.',
  ppu: 'Pemahaman bacaan dan pengetahuan umum kebahasaan (makna kata, hubungan antarkalimat).',
  pbm: 'Kemampuan memahami bacaan & menulis: ejaan, kalimat efektif, struktur paragraf.',
  pk: 'Konsep dasar matematika: bilangan, aljabar, geometri, statistika & peluang.',
  lbi: 'Memahami, menganalisis, dan mengevaluasi teks berbahasa Indonesia.',
  lbe: 'Memahami dan menganalisis teks berbahasa Inggris (reading comprehension).',
  pm: 'Menerapkan matematika untuk memecahkan masalah kontekstual sehari-hari.',
};

export default function Guide() {
  return (
    <>
      <PageHeader title="Panduan" icon={<BookOpen size={22} />} description="Ringkasan jalur masuk PTN, materi UTBK, dan tips belajar. Untuk aturan resmi terbaru, selalu cek snpmb.id." />

      <div className="space-y-3">
        <Section icon={<Route size={20} />} title="3 jalur masuk Perguruan Tinggi Negeri" open>
          <div className="grid gap-3 md:grid-cols-3">
            <Card className="!p-4">
              <div className="font-bold text-emerald-600 dark:text-emerald-400">SNBP</div>
              <p className="mt-1 text-xs">Seleksi Nasional Berdasarkan Prestasi. Tanpa tes: dinilai dari rapor semester 1–5 dan prestasi/portofolio. Hanya untuk siswa kelas 12 yang masuk kuota <i>eligible</i> sekolah.</p>
            </Card>
            <Card className="!p-4">
              <div className="font-bold text-indigo-600 dark:text-indigo-400">SNBT</div>
              <p className="mt-1 text-xs">Seleksi Nasional Berdasarkan Tes. Pakai skor UTBK (Ujian Tulis Berbasis Komputer). Terbuka untuk siswa kelas 12 dan lulusan beberapa tahun terakhir sesuai ketentuan.</p>
            </Card>
            <Card className="!p-4">
              <div className="font-bold text-amber-600 dark:text-amber-400">Seleksi Mandiri</div>
              <p className="mt-1 text-xs">Diadakan oleh masing-masing PTN. Bisa memakai skor UTBK, tes sendiri, atau prestasi. Jadwal & biaya berbeda tiap kampus.</p>
            </Card>
          </div>
          <p>
            Umumnya, peserta yang <b>lulus SNBP tidak bisa ikut SNBT</b> di tahun yang sama, jadi pilih prodi SNBP dengan serius. Aturan detail selalu cek{' '}
            <Ext href="https://snpmb.id">snpmb.id</Ext>.
          </p>
          <p>
            Jadwal lengkap SNPMB 2027 ada di menu <a href="#/agenda" className="font-semibold text-indigo-600 dark:text-indigo-400">Agenda</a>: pendaftaran SNBP 2–16 Feb 2027, pengumuman SNBP 30 Mar 2027, pendaftaran UTBK-SNBT 29 Mar – 5 Apr 2027,
            pelaksanaan UTBK 20–29 Apr 2027, pengumuman SNBT 1 Jun 2027.
          </p>
        </Section>

        <Section icon={<Brain size={20} />} title="Materi UTBK-SNBT (7 subtes)">
          <p>UTBK terdiri dari Tes Potensi Skolastik (TPS) dan Tes Literasi. Skor tiap subtes berskala ratusan, lalu dirata-rata.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SUBTESTS.map((s) => (
              <div key={s.key} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <div className="text-xs font-bold text-slate-500">
                  {s.group} · {s.short}
                </div>
                <div className="font-semibold">{s.name}</div>
                <div className="text-xs text-slate-500">{SUBTEST_DESC[s.key]}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">Komposisi & jumlah soal bisa berubah tiap tahun. Cek pengumuman resmi SNPMB.</p>
        </Section>

        <Section icon={<Compass size={20} />} title="Cara memilih prodi & kampus">
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              <b>Kenali minat & kekuatanmu.</b> Mapel apa yang paling kamu nikmati? Lihat juga nilai rapor & skor tryout per subtes.
            </li>
            <li>
              <b>Riset isi kuliahnya</b>, bukan cuma namanya. Cek kurikulum/mata kuliah di situs prodi.
            </li>
            <li>
              <b>Lihat keketatan</b>: daya tampung dibanding peminat tahun lalu. Catat di menu <a href="#/target" className="font-semibold text-indigo-600 dark:text-indigo-400">Target Kampus</a>.
            </li>
            <li>
              <b>Pertimbangkan biaya & lokasi</b>: UKT, biaya hidup, jarak dari rumah.
            </li>
            <li>
              <b>Buat strategi pilihan</b>: kombinasikan pilihan ambisius dan pilihan yang lebih realistis sesuai skormu.
            </li>
            <li>
              <b>Cek akreditasi</b> prodi/kampus, termasuk kampus swasta sebagai rencana cadangan.
            </li>
          </ol>
        </Section>

        <Section icon={<Sparkles size={20} />} title="Teknik belajar yang terbukti efektif">
          <ul className="space-y-2">
            <li>
              <b>Active recall</b> — tutup buku lalu coba ingat/jelaskan ulang. Jauh lebih efektif daripada membaca ulang. Pakai{' '}
              <a href="#/flashcard" className="font-semibold text-indigo-600 dark:text-indigo-400">Flashcard</a>.
            </li>
            <li>
              <b>Spaced repetition</b> — ulangi materi dengan jeda yang makin panjang (1 hari, 3 hari, seminggu…). Flashcard di sini menjadwalkannya otomatis.
            </li>
            <li>
              <b>Pomodoro</b> — 25 menit fokus tanpa HP, 5 menit istirahat. Pakai <a href="#/fokus" className="font-semibold text-indigo-600 dark:text-indigo-400">Timer Fokus</a>.
            </li>
            <li>
              <b>Latihan soal + analisis kesalahan</b> — setiap salah, catat kenapa salah (konsep, hitungan, atau kurang teliti).
            </li>
            <li>
              <b>Interleaving</b> — selang-seling jenis soal (misal PK lalu PU lalu PM) agar otak terbiasa memilih strategi.
            </li>
            <li>
              <b>Tidur cukup (7–9 jam)</b> — memori dikonsolidasi saat tidur. Begadang menjelang ujian justru menurunkan performa.
            </li>
          </ul>
        </Section>

        <Section icon={<HandCoins size={20} />} title="Biaya kuliah & bantuan">
          <ul className="space-y-2">
            <li>
              <b>UKT (Uang Kuliah Tunggal)</b> di PTN dibagi beberapa golongan sesuai kemampuan ekonomi keluarga. Cek tabel UKT di situs kampus incaran.
            </li>
            <li>
              <b>KIP Kuliah</b> — bantuan pemerintah untuk biaya kuliah & biaya hidup bagi mahasiswa dari keluarga kurang mampu. Info & pendaftaran:{' '}
              <Ext href="https://kip-kuliah.kemdikbud.go.id">kip-kuliah.kemdikbud.go.id</Ext>
            </li>
            <li>
              <b>Beasiswa lain</b> — dari pemerintah daerah, BUMN, perusahaan swasta, dan yayasan. Catat deadline-nya di <a href="#/agenda" className="font-semibold text-indigo-600 dark:text-indigo-400">Agenda</a> (kategori Beasiswa).
            </li>
            <li>
              Mulai latihan mengatur uang sekarang di menu <a href="#/keuangan" className="font-semibold text-indigo-600 dark:text-indigo-400">Keuangan</a>.
            </li>
          </ul>
        </Section>

        <Section icon={<School size={20} />} title="Persiapan hari H UTBK">
          <ul className="list-disc space-y-1 pl-5">
            <li>Unduh & cetak kartu peserta, bawa juga identitas asli (KTP/Kartu Pelajar) sesuai ketentuan.</li>
            <li>Survei lokasi tes sehari sebelumnya; hitung waktu perjalanan.</li>
            <li>Datang lebih awal dari jadwal yang ditentukan.</li>
            <li>Tidur cukup, sarapan, dan bawa air minum.</li>
            <li>Ikuti aturan berpakaian & barang yang boleh dibawa dari panitia.</li>
          </ul>
        </Section>

        <Section icon={<GraduationCap size={20} />} title="Tautan resmi">
          <ul className="space-y-1.5">
            <li>
              <Ext href="https://snpmb.id">snpmb.id</Ext> — informasi resmi SNBP & SNBT
            </li>
            <li>
              <Ext href="https://snpmb.id/jadwal-penting">snpmb.id/jadwal-penting</Ext> — jadwal resmi seleksi
            </li>
            <li>
              <Ext href="https://kip-kuliah.kemdikbud.go.id">kip-kuliah.kemdikbud.go.id</Ext> — KIP Kuliah
            </li>
            <li>
              <Ext href="https://pddikti.kemdiktisaintek.go.id">pddikti.kemdiktisaintek.go.id</Ext> — cek data kampus & prodi (PDDikti)
            </li>
          </ul>
        </Section>
      </div>
    </>
  );
}
