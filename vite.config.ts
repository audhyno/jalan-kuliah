import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Saat `npm run dev`, endpoint /api/sync ditiru di sini (disimpan di folder .dev-sync)
 * supaya fitur sinkronisasi bisa dites tanpa Vercel Blob. Di Vercel, file api/sync.ts yang dipakai.
 */
function devSyncApi(): Plugin {
  const dir = path.resolve('.dev-sync');
  const ID_RE = /^[a-f0-9]{64}$/;
  return {
    name: 'dev-sync-api',
    configureServer(server) {
      server.middlewares.use('/api/sync', (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader('content-type', 'application/json');
          res.end(typeof body === 'string' ? body : JSON.stringify(body));
        };
        fs.mkdirSync(dir, { recursive: true });
        if (req.method === 'GET' || req.method === 'DELETE') {
          const id = url.searchParams.get('id') ?? '';
          if (!ID_RE.test(id)) return send(400, { error: 'ID tidak valid' });
          const file = path.join(dir, `${id}.json`);
          if (!fs.existsSync(file)) return send(404, { error: 'Tidak ditemukan' });
          if (req.method === 'DELETE') {
            fs.rmSync(file);
            return send(200, { ok: true });
          }
          return send(200, fs.readFileSync(file, 'utf8'));
        }
        if (req.method === 'POST') {
          let raw = '';
          req.on('data', (c) => (raw += c));
          req.on('end', () => {
            try {
              const body = JSON.parse(raw);
              if (!ID_RE.test(body.id)) return send(400, { error: 'ID tidak valid' });
              const record = { v: 1, iv: body.iv, ct: body.ct, updatedAt: body.updatedAt, savedAt: Date.now() };
              fs.writeFileSync(path.join(dir, `${body.id}.json`), JSON.stringify(record));
              send(200, { ok: true, updatedAt: body.updatedAt });
            } catch {
              send(400, { error: 'Body tidak valid' });
            }
          });
          return;
        }
        send(405, { error: 'Method tidak didukung' });
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    devSyncApi(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Jalan Kuliah — Teman Belajar Menuju Kampus',
        short_name: 'Jalan Kuliah',
        description:
          'Satu aplikasi untuk pelajar SMA menuju kuliah: timer fokus, tugas, jadwal, flashcard, skor tryout UTBK, target kampus, rapor SNBP, agenda SNPMB, keuangan, dan lainnya.',
        lang: 'id',
        theme_color: '#4f46e5',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
        globIgnores: ['**/*cyrillic*', '**/*vietnamese*', '**/*greek*'],
      },
    }),
  ],
});
