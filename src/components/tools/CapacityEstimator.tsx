import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  Cpu,
  Database,
  HardDrive,
  Layers,
  Network,
  RotateCcw,
  Zap,
} from 'lucide-react';

interface EstimatorInputs {
  dau: number;
  requestsPerDay: number;
  peakMultiplier: number;
  readPercent: number;
  payloadKb: number;
  retentionYears: number;
  hotSetPercent: number;
}

interface PresetSpec {
  id: string;
  label: string;
  inputs: EstimatorInputs;
}

const DEFAULT_INPUTS: EstimatorInputs = {
  dau: 1_000_000,
  requestsPerDay: 20,
  peakMultiplier: 3,
  readPercent: 90,
  payloadKb: 4,
  retentionYears: 5,
  hotSetPercent: 20,
};

const PRESETS: PresetSpec[] = [
  {
    id: 'startup',
    label: 'Early Startup (10K DAU)',
    inputs: {
      dau: 10_000,
      requestsPerDay: 15,
      peakMultiplier: 2.5,
      readPercent: 85,
      payloadKb: 2,
      retentionYears: 3,
      hotSetPercent: 20,
    },
  },
  {
    id: 'social',
    label: 'Social Feed (10M DAU)',
    inputs: {
      dau: 10_000_000,
      requestsPerDay: 40,
      peakMultiplier: 3.5,
      readPercent: 95,
      payloadKb: 8,
      retentionYears: 5,
      hotSetPercent: 20,
    },
  },
  {
    id: 'url',
    label: 'URL Shortener (50M DAU)',
    inputs: {
      dau: 50_000_000,
      requestsPerDay: 5,
      peakMultiplier: 3,
      readPercent: 99,
      payloadKb: 0.5,
      retentionYears: 10,
      hotSetPercent: 20,
    },
  },
  {
    id: 'chat',
    label: 'Real-Time Chat (25M DAU)',
    inputs: {
      dau: 25_000_000,
      requestsPerDay: 60,
      peakMultiplier: 4,
      readPercent: 60,
      payloadKb: 1.5,
      retentionYears: 5,
      hotSetPercent: 15,
    },
  },
];

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  if (n >= 10) return n.toFixed(0);
  return n.toFixed(1);
}

function formatBytesFromKb(kb: number): string {
  if (kb >= 1024 * 1024 * 1024) return `${(kb / (1024 * 1024 * 1024)).toFixed(2)} TB`;
  if (kb >= 1024 * 1024) return `${(kb / (1024 * 1024)).toFixed(2)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(2)} MB`;
  return `${kb.toFixed(1)} KB`;
}

function formatBandwidthFromKbps(kbps: number): string {
  if (kbps >= 1_000_000) return `${(kbps / 1_000_000).toFixed(2)} Gbps`;
  if (kbps >= 1_000) return `${(kbps / 1_000).toFixed(2)} Mbps`;
  return `${kbps.toFixed(1)} Kbps`;
}

