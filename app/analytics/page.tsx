'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import { generateDataset, PLATFORM_COLORS, Platform } from '@/lib/dataset';
import { trainModel, predictChurn } from '@/lib/model';

type PC = ReturnType<typeof generateDataset>[0] & { churnPct: number };
const cc = (p: number) => p >= 80 ? '#ff3b5c' : p >= 40 ? '#f59e0b' : '#10b981';

function Bar({ val, max, color, label, sub }: { val: number; max: number; color: string; label: string; sub?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
      <div style={{ width: 90, fontSize: 11, color: '#94a3b8', textAlign: 'right', flexShrink: 0 }}>{label}</div>
      <div style={{ flex: 1, height: 20, background: '#0f2040', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', background: color, width: `${(val / max) * 100}%`, borderRadius: 4, transition: 'width 0.6s ease', display: 'flex', alignItems: 'center', paddingLeft: 8 }}>
          <span style={{ fontSize: 9, color: '#fff', fontWeight: 600 }}>{val.toFixed(1)}%</span>
        </div>
      </div>
      {sub && <div style={{ fontSize: 10, color: '#334155', width: 50 }}>{sub}</div>}
    </div>
  );
}

function DonutSlice({ pct, color, offset }: { pct: number; color: string; offset: number }) {
  const r = 38, circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const gap = circ - dash;
  return <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="14" strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-offset * circ / 100} transform="rotate(-90 50 50)" />;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<PC[]>([]);

  useEffect(() => {
    const raw = generateDataset();
    const model = trainModel(raw);
    setData(raw.map(c => ({ ...c, churnPct: predictChurn(c, model) })));
  }, []);

  if (!data.length) return <div style={{ background: '#020817', minHeight: '100vh' }}><Nav /></div>;

  const critical = data.filter(c => c.churnPct >= 80);
  const review   = data.filter(c => c.churnPct >= 40 && c.churnPct < 80);
  const safe     = data.filter(c => c.churnPct < 40);
  const pctC = Math.round((critical.length / data.length) * 100);
  const pctR = Math.round((review.length / data.length) * 100);
  const pctS = 100 - pctC - pctR;

  const platforms = Array.from(new Set(data.map(c => c.platform)));
  const platData = platforms.map(p => {
    const grp = data.filter(c => c.platform === p);
    return { platform: p, avg: grp.reduce((a, c) => a + c.churnPct, 0) / grp.length, count: grp.length, critical: grp.filter(c => c.churnPct >= 80).length };
  }).sort((a, b) => b.avg - a.avg);

  const maxAvg = Math.max(...platData.map(p => p.avg));

  // Distribution buckets
  const buckets = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map(lo => ({
    lo, hi: lo + 10, count: data.filter(c => c.churnPct >= lo && c.churnPct < lo + 10).length
  }));
  const maxBucket = Math.max(...buckets.map(b => b.count));

  // Contract distribution
  const contracts = [0, 1, 2].map(ct => {
    const grp = data.filter(c => c.contractType === ct);
    const avgChurn = grp.length ? grp.reduce((a, c) => a + c.churnPct, 0) / grp.length : 0;
    return { label: ['Monthly', 'Annual', 'Bi-Annual'][ct], avg: avgChurn, count: grp.length };
  });

  // Tenure vs churn
  const tenureBuckets = [[0,6],[6,12],[12,24],[24,36],[36,100]].map(([lo,hi]) => {
    const grp = data.filter(c => c.tenure >= lo && c.tenure < hi);
    return { label: lo === 36 ? '36+mo' : `${lo}-${hi}mo`, avg: grp.length ? grp.reduce((a, c) => a + c.churnPct, 0) / grp.length : 0, count: grp.length };
  });

  return (
    <div style={{ background: '#020817', minHeight: '100vh', fontFamily: "'Inter',sans-serif", color: '#e2e8f0' }}>
      <Nav />
      <div style={{ padding: '24px 32px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 24, fontWeight: 700, margin: 0 }}>Analytics & Insights</h1>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>Model performance, feature analysis, platform breakdown</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>

          {/* Donut chart */}
          <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 20 }}>Risk Distribution</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <svg width="100" height="100" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" fill="none" stroke="#0f2040" strokeWidth="14" />
                <DonutSlice pct={pctS} color="#10b981" offset={0} />
                <DonutSlice pct={pctR} color="#f59e0b" offset={pctS} />
                <DonutSlice pct={pctC} color="#ff3b5c" offset={pctS + pctR} />
                <text x="50" y="47" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700">{data.length}</text>
                <text x="50" y="58" textAnchor="middle" fill="#475569" fontSize="7">customers</text>
              </svg>
              <div style={{ flex: 1 }}>
                {[['#ff3b5c','Critical ≥80%',critical.length,pctC],['#f59e0b','Review 40–79%',review.length,pctR],['#10b981','Safe <40%',safe.length,pctS]].map(([col,lbl,cnt,pct]) => (
                  <div key={String(lbl)} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: String(col), flexShrink: 0 }} />
                    <div style={{ flex: 1, fontSize: 11, color: '#94a3b8' }}>{lbl}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: String(col) }}>{cnt}</div>
                    <div style={{ fontSize: 10, color: '#334155', width: 28 }}>{pct}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Platform bar chart */}
          <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px', gridColumn: 'span 2' }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 20 }}>Avg Churn by Platform</div>
            {platData.map(p => (
              <Bar key={p.platform} val={p.avg} max={maxAvg + 5} color={PLATFORM_COLORS[p.platform as Platform]} label={p.platform} sub={`${p.critical} critical`} />
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>

          {/* Distribution histogram */}
          <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 20 }}>Churn Score Distribution</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 100 }}>
              {buckets.map(b => (
                <div key={b.lo} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{ fontSize: 8, color: '#334155' }}>{b.count}</div>
                  <div style={{ width: '100%', height: `${(b.count / maxBucket) * 80}px`, background: b.lo >= 80 ? '#ff3b5c' : b.lo >= 40 ? '#f59e0b' : '#10b981', borderRadius: '3px 3px 0 0', minHeight: b.count ? 4 : 0, transition: 'height 0.5s' }} />
                  <div style={{ fontSize: 7, color: '#1e3a5f' }}>{b.lo}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Contract type */}
          <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 20 }}>Churn by Contract Type</div>
            {contracts.map(c => (
              <div key={c.label} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>{c.label}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: cc(c.avg) }}>{c.avg.toFixed(1)}%</span>
                </div>
                <div style={{ height: 6, background: '#0f2040', borderRadius: 3 }}>
                  <div style={{ height: '100%', background: cc(c.avg), width: `${c.avg}%`, borderRadius: 3, transition: 'width 0.6s' }} />
                </div>
                <div style={{ fontSize: 9, color: '#334155', marginTop: 3 }}>{c.count} subscribers</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tenure analysis */}
        <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px', marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 20 }}>Churn Rate by Tenure Bracket</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12 }}>
            {tenureBuckets.map(t => (
              <div key={t.label} style={{ background: '#020817', border: '1px solid #0f2040', borderRadius: 8, padding: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: cc(t.avg), fontFamily: "'Space Grotesk',sans-serif" }}>{t.avg.toFixed(0)}%</div>
                <div style={{ height: 3, background: '#0f2040', borderRadius: 2, marginTop: 6, marginBottom: 6 }}>
                  <div style={{ height: '100%', background: cc(t.avg), width: `${t.avg}%`, borderRadius: 2 }} />
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>{t.label}</div>
                <div style={{ fontSize: 9, color: '#334155', marginTop: 2 }}>{t.count} customers</div>
              </div>
            ))}
          </div>
        </div>

        {/* Top at-risk */}
        <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, padding: '24px' }}>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 16 }}>🚨 Top 10 Highest Risk Customers</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
            {data.sort((a, b) => b.churnPct - a.churnPct).slice(0, 10).map((c, i) => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#020817', borderRadius: 8, padding: '12px', border: '1px solid rgba(255,59,92,0.12)' }}>
                <div style={{ fontSize: 11, color: '#1e3a5f', width: 16 }}>#{i + 1}</div>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,59,92,0.1)', border: '1px solid rgba(255,59,92,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: '#ff3b5c', fontWeight: 700, flexShrink: 0 }}>
                  {c.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{c.name}</div>
                  <div style={{ fontSize: 9, color: '#334155' }}>{c.platform} · {c.tenure}mo tenure</div>
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: cc(c.churnPct) }}>{c.churnPct}%</div>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: PLATFORM_COLORS[c.platform as Platform], display: 'inline-block' }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
