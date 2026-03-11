'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Nav() {
  const path = usePathname();
  const links = [
    { href: '/', label: 'Home' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/customers', label: 'Customers' },
    { href: '/analytics', label: 'Analytics' },
  ];
  return (
    <nav style={{ borderBottom: '1px solid #0f2040', padding: '14px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,8,23,0.9)', fontFamily: "'Inter',sans-serif" }}>
      <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#e2e8f0' }}>
        <div style={{ width: 30, height: 30, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>⚡</div>
        <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 16 }}>OTT ChurnGuard</span>
      </Link>
      <div style={{ display: 'flex', gap: 4 }}>
        {links.map(l => (
          <Link key={l.href} href={l.href} style={{
            padding: '7px 16px', borderRadius: 7, fontSize: 13, fontWeight: 500, textDecoration: 'none',
            background: path === l.href ? 'rgba(59,130,246,0.12)' : 'transparent',
            color: path === l.href ? '#93c5fd' : '#475569',
            border: path === l.href ? '1px solid rgba(59,130,246,0.2)' : '1px solid transparent',
          }}>{l.label}</Link>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#10b981' }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse-dot 2s infinite' }} />
        LIVE MODEL ACTIVE
      </div>
    </nav>
  );
}