export const CapacityEstimator: React.FC = () => {
  const [inputs, setInputs] = useState<EstimatorInputs>(DEFAULT_INPUTS);

  const updateField = <K extends keyof EstimatorInputs>(key: K, value: number) => {
    const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
    setInputs((prev) => ({ ...prev, [key]: safe }));
  };

  const metrics = useMemo(() => {
    const secondsPerDay = 86_400;
    const dailyRequests = inputs.dau * inputs.requestsPerDay;
    const avgQps = dailyRequests / secondsPerDay;
    const peakQps = avgQps * inputs.peakMultiplier;

    const readFraction = Math.min(100, Math.max(0, inputs.readPercent)) / 100;
    const writeFraction = 1 - readFraction;

    const avgReadQps = avgQps * readFraction;
    const avgWriteQps = avgQps * writeFraction;
    const peakReadQps = peakQps * readFraction;
    const peakWriteQps = peakQps * writeFraction;

    // Bandwidth in Kbps (1 KB = 8 Kb)
    const peakIngressKbps = peakWriteQps * inputs.payloadKb * 8;
    const peakEgressKbps = peakReadQps * inputs.payloadKb * 8;
    const totalPeakKbps = peakIngressKbps + peakEgressKbps;

    // Storage in KB
    const dailyWriteRequests = dailyRequests * writeFraction;
    const dailyStorageKb = dailyWriteRequests * inputs.payloadKb;
    const yearlyStorageKb = dailyStorageKb * 365;
    const retentionStorageKb = yearlyStorageKb * inputs.retentionYears;
    const replicatedStorageKb = retentionStorageKb * 3; // 3x replication factor

    // Cache RAM (80/20 rule on daily read dataset or daily active payload)
    const dailyReadDatasetKb = dailyRequests * readFraction * inputs.payloadKb;
    const cacheRamKb = Math.min(
      dailyReadDatasetKb * (inputs.hotSetPercent / 100),
      // Cap heuristic against runaway if read requests repeat same keys
      Math.max(dailyStorageKb * 2, inputs.dau * inputs.payloadKb * (inputs.hotSetPercent / 100))
    );

    // Node counts with 30% safety headroom
    const appServers = Math.max(2, Math.ceil((peakQps * 1.3) / 1_500));
    const dbWriteShards = Math.max(1, Math.ceil((peakWriteQps * 1.3) / 1_200));
    const dbReadReplicas = Math.max(1, Math.ceil((peakReadQps * 0.25 * 1.3) / 3_500));
    const cacheNodesByRam = Math.max(1, Math.ceil(cacheRamKb / (64 * 1024 * 1024)));
    const cacheNodesByRps = Math.max(1, Math.ceil((peakReadQps * 0.85) / 50_000));
    const cacheNodes = Math.max(cacheNodesByRam, cacheNodesByRps);

    const readWriteLabel =
      writeFraction === 0
        ? '100:0'
        : `${Math.round(readFraction / writeFraction)}:1`;

    return {
      dailyRequests,
      avgQps,
      peakQps,
      avgReadQps,
      avgWriteQps,
      peakReadQps,
      peakWriteQps,
      peakIngressKbps,
      peakEgressKbps,
      totalPeakKbps,
      dailyStorageKb,
      yearlyStorageKb,
      retentionStorageKb,
      replicatedStorageKb,
      cacheRamKb,
      appServers,
      dbWriteShards,
      dbReadReplicas,
      cacheNodes,
      readWriteLabel,
    };
  }, [inputs]);

  return (
    <div className="scroll-page">
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="brand-mark">
                <Calculator size={16} />
              </div>
              <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>
                Back-of-the-Envelope Capacity Estimator
              </h1>
            </div>
            <p style={{ color: 'var(--text-muted)', marginTop: 6, maxWidth: 720, fontSize: 13.5 }}>
              Translate product scale into QPS, bandwidth, storage, cache memory, and node counts
              with transparent engineering formulas.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setInputs(DEFAULT_INPUTS)}
          >
            <RotateCcw size={14} />
            Reset Defaults
          </button>
        </div>

        {/* Presets */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>
            Scale Presets:
          </span>
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setInputs(preset.inputs)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Main 2-column grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: 18,
            alignItems: 'start',
          }}
        >
          {/* Left: Controls */}
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Workload Parameters</h2>
              <span className="pill pill-cyan">Inputs</span>
            </div>

            {/* DAU */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <label htmlFor="est-dau" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Daily Active Users (DAU)
                </label>
                <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  {formatNumber(inputs.dau)}
                </span>
              </div>
              <input
                id="est-dau"
                type="number"
                min={100}
                step={10000}
                className="field-input mono"
                value={inputs.dau}
                onChange={(e) => updateField('dau', Number(e.target.value))}
              />
            </div>

            {/* Requests / day */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <label htmlFor="est-rpd" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Avg Requests / User / Day
                </label>
                <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  {inputs.requestsPerDay} req/day
                </span>
              </div>
              <input
                id="est-rpd"
                type="range"
                min={1}
                max={200}
                value={Math.min(200, inputs.requestsPerDay)}
                onChange={(e) => updateField('requestsPerDay', Number(e.target.value))}
              />
              <input
                type="number"
                min={1}
                className="field-input mono"
                value={inputs.requestsPerDay}
                onChange={(e) => updateField('requestsPerDay', Number(e.target.value))}
                aria-label="Average requests per user per day"
              />
            </div>

            {/* Peak Multiplier */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <label htmlFor="est-peak" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Peak Traffic Multiplier
                </label>
                <span className="mono" style={{ color: 'var(--accent-amber)', fontWeight: 600 }}>
                  {inputs.peakMultiplier}x avg
                </span>
              </div>
              <input
                id="est-peak"
                type="range"
                min={1}
                max={15}
                step={0.5}
                value={Math.min(15, inputs.peakMultiplier)}
                onChange={(e) => updateField('peakMultiplier', Number(e.target.value))}
              />
            </div>

            {/* Read : Write Ratio */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <label htmlFor="est-rw" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Read : Write Ratio ({metrics.readWriteLabel})
                </label>
                <span className="mono" style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
                  {inputs.readPercent}% R / {100 - inputs.readPercent}% W
                </span>
              </div>
              <input
                id="est-rw"
                type="range"
                min={10}
                max={99}
                value={inputs.readPercent}
                onChange={(e) => updateField('readPercent', Number(e.target.value))}
              />
            </div>

            {/* Payload KB & Retention */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  htmlFor="est-payload"
                  style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}
                >
                  Avg Payload (KB)
                </label>
                <input
                  id="est-payload"
                  type="number"
                  min={0.1}
                  step={0.5}
                  className="field-input mono"
                  value={inputs.payloadKb}
                  onChange={(e) => updateField('payloadKb', Number(e.target.value))}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label
                  htmlFor="est-retention"
                  style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}
                >
                  Retention (Years)
                </label>
                <input
                  id="est-retention"
                  type="number"
                  min={1}
                  max={50}
                  className="field-input mono"
                  value={inputs.retentionYears}
                  onChange={(e) => updateField('retentionYears', Number(e.target.value))}
                />
              </div>
            </div>

            {/* Hot working set */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <label htmlFor="est-hot" style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                  Cache Working Set (80/20 Rule)
                </label>
                <span className="mono" style={{ color: 'var(--accent-violet)', fontWeight: 600 }}>
                  {inputs.hotSetPercent}%
                </span>
              </div>
              <input
                id="est-hot"
                type="range"
                min={5}
                max={50}
                value={inputs.hotSetPercent}
                onChange={(e) => updateField('hotSetPercent', Number(e.target.value))}
              />
            </div>
          </section>

          {/* Right: Computed Outputs & Formulas */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Throughput Card */}
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Activity size={16} style={{ color: 'var(--accent-cyan)' }} />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>Throughput (QPS)</h2>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Daily Requests</div>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>
                    {formatNumber(metrics.dailyRequests)}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 4 }}>
                    DAU × {inputs.requestsPerDay} req/day
                  </div>
                </div>

                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Average QPS</div>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 2, color: 'var(--accent-cyan)' }}>
                    {formatNumber(metrics.avgQps)}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 4 }}>
                    Daily Req / 86,400s
                  </div>
                </div>

                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Peak QPS</div>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 2, color: 'var(--accent-amber)' }}>
                    {formatNumber(metrics.peakQps)}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 4 }}>
                    Avg QPS × {inputs.peakMultiplier}x
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                }}
              >
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Peak Read QPS: </span>
                  <span className="mono" style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>
                    {formatNumber(metrics.peakReadQps)}
                  </span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Peak Write QPS: </span>
                  <span className="mono" style={{ color: 'var(--accent-violet)', fontWeight: 600 }}>
                    {formatNumber(metrics.peakWriteQps)}
                  </span>
                </div>
              </div>
            </section>

            {/* Storage & Bandwidth */}
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <HardDrive size={16} style={{ color: 'var(--accent-emerald)' }} />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>Storage, Bandwidth &amp; Cache RAM</h2>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Daily Write Storage</div>
                  <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
                    {formatBytesFromKb(metrics.dailyStorageKb)}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 4 }}>
                    Writes/day × {inputs.payloadKb} KB
                  </div>
                </div>

                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {inputs.retentionYears}-Yr Storage (3× Rep)
                  </div>
                  <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 2, color: 'var(--accent-emerald)' }}>
                    {formatBytesFromKb(metrics.replicatedStorageKb)}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 4 }}>
                    Raw: {formatBytesFromKb(metrics.retentionStorageKb)}
                  </div>
                </div>

                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Cache RAM ({inputs.hotSetPercent}%)</div>
                  <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 2, color: 'var(--accent-amber)' }}>
                    {formatBytesFromKb(metrics.cacheRamKb)}
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 4 }}>
                    Hot working set in Redis
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 16,
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Network size={14} style={{ color: 'var(--accent-cyan)' }} />
                  <span style={{ color: 'var(--text-muted)' }}>Peak Egress:</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {formatBandwidthFromKbps(metrics.peakEgressKbps)}
                  </span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Peak Ingress: </span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {formatBandwidthFromKbps(metrics.peakIngressKbps)}
                  </span>
                </div>
              </div>
            </section>

            {/* Estimated Node Counts */}
            <section className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Cpu size={16} style={{ color: 'var(--accent-violet)' }} />
                  <h2 style={{ fontSize: 15, fontWeight: 600 }}>Estimated Node Footprint</h2>
                </div>
                <span className="pill">Includes 30% headroom</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                    <Layers size={12} /> App Servers
                  </div>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                    {metrics.appServers}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 2 }}>
                    @ ~1.5K RPS / node
                  </div>
                </div>

                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                    <Zap size={12} /> Redis Nodes
                  </div>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                    {metrics.cacheNodes}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 2 }}>
                    64 GB / 50K RPS each
                  </div>
                </div>

                <div className="card-elevated" style={{ padding: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                    <Database size={12} /> DB Shards / Replicas
                  </div>
                  <div className="mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
                    {metrics.dbWriteShards}W / {metrics.dbReadReplicas}R
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-dim)', marginTop: 2 }}>
                    1.2K W / 3.5K R RPS
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
