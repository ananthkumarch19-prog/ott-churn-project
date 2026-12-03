'use client';
import Link from 'next/link';
import { FEATURE_KEYS, generateDataset } from '@/lib/dataset';
import { useEffect, useState } from 'react';

const PLATFORMS = [
  { name: 'Netflix', color: '#E50914', icon: '🎬' },
  { name: 'Spotify', color: '#1DB954', icon: '🎵' },
  { name: 'Prime Video', color: '#00A8E1', icon: '📦' },
  { name: 'Disney+', color: '#113CCF', icon: '✨' },
  { name: 'Apple TV+', color: '#aaaaaa', icon: '🍎' },
  { name: 'Hulu', color: '#1CE783', icon: '📺' },
  { name: 'HBO Max', color: '#5822B4', icon: '🏆' },
  { name: 'Peacock', color: '#0074E4', icon: '🦚' },
];

const STATS = [
  { value: String(generateDataset().length), label: 'Synthetic Subscribers', suffix: '' },
  { value: String(FEATURE_KEYS.length), label: 'Model Features', suffix: '' },
  { value: '8', label: 'OTT Platforms', suffix: '' },
  { value: '1.8', label: 'Second Updates', suffix: 's' },
];

function AnimatedNumber({ target }: { target: string }) {
  const [val, setVal] = useState(0);
  const num = parseFloat(target);
  useEffect(() => {
    let start = 0;
    const step = num / 40;
    const t = setInterval(() => {
      start += step;
      if (start >= num) { setVal(num); clearInterval(t); } else setVal(+start.toFixed(1));
    }, 35);
    return () => clearInterval(t);
  }, [num]);
  return <>{val}</>;
}

