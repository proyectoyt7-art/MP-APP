"use client"
import { useEffect, useState } from 'react';
import BottomNavigation from '@/components/layout/BottomNavigation';
import { usePathname, useRouter } from 'next/navigation';
import { readLocalSession } from '@/lib/localAccount';

export default function MainLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const isAgentIA = pathname === '/agente-ia';

  useEffect(() => {
    if (readLocalSession()) setReady(true);
    else router.replace('/login');
  }, [router]);

  if (!ready) return null;

  return (
    <div style={{ paddingBottom: isAgentIA ? '0px' : '70px', minHeight: '100vh', position: 'relative' }}>
      <main>
        {children}
      </main>
      {!isAgentIA && <BottomNavigation />}
    </div>
  );
}
