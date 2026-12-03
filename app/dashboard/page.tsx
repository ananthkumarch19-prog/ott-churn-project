'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import Nav from '@/components/Nav';
import { generateDataset, PLATFORM_COLORS, Platform } from '@/lib/dataset';
import { trainModel, predictChurn, getRiskFactors } from '@/lib/model';

type PredCustomer = ReturnType<typeof generateDataset>[0] & { churnPct: number; factors: string[]; ts: string; };

const churnColor = (p: number) => p >= 80 ? '#ff3b5c' : p >= 40 ? '#f59e0b' : '#10b981';
const churnBg    = (p: number) => p >= 80 ? 'rgba(255,59,92,0.06)' : p >= 40 ? 'rgba(245,158,11,0.06)' : 'transparent';
const churnBorder= (p: number) => p >= 80 ? 'rgba(255,59,92,0.25)' : p >= 40 ? 'rgba(245,158,11,0.25)' : '#0f2040';

function Sparkline({ vals, color }: { vals: number[]; color: string }) {
  if (vals.length < 2) return <div style={{ width: 72, height: 24 }} />;
  const min = Math.min(...vals), max = Math.max(...vals), range = max - min || 1;
  const W = 72, H = 24;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${H - ((v - min) / range) * (H - 2) - 1}`).join(' ');
  const last = pts.split(' ').at(-1)!.split(',');
  return (
    <svg width={W} height={H} style={{ overflow: 'visible' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={+last[0]} cy={+last[1]} r="2.5" fill={color} />
    </svg>
  );
}

function Gauge({ pct }: { pct: number }) {
  const color = churnColor(pct);
  const r = 38, cx = 50, cy = 50;
  const toXY = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };
  const [sx, sy] = toXY(-90);
  const endDeg = -90 + pct * 1.8;
  const [ex, ey] = toXY(endDeg);
  const large = pct > 50 ? 1 : 0;
  return (
    <svg width={100} height={62} viewBox="0 0 100 62">
      <path d={`M ${toXY(-90).join(',')} A ${r} ${r} 0 0 1 ${toXY(90).join(',')}`} fill="none" stroke="#0f2040" strokeWidth="7" strokeLinecap="round" />
      {pct > 0 && <path d={`M ${sx},${sy} A ${r} ${r} 0 ${large} 1 ${ex},${ey}`} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" />}
      <text x="50" y="56" textAnchor="middle" fill={color} fontSize="13" fontWeight="700" fontFamily="monospace">{pct}%</text>
    </svg>
  );
}

export default function DashboardPage() {
  const [predictions, setPredictions] = useState<PredCustomer[]>([]);
  const [history, setHistory] = useState<Record<string, number[]>>({});
  const [trained, setTrained] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [liveCount, setLiveCount] = useState(0);
  const [trainPct, setTrainPct] = useState(0);
  const [filter, setFilter] = useState<'all' | 'critical' | 'review' | 'safe'>('all');
  const [platform, setPlatform] = useState('All');
  const [selected, setSelected] = useState<PredCustomer | null>(null);
  const [aiRec, setAiRec] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});
  const modelRef = useRef<ReturnType<typeof trainModel> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const poolIdxRef = useRef(0);

  useEffect(() => {
    let p = 0;
    const t = setInterval(() => {
      p += Math.random() * 14 + 4;
      if (p >= 100) {
        p = 100;
        clearInterval(t);
        const data = generateDataset();
        const model = trainModel(data);
        modelRef.current = model;
        const preds: PredCustomer[] = data.map(c => ({
          ...c, churnPct: predictChurn(c, model), factors: getRiskFactors(c), ts: new Date().toLocaleTimeString(),
        })).sort((a, b) => b.churnPct - a.churnPct);
        setPredictions(preds);
        const h: Record<string, number[]> = {};
        preds.forEach(p => { h[p.id] = [p.churnPct]; });
        setHistory(h);
        setTrained(true);
      }
      setTrainPct(Math.min(100, p));
    }, 55);
    return () => clearInterval(t);
  }, []);

  const toggleStream = useCallback(() => {
    if (streaming) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setStreaming(false);
      return;
    }
    setStreaming(true);
    const dataset = generateDataset();
    intervalRef.current = setInterval(() => {
      setLiveCount(c => c + 1);
      const base = dataset[poolIdxRef.current % dataset.length];
      poolIdxRef.current++;
      const c = {
        ...base,
        supportCalls: Math.max(0, base.supportCalls + Math.floor(Math.random() * 3) - 1),
        avgWatchHours: Math.max(0.1, +(base.avgWatchHours + (Math.random() * 2 - 1)).toFixed(1)),
        monthlyCharges: +(base.monthlyCharges + (Math.random() * 8 - 4)).toFixed(2),
        lastLoginDays: Math.max(0, base.lastLoginDays + Math.floor(Math.random() * 5) - 2),
        paymentFailures: Math.max(0, base.paymentFailures + (Math.random() > 0.9 ? 1 : 0)),
      };
      if (!modelRef.current) return;
      const churnPct = predictChurn(c, modelRef.current);
      const updated: PredCustomer = { ...c, churnPct, factors: getRiskFactors(c), ts: new Date().toLocaleTimeString() };
      setPredictions(prev => prev.map(p => p.id === c.id ? updated : p).sort((a, b) => b.churnPct - a.churnPct));
      setHistory(h => ({ ...h, [c.id]: [...(h[c.id] || []).slice(-14), churnPct] }));
    }, 1800);
  }, [streaming]);

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const getAI = async (c: PredCustomer) => {
    setAiLoading(l => ({ ...l, [c.id]: true }));
    try {
      const res = await fetch('/api/retention', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer: c, churnPct: c.churnPct }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error('Retention request failed');
      const source = data.source === 'claude' ? 'Claude' : 'Rule-based';
      setAiRec(r => ({ ...r, [c.id]: source + ': ' + data.recommendation }));
    } catch { setAiRec(r => ({ ...r, [c.id]: 'Unable to load a suggestion. Try again.' })); }
    setAiLoading(l => ({ ...l, [c.id]: false }));
  };

  const platforms = ['All', ...Array.from(new Set(predictions.map(p => p.platform)))];
  const displayed = predictions.filter(p => {
    if (platform !== 'All' && p.platform !== platform) return false;
    if (filter === 'critical') return p.churnPct >= 80;
    if (filter === 'review') return p.churnPct >= 40 && p.churnPct < 80;
    if (filter === 'safe') return p.churnPct < 40;
    return true;
  });

  const critical = predictions.filter(p => p.churnPct >= 80).length;
  const review = predictions.filter(p => p.churnPct >= 40 && p.churnPct < 80).length;
  const safe = predictions.filter(p => p.churnPct < 40).length;
  const avg = predictions.length ? Math.round(predictions.reduce((a, p) => a + p.churnPct, 0) / predictions.length) : 0;

  if (!trained) return (
    <div style={{ background: '#020817', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter',sans-serif", color: '#e2e8f0' }}>
      <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 28, fontWeight: 700, marginBottom: 8 }}>OTT ChurnGuard</div>
      <div style={{ fontSize: 13, color: '#475569', marginBottom: 40 }}>Training ML model…</div>
      {['Loading 50 customer profiles', 'Normalizing 11 features', 'Training logistic regression', 'Running 800 epochs', 'Calibrating thresholds'].map((s, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, opacity: trainPct > (i + 1) * 20 ? 1 : trainPct > i * 20 ? 0.8 : 0.25, transition: 'opacity 0.3s' }}>
          <div style={{ width: 16, height: 16, borderRadius: '50%', background: trainPct > (i + 1) * 20 ? '#10b981' : trainPct > i * 20 ? '#f59e0b' : '#0f2040', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#fff', flexShrink: 0 }}>
            {trainPct > (i + 1) * 20 ? '✓' : '●'}
          </div>
          <div style={{ fontSize: 12 }}>{s}</div>
        </div>
      ))}
      <div style={{ marginTop: 32, width: 320, height: 3, background: '#0f2040', borderRadius: 2 }}>
        <div style={{ height: '100%', background: 'linear-gradient(90deg,#3b82f6,#8b5cf6)', width: `${trainPct}%`, borderRadius: 2, transition: 'width 0.2s' }} />
      </div>
      <div style={{ marginTop: 8, fontSize: 11, color: '#334155' }}>{Math.floor(trainPct)}%</div>
    </div>
  );

  return (
    <div style={{ background: '#020817', minHeight: '100vh', fontFamily: "'Inter',sans-serif", color: '#e2e8f0' }}>
      <Nav />
      <div style={{ padding: '24px 32px', maxWidth: 1400, margin: '0 auto' }}>

        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 24, fontWeight: 700, margin: 0 }}>Churn Dashboard</h1>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>Real-time subscriber risk monitoring · {predictions.length} customers</div>
          </div>
          <button onClick={toggleStream} style={{
            padding: '9px 22px', borderRadius: 8, border: `1px solid ${streaming ? 'rgba(255,59,92,0.3)' : 'rgba(16,185,129,0.3)'}`,
            background: streaming ? 'rgba(255,59,92,0.08)' : 'rgba(16,185,129,0.08)',
            color: streaming ? '#ff3b5c' : '#10b981', cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            {streaming ? <><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ff3b5c', display: 'inline-block', animation: 'pulse-dot 2s infinite' }} />STOP STREAM</> : '▶ START LIVE STREAM'}
            {streaming && <span style={{ color: '#475569', fontWeight: 400 }}>· {liveCount} updates</span>}
          </button>
        </div>

        {/* KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 22 }}>
          {[
            { label: 'Total Monitored', val: predictions.length, color: '#3b82f6', icon: '👥' },
            { label: 'Critical Risk ≥80%', val: critical, color: '#ff3b5c', icon: '🚨', click: () => setFilter('critical') },
            { label: 'Under Review', val: review, color: '#f59e0b', icon: '⚠️', click: () => setFilter('review') },
            { label: 'Avg Churn Score', val: avg + '%', color: churnColor(avg), icon: '📊' },
          ].map((k, i) => (
            <div key={i} onClick={k.click} style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 11, padding: '18px 20px', cursor: k.click ? 'pointer' : 'default', transition: 'border-color 0.15s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 10, color: '#334155', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8 }}>{k.label}</div>
                  <div style={{ fontSize: 30, fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, color: k.color }}>{k.val}</div>
                </div>
                <div style={{ fontSize: 22 }}>{k.icon}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
          {(['all', 'critical', 'review', 'safe'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: '6px 14px', borderRadius: 6, border: `1px solid ${filter === f ? 'rgba(59,130,246,0.3)' : '#0f2040'}`, background: filter === f ? 'rgba(59,130,246,0.08)' : 'transparent', color: filter === f ? '#93c5fd' : '#475569', fontSize: 11, cursor: 'pointer', textTransform: 'capitalize', fontWeight: filter === f ? 600 : 400 }}>
              {f === 'all' ? 'All' : f === 'critical' ? `🚨 Critical (${critical})` : f === 'review' ? `⚠️ Review (${review})` : `✓ Safe (${safe})`}
            </button>
          ))}
          <div style={{ width: 1, background: '#0f2040', margin: '0 4px' }} />
          {platforms.map(p => (
            <button key={p} onClick={() => setPlatform(p)} style={{ padding: '6px 12px', borderRadius: 6, border: `1px solid ${platform === p ? 'rgba(59,130,246,0.25)' : '#0f2040'}`, background: platform === p ? 'rgba(59,130,246,0.06)' : 'transparent', color: platform === p ? '#93c5fd' : '#475569', fontSize: 11, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              {p !== 'All' && <span style={{ width: 6, height: 6, borderRadius: '50%', background: PLATFORM_COLORS[p as Platform] || '#475569', display: 'inline-block' }} />}
              {p}
            </button>
          ))}
        </div>

        {/* Table */}
        <div style={{ background: '#0a1628', border: '1px solid #0f2040', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 0.9fr 1fr 0.9fr 0.9fr 1fr 1.2fr 0.7fr', padding: '10px 18px', borderBottom: '1px solid #0f2040', fontSize: 9, color: '#1e3a5f', letterSpacing: 2, textTransform: 'uppercase' }}>
            <div>Customer</div><div>Score</div><div>Platform</div><div>Tenure</div><div>Charges</div><div>Watch</div><div>Trend</div><div>Strategy</div>
          </div>
          {displayed.map(c => (
            <div key={c.id} onClick={() => setSelected(selected?.id === c.id ? null : c)} style={{
              display: 'grid', gridTemplateColumns: '1.8fr 0.9fr 1fr 0.9fr 0.9fr 1fr 1.2fr 0.7fr',
              padding: '12px 18px', borderBottom: '1px solid #060d1a', alignItems: 'center',
              background: churnBg(c.churnPct), borderLeft: `2px solid ${c.churnPct >= 80 ? churnColor(c.churnPct) : 'transparent'}`,
              cursor: 'pointer', transition: 'background 0.15s',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${churnColor(c.churnPct)}18`, border: `1px solid ${churnBorder(c.churnPct)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: churnColor(c.churnPct), fontWeight: 700, flexShrink: 0 }}>
                  {c.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{c.name} {c.churnPct >= 80 && <span style={{ fontSize: 8, background: 'rgba(255,59,92,0.12)', color: '#ff3b5c', padding: '1px 5px', borderRadius: 3 }}>CRITICAL</span>}</div>
                  <div style={{ fontSize: 9, color: '#334155', marginTop: 1 }}>{c.id} · {c.ts}</div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 20, fontWeight: 700, color: churnColor(c.churnPct), fontFamily: "'Space Grotesk',sans-serif" }}>{c.churnPct}%</div>
                <div style={{ height: 2, background: '#0f2040', width: 56, marginTop: 3 }}><div style={{ height: '100%', background: churnColor(c.churnPct), width: `${c.churnPct}%`, transition: 'width 0.5s' }} /></div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: PLATFORM_COLORS[c.platform], display: 'inline-block', flexShrink: 0 }} />
                <span style={{ fontSize: 11, color: '#94a3b8' }}>{c.platform}</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{c.tenure}mo</div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>${c.monthlyCharges}</div>
              <div style={{ fontSize: 12, color: c.avgWatchHours < 3 ? '#ff3b5c' : '#94a3b8' }}>{c.avgWatchHours}h/d</div>
              <div><Sparkline vals={history[c.id] || [c.churnPct]} color={churnColor(c.churnPct)} /></div>
              <div onClick={e => e.stopPropagation()}>
                <button onClick={() => getAI(c)} disabled={aiLoading[c.id]} style={{ fontSize: 8, padding: '4px 8px', borderRadius: 5, border: '1px solid rgba(139,92,246,0.25)', background: 'rgba(139,92,246,0.06)', color: '#a78bfa', cursor: 'pointer', opacity: aiLoading[c.id] ? 0.5 : 1 }}>
                  {aiLoading[c.id] ? '…' : aiRec[c.id] ? '↻' : '✦'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Expanded Detail */}
        {selected && (
          <div style={{ marginTop: 20, background: '#0a1628', border: `1px solid ${churnBorder(selected.churnPct)}`, borderRadius: 12, padding: 24, animation: 'slide-up 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 20, fontWeight: 700 }}>{selected.name}</div>
                <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{selected.platform} · {selected.plan} · {selected.id}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <Gauge pct={selected.churnPct} />
                <button onClick={() => setSelected(null)} style={{ background: 'transparent', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 16 }}>✕</button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 16 }}>
              {[['Tenure', `${selected.tenure}mo`], ['Monthly', `$${selected.monthlyCharges}`], ['Watch/day', `${selected.avgWatchHours}h`], ['Support Calls', selected.supportCalls], ['Devices', selected.numDevices], ['Last Login', `${selected.lastLoginDays}d ago`], ['Pay Failures', selected.paymentFailures], ['Profiles', selected.profilesUsed]].map(([k, v]) => (
                <div key={String(k)} style={{ background: '#020817', borderRadius: 8, padding: '12px 14px', border: '1px solid #0f2040' }}>
                  <div style={{ fontSize: 9, color: '#334155', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>{k}</div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 10, color: '#334155', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 }}>Risk Factors</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selected.factors.length ? selected.factors.map((f, i) => (
                  <span key={i} style={{ fontSize: 11, padding: '5px 10px', borderRadius: 6, background: `${churnColor(selected.churnPct)}10`, border: `1px solid ${churnBorder(selected.churnPct)}`, color: churnColor(selected.churnPct) }}>⚑ {f}</span>
                )) : <span style={{ color: '#334155', fontSize: 11 }}>No significant risk signals detected</span>}
              </div>
            </div>
            {aiRec[selected.id] ? (
              <div style={{ background: 'rgba(139,92,246,0.05)', border: '1px solid rgba(139,92,246,0.18)', borderRadius: 8, padding: '14px 16px' }}>
                <div style={{ fontSize: 9, color: '#8b5cf6', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>✦ Retention Strategy</div>
                <div style={{ fontSize: 12, color: '#c4b5fd', lineHeight: 1.7 }}>{aiRec[selected.id]}</div>
              </div>
            ) : (
              <button onClick={() => getAI(selected)} disabled={aiLoading[selected.id]} style={{ width: '100%', padding: '11px', borderRadius: 8, border: '1px solid rgba(139,92,246,0.25)', background: 'rgba(139,92,246,0.06)', color: '#a78bfa', cursor: 'pointer', fontSize: 12 }}>
                {aiLoading[selected.id] ? 'Generating recommendation…' : '✦ Get Retention Strategy'}
              </button>
            )}
          </div>
        )}

        {/* Critical alert banner */}
        {critical > 0 && (
          <div style={{ marginTop: 20, background: 'rgba(255,59,92,0.04)', border: '1px solid rgba(255,59,92,0.18)', borderRadius: 10, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 16 }}>🚨</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#ff3b5c' }}>{critical} subscriber{critical > 1 ? 's' : ''} at critical churn risk (≥80%)</div>
                <div style={{ fontSize: 10, color: '#7f1d1d' }}>Immediate retention action recommended</div>
              </div>
            </div>
            <button onClick={() => setFilter('critical')} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid rgba(255,59,92,0.25)', background: 'rgba(255,59,92,0.06)', color: '#ff3b5c', cursor: 'pointer', fontSize: 10 }}>
              SHOW CRITICAL →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
