'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import { generateDataset, PLATFORM_COLORS, Platform, CONTRACT_LABELS, AGE_LABELS } from '@/lib/dataset';
import { trainModel, predictChurn, getRiskFactors } from '@/lib/model';

type PC = ReturnType<typeof generateDataset>[0] & { churnPct: number; factors: string[] };

const cc = (p: number) => p >= 80 ? '#ff3b5c' : p >= 40 ? '#f59e0b' : '#10b981';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<PC[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'churnPct' | 'name' | 'tenure' | 'monthlyCharges'>('churnPct');
  const [asc, setAsc] = useState(false);
  const [platFilter, setPlatFilter] = useState('All');
  const [aiRec, setAiRec] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const data = generateDataset();
    const model = trainModel(data);
    setCustomers(data.map(c => ({ ...c, churnPct: predictChurn(c, model), factors: getRiskFactors(c) })).sort((a, b) => b.churnPct - a.churnPct));
  }, []);

  const getAI = async (c: PC) => {
    setAiLoading(l => ({ ...l, [c.id]: true }));
    try {
      const res = await fetch('/api/retention', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer: c, churnPct: c.churnPct }) });
      const data = await res.json();
      if (!res.ok) throw new Error('Retention request failed');
      const source = data.source === 'claude' ? 'Claude' : 'Rule-based';
      setAiRec(r => ({ ...r, [c.id]: source + ': ' + data.recommendation }));
    } catch { setAiRec(r => ({ ...r, [c.id]: 'Unable to load a suggestion. Try again.' })); }
    setAiLoading(l => ({ ...l, [c.id]: false }));
  };

  const platforms = ['All', ...Array.from(new Set(customers.map(c => c.platform)))];
  const filtered = customers
    .filter(c => platFilter === 'All' || c.platform === platFilter)
    .filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.id.includes(search))
    .sort((a, b) => {
      const diff = (a[sort] as number | string) < (b[sort] as number | string) ? -1 : 1;
      return asc ? diff : -diff;
    });

  const handleSort = (col: typeof sort) => { if (sort === col) setAsc(v => !v); else { setSort(col); setAsc(false); } };

  return (
    <div style={{ background: '#020817', minHeight: '100vh', fontFamily: "'Inter',sans-serif", color: '#e2e8f0' }}>
      <Nav />
      <div style={{ padding: '24px 32px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 24, fontWeight: 700, margin: 0 }}>Customer Intelligence</h1>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>Full subscriber list with individual churn profiles — {customers.length} customers</div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or ID…"
            style={{ padding: '8px 14px', background: '#0a1628', border: '1px solid #0f2040', borderRadius: 8, color: '#e2e8f0', fontSize: 12, width: 220, outline: 'none' }} />
          {platforms.map(p => (
            <button key={p} onClick={() => setPlatFilter(p)} style={{ padding: '7px 12px', borderRadius: 6, border: `1px solid ${platFilter === p ? 'rgba(59,130,246,0.3)' : '#0f2040'}`, background: platFilter === p ? 'rgba(59,130,246,0.08)' : 'transparent', color: platFilter === p ? '#93c5fd' : '#475569', fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
              {p !== 'All' && <span style={{ width: 5, height: 5, borderRadius: '50%', background: PLATFORM_COLORS[p as Platform], display: 'inline-block' }} />}
              {p}
            </button>
          ))}
        </div>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 10, marginBottom: 20 }}>
          {Array.from(new Set(customers.map(c => c.platform))).map(p => {
            const grp = customers.filter(c => c.platform === p);
            const avgChurn = Math.round(grp.reduce((a, c) => a + c.churnPct, 0) / grp.length);
            return (
              <div key={p} onClick={() => setPlatFilter(platFilter === p ? 'All' : p)} style={{ background: '#0a1628', border: `1px solid ${platFilter === p ? PLATFORM_COLORS[p as Platform] + '40' : '#0f2040'}`, borderRadius: 10, padding: '14px 12px', cursor: 'pointer', textAlign: 'center' }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: PLATFORM_COLORS[p as Platform], margin: '0 auto 6px' }} />
                <div style={{ fontSize: 10, fontWeight: 600, marginBottom: 4, color: '#94a3b8' }}>{p.split(' ')[0]}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: cc(avgChurn) }}>{avgChurn}%</div>
                <div style={{ fontSize: 9, color: '#334155' }}>avg churn</div>
              </div>
            );
          })}
        </div>

        {/* Table */}
        <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '0.4fr 1.6fr 0.8fr 0.8fr 0.8fr 0.7fr 0.8fr 0.9fr 1fr', padding: '10px 18px', borderBottom: '1px solid #0f2040', fontSize: 9, color: '#1e3a5f', letterSpacing: 2, textTransform: 'uppercase' }}>
            {['#','Customer','Score','Platform','Tenure','Contract','Charges','Watch/day','Action'].map((h, i) => (
              <div key={h} onClick={() => ['tenure','monthlyCharges','churnPct'].includes(['','name','churnPct','','tenure','','monthlyCharges','avgWatchHours',''][i]) ? handleSort(['','name','churnPct','','tenure','','monthlyCharges','avgWatchHours',''][i] as any) : undefined}
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}>
                {h}
              </div>
            ))}
          </div>
          {filtered.map((c, i) => (
            <div key={c.id}>
              <div onClick={() => setExpanded(expanded === c.id ? null : c.id)} style={{
                display: 'grid', gridTemplateColumns: '0.4fr 1.6fr 0.8fr 0.8fr 0.8fr 0.7fr 0.8fr 0.9fr 1fr',
                padding: '11px 18px', borderBottom: '1px solid #060d1a', alignItems: 'center', cursor: 'pointer',
                background: expanded === c.id ? '#0f2040' : c.churnPct >= 80 ? 'rgba(255,59,92,0.04)' : 'transparent',
                borderLeft: `2px solid ${c.churnPct >= 80 ? '#ff3b5c' : 'transparent'}`,
              }}>
                <div style={{ fontSize: 10, color: '#1e3a5f' }}>{i + 1}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: `${cc(c.churnPct)}15`, border: `1px solid ${cc(c.churnPct)}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: cc(c.churnPct), flexShrink: 0 }}>
                    {c.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: 9, color: '#334155' }}>{c.id}</div>
                  </div>
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: cc(c.churnPct) }}>{c.churnPct}%</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: PLATFORM_COLORS[c.platform], display: 'inline-block' }} />
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>{c.platform}</span>
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>{c.tenure}mo</div>
                <div style={{ fontSize: 10, color: '#64748b' }}>{CONTRACT_LABELS[c.contractType]}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>${c.monthlyCharges}</div>
                <div style={{ fontSize: 12, color: c.avgWatchHours < 3 ? '#ff3b5c' : '#94a3b8' }}>{c.avgWatchHours}h</div>
                <div>
                  <span style={{ fontSize: 9, padding: '3px 8px', borderRadius: 4, background: c.churnPct >= 80 ? 'rgba(255,59,92,0.1)' : c.churnPct >= 40 ? 'rgba(245,158,11,0.1)' : 'rgba(16,185,129,0.1)', color: cc(c.churnPct), fontWeight: 700 }}>
                    {c.churnPct >= 80 ? 'CRITICAL' : c.churnPct >= 40 ? 'REVIEW' : 'SAFE'}
                  </span>
                </div>
              </div>
              {expanded === c.id && (
                <div style={{ padding: '16px 18px 20px 56px', borderBottom: '1px solid #060d1a', background: '#080f20' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 10, marginBottom: 14 }}>
                    {[['Age Group', AGE_LABELS[c.ageGroup]], ['Devices', c.numDevices], ['Downloads', c.contentDownloads], ['Profiles', c.profilesUsed], ['Pay Failures', c.paymentFailures], ['Last Login', `${c.lastLoginDays}d ago`]].map(([k, v]) => (
                      <div key={String(k)} style={{ background: '#0a1628', borderRadius: 7, padding: '10px 12px', border: '1px solid #0f2040' }}>
                        <div style={{ fontSize: 9, color: '#334155', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 3 }}>{k}</div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {c.factors.map((f, j) => <span key={j} style={{ fontSize: 10, padding: '4px 10px', borderRadius: 5, background: `${cc(c.churnPct)}10`, border: `1px solid ${cc(c.churnPct)}25`, color: cc(c.churnPct) }}>⚑ {f}</span>)}
                    {!c.factors.length && <span style={{ fontSize: 11, color: '#334155' }}>No significant risk signals</span>}
                  </div>
                  {aiRec[c.id] ? (
                    <div style={{ background: 'rgba(139,92,246,0.05)', border: '1px solid rgba(139,92,246,0.18)', borderRadius: 7, padding: '12px 14px' }}>
                      <div style={{ fontSize: 9, color: '#8b5cf6', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 5 }}>✦ Retention Strategy</div>
                      <div style={{ fontSize: 12, color: '#c4b5fd', lineHeight: 1.7 }}>{aiRec[c.id]}</div>
                    </div>
                  ) : (
                    <button onClick={() => getAI(c)} disabled={aiLoading[c.id]} style={{ padding: '9px 18px', borderRadius: 7, border: '1px solid rgba(139,92,246,0.25)', background: 'rgba(139,92,246,0.06)', color: '#a78bfa', cursor: 'pointer', fontSize: 11 }}>
                      {aiLoading[c.id] ? 'Generating…' : '✦ Get Retention Strategy'}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
