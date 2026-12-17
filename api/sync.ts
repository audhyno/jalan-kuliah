import { del, get, put } from '@vercel/blob';

/**
 * Endpoint sinkronisasi data Jalan Kuliah.
 *
 * Data dienkripsi di browser (AES-GCM, kunci diturunkan dari kode sinkronisasi),
 * jadi server hanya menyimpan teks acak. `id` adalah hash SHA-256 dari kode,
 * bukan kodenya sendiri. Semua file disimpan di Vercel Blob dengan akses privat.
 */

const ID_RE = /^[a-f0-9]{64}$/;
const MAX_BYTES = 3_500_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const pathFor = (id: string) => `sync/${id}.json`;

function isNotFound(err: unknown) {
  return err instanceof Error && /not.?found/i.test(`${err.name} ${err.message}`);
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!ID_RE.test(id)) return json({ error: 'ID tidak valid' }, 400);
  try {
    const result = await get(pathFor(id), { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return json({ error: 'Tidak ditemukan' }, 404);
    }
    const text = await new Response(result.stream).text();
    return new Response(text, {
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  } catch (err) {
    if (isNotFound(err)) return json({ error: 'Tidak ditemukan' }, 404);
    console.error('sync GET gagal', err);
    return json({ error: 'Server sedang bermasalah' }, 500);
  }
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json({ error: 'Data terlalu besar' }, 413);

  let body: { id?: unknown; iv?: unknown; ct?: unknown; updatedAt?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Body tidak valid' }, 400);
  }
  const { id, iv, ct, updatedAt } = body;
  if (typeof id !== 'string' || !ID_RE.test(id)) return json({ error: 'ID tidak valid' }, 400);
  if (typeof iv !== 'string' || iv.length > 64 || typeof ct !== 'string' || ct.length === 0) {
    return json({ error: 'Data terenkripsi tidak valid' }, 400);
  }
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) {
    return json({ error: 'updatedAt tidak valid' }, 400);
  }

  try {
    await put(pathFor(id), JSON.stringify({ v: 1, iv, ct, updatedAt, savedAt: Date.now() }), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
    });
    return json({ ok: true, updatedAt });
  } catch (err) {
    console.error('sync POST gagal', err);
    return json({ error: 'Gagal menyimpan ke cloud' }, 500);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!ID_RE.test(id)) return json({ error: 'ID tidak valid' }, 400);
  try {
    await del(pathFor(id));
    return json({ ok: true });
  } catch (err) {
    if (isNotFound(err)) return json({ ok: true });
    console.error('sync DELETE gagal', err);
    return json({ error: 'Gagal menghapus data cloud' }, 500);
  }
}
