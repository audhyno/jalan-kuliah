import { Compass } from 'lucide-react';
import { Button, EmptyState } from '../components/ui';
import { navigate } from '../lib/router';

export default function NotFound() {
  return (
    <div className="py-16">
      <EmptyState
        icon={<Compass size={28} />}
        title="Halaman tidak ditemukan"
        description="Mungkin alamatnya salah ketik. Yuk balik ke beranda."
        action={<Button onClick={() => navigate('beranda')}>Ke Beranda</Button>}
      />
    </div>
  );
}
