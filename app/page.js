'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { readLocalSession } from '@/lib/localAccount';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(readLocalSession() ? '/inicio' : '/login');
  }, [router]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--bg-color)' }}>
      <div className="fade-in" style={{ textAlign: 'center' }}>
        <h2 style={{ color: 'var(--text-muted)', fontWeight: '500' }}>Cargando Mind Path...</h2>
      </div>
    </div>
  );
}