export default function Home() {
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 2000); return () => clearInterval(t); }, []);

  const liveChurn = [82, 67, 91, 45, 78, 33, 88, 56][tick % 8];
  const liveName = ['Aria Thompson','Rahul Mehta','Sophie Laurent','James Okafor','Mei Lin Zhang','Carlos Rivera','Fatima Al-Hassan','David Kowalski'][tick % 8];
  const liveColor = liveChurn >= 80 ? '#ff3b5c' : liveChurn >= 40 ? '#f59e0b' : '#10b981';

  return (
    <div style={{ background: 'linear-gradient(135deg, #020817 0%, #050f24 50%, #020817 100%)', minHeight: '100vh', fontFamily: "'Inter', sans-serif", color: '#e2e8f0' }}>

      {/* Animated background grid */}
      <div style={{ position: 'fixed', inset: 0, backgroundImage: 'linear-gradient(rgba(59,130,246,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.03) 1px, transparent 1px)', backgroundSize: '60px 60px', pointerEvents: 'none' }} />

      {/* Nav */}
      <nav style={{ borderBottom: '1px solid #0f2040', padding: '16px 48px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backdropFilter: 'blur(10px)', position: 'sticky', top: 0, zIndex: 50, background: 'rgba(2,8,23,0.8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>⚡</div>
          <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 18 }}>OTT ChurnGuard</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href="/dashboard" style={{ padding: '8px 20px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 8, color: '#93c5fd', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>Dashboard</Link>
          <Link href="/customers" style={{ padding: '8px 20px', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', borderRadius: 8, color: '#fff', textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>View Predictions →</Link>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ padding: '80px 48px 60px', maxWidth: 1200, margin: '0 auto', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 100, fontSize: 12, color: '#93c5fd', marginBottom: 28 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3b82f6', display: 'inline-block', animation: 'pulse-dot 2s ease-in-out infinite' }} />
          Live ML Predictions · {PLATFORMS.length} OTT Platforms
        </div>

        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 'clamp(36px,6vw,72px)', fontWeight: 700, lineHeight: 1.1, marginBottom: 24, letterSpacing: '-2px' }}>
          Predict Subscriber Churn<br />
          <span style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6,#ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Before It Happens</span>
        </h1>

        <p style={{ fontSize: 18, color: '#64748b', maxWidth: 560, margin: '0 auto 40px', lineHeight: 1.7 }}>
          Explore churn scores for synthetic subscribers across eight streaming platforms. See which signals contribute to risk and compare retention suggestions.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 64 }}>
          <Link href="/dashboard" style={{ padding: '14px 32px', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', borderRadius: 10, color: '#fff', textDecoration: 'none', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            🚀 Launch Dashboard
          </Link>
          <Link href="/customers" style={{ padding: '14px 32px', background: 'rgba(255,255,255,0.04)', border: '1px solid #0f2040', borderRadius: 10, color: '#94a3b8', textDecoration: 'none', fontSize: 15 }}>
            View All Customers
          </Link>
        </div>

        {/* Live ticker */}
        <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '14px 24px', display: 'inline-flex', alignItems: 'center', gap: 16, fontSize: 13, marginBottom: 64 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse-dot 2s ease-in-out infinite' }} />
          <span style={{ color: '#475569' }}>Live update:</span>
          <span style={{ fontWeight: 600 }}>{liveName}</span>
          <span style={{ color: '#475569' }}>→</span>
          <span style={{ color: liveColor, fontWeight: 700, fontSize: 16 }}>{liveChurn}%</span>
          <span style={{ fontSize: 10, padding: '2px 8px', background: liveChurn >= 80 ? 'rgba(255,59,92,0.1)' : liveChurn >= 40 ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)', color: liveColor, borderRadius: 100, fontWeight: 700 }}>
            {liveChurn >= 80 ? 'CRITICAL' : liveChurn >= 40 ? 'REVIEW' : 'SAFE'}
          </span>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 80 }}>
          {STATS.map(s => (
            <div key={s.label} style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px 20px' }}>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 36, fontWeight: 700, color: '#3b82f6', letterSpacing: '-1px' }}>
                <AnimatedNumber target={s.value} />{s.suffix}
              </div>
              <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Platform grid */}
        <div style={{ marginBottom: 80 }}>
          <div style={{ fontSize: 12, color: '#475569', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 24 }}>Platforms Monitored</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
            {PLATFORMS.map(p => (
              <div key={p.name} style={{ background: '#0a1628', border: `1px solid ${p.color}20`, borderRadius: 10, padding: '20px 16px', display: 'flex', alignItems: 'center', gap: 12, transition: 'transform 0.15s', cursor: 'default' }}>
                <span style={{ fontSize: 24 }}>{p.icon}</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                  <div style={{ width: 32, height: 2, background: p.color, borderRadius: 1, marginTop: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 80 }}>
          {[
            { icon: '🧠', title: 'Logistic Regression ML', desc: '11 behavioural features · 800 training epochs · Real-time inference in <10ms' },
            { icon: '⚡', title: 'Live Streaming Data', desc: 'Customer profiles update every 1.8s · Trend sparklines · Historical tracking' },
            { icon: '✦', title: 'Retention Suggestions', desc: 'Rule-based suggestions with optional Claude recommendations' },
          ].map(f => (
            <div key={f.title} style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '28px 24px', textAlign: 'left' }}>
              <div style={{ fontSize: 28, marginBottom: 12 }}>{f.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{f.title}</div>
              <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.6 }}>{f.desc}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 16, padding: '48px', textAlign: 'center' }}>
          <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 32, fontWeight: 700, marginBottom: 12 }}>Ready to reduce churn?</h2>
          <p style={{ color: '#475569', marginBottom: 28 }}>Explore simulated activity and retention suggestions.</p>
          <Link href="/dashboard" style={{ padding: '14px 40px', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', borderRadius: 10, color: '#fff', textDecoration: 'none', fontSize: 16, fontWeight: 700 }}>
            Open Dashboard →
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #0f2040', padding: '24px 48px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#1e3a5f' }}>
        <span>OTT ChurnGuard · ML-Powered Subscription Intelligence</span>
        <span>Model: Logistic Regression · 11 features · Thresholds: CRITICAL ≥80% · REVIEW 40-79% · SAFE &lt;40%</span>
      </footer>
    </div>
  );
}
