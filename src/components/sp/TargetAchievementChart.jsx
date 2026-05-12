import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList, ReferenceLine } from 'recharts';
import { formatPct, formatNum } from '../../utils/formatters';
import { ArrowUpDown } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="sp-tooltip">
      <p className="sp-tooltip-label">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} style={{ color: entry.color || entry.fill, margin: '4px 0 0', fontWeight: 500 }}>
          {entry.name}: {entry.dataKey === 'pct' ? formatPct(entry.value) : `${formatNum(entry.value)} units`}
        </p>
      ))}
    </div>
  );
};

const TopLabel = ({ x, y, width, value, isCurrency }) => (
  <text
    x={x + width / 2}
    y={y - 8}
    fill="var(--text-muted)"
    textAnchor="middle"
    fontSize={11}
    fontWeight={700}
    fontFamily="var(--font-mono)"
  >
    {isCurrency ? formatNum(value) : formatNum(value)}
  </text>
);

export default function TargetAchievementChart() {
  const { kamTargetAchieved, missingColumns } = useData();
  const [sortBy, setSortBy] = useState('kam');
  const [displayMetric, setDisplayMetric] = useState('both'); // 'both', 'target', 'achieved'

  if (missingColumns.includes('kam') || kamTargetAchieved.length === 0) {
    return (
      <section id="s-target-achievement" className="sp-section sp-section--panel">
        <header className="sp-section-head">
          <h2 className="sp-section-title">Quantity Target vs Achievement</h2>
        </header>
        <div className="sp-warning-banner">⚠ KAM, Target or Achieved data is missing. Please verify the upload sheet before proceeding.</div>
        <div className="sp-empty-state">Dashboard requires target/achievement columns to render this chart.</div>
      </section>
    );
  }

  const sorted = [...kamTargetAchieved].sort((a, b) =>
    sortBy === 'pct' ? b.pct - a.pct : a.kam.localeCompare(b.kam)
  );

  const overallTarget = sorted.reduce((sum, row) => sum + row.target, 0);
  const overallAchieved = sorted.reduce((sum, row) => sum + row.achieved, 0);
  const overallPct = overallTarget > 0 ? (overallAchieved / overallTarget) * 100 : 0;

  const chartData = sorted.map(k => ({
    ...k,
    pct: parseFloat(k.pct.toFixed(1)),
  }));

  const chartHeight = Math.max(380, chartData.length * 70);

  return (
    <section id="s-target-achievement" className="sp-section sp-section--panel">
      <header className="sp-section-head">
        <h2 className="sp-section-title">Quantity Target vs Achievement</h2>
        <p className="sp-section-sub sp-section-sub--tight">Compare KAM unit targets and actual achievement in a grouped vertical bar format.</p>
      </header>

      {/* KPI Summary Row */}
      <div className="sp-fin-grid" style={{ marginBottom: '24px' }}>
        <div className="sp-card sp-card--chart">
          <div className="sp-fin-kpi">
            <p className="sp-kpi-label">Overall Quantity Target (Units)</p>
            <p className="sp-kpi-value">{formatNum(overallTarget)}</p>
          </div>
        </div>
        <div className="sp-card sp-card--chart">
          <div className="sp-fin-kpi">
            <p className="sp-kpi-label">Overall Achievement</p>
            <p className="sp-kpi-value" style={{ color: 'var(--status-green)' }}>{formatNum(overallAchieved)}</p>
            <span
              className={`sp-pct-badge ${overallPct >= 100 ? 'sp-pct-badge--green' : overallPct >= 75 ? 'sp-pct-badge--orange' : 'sp-pct-badge--red'}`}
              style={{ marginTop: '8px' }}
            >
              {formatPct(overallPct)} Achieved
            </span>
          </div>
        </div>
      </div>

      <div className="sp-controls" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Show:</span>
          <button className={`sp-sort-btn ${displayMetric === 'both' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayMetric('both')}>Both</button>
          <button className={`sp-sort-btn ${displayMetric === 'target' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayMetric('target')}>Target Only</button>
          <button className={`sp-sort-btn ${displayMetric === 'achieved' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayMetric('achieved')}>Achievement Only</button>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`sp-sort-btn ${sortBy === 'kam' ? 'sp-sort-btn--active' : ''}`} onClick={() => setSortBy('kam')}>
            <ArrowUpDown size={14} /> Sort Name
          </button>
          <button className={`sp-sort-btn ${sortBy === 'pct' ? 'sp-sort-btn--active' : ''}`} onClick={() => setSortBy('pct')}>
            <ArrowUpDown size={14} /> Sort Achievement
          </button>
        </div>
      </div>

      <div className="sp-card sp-card--chart">
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart
            data={chartData}
            margin={{ top: 48, right: 32, left: 0, bottom: 48 }}
            barGap={4}
            barCategoryGap="30%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" vertical={false} />
            <XAxis
              dataKey="kam"
              tick={{ fontSize: 13, fill: 'var(--text-muted)', fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              angle={-20}
              textAnchor="end"
              dy={8}
              interval={0}
            />
            <YAxis
              tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={v => formatNum(v)}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--accent-soft)' }} />
            <Legend verticalAlign="top" height={36} />
            {(displayMetric === 'both' || displayMetric === 'target') && (
              <Bar dataKey="target" name="Target" fill="#3b82f6" barSize={22} radius={[6, 6, 0, 0]}>
                <LabelList dataKey="target" position="top" content={<TopLabel isCurrency={false} />} />
              </Bar>
            )}
            {(displayMetric === 'both' || displayMetric === 'achieved') && (
              <Bar dataKey="achieved" name="Achieved" fill="var(--status-green)" barSize={22} radius={[6, 6, 0, 0]}>
                <LabelList dataKey="achieved" position="top" content={<TopLabel isCurrency={false} />} />
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <h3 className="sp-subsection-title" style={{ marginTop: '32px', marginBottom: '16px', color: 'var(--text-main)' }}>
        Customers Below Target
      </h3>
      <div className="ca-grid">
        {sorted.map(kp => {
          const unachievedCustomers = (kp.customers || [])
            .filter(c => c.achieved < c.target && c.target > 0)
            .sort((a, b) => (b.target - b.achieved) - (a.target - a.achieved));
          
          if (unachievedCustomers.length === 0) return null;

          return (
            <div key={kp.kam} className="ca-card">
              <div className="ca-kam-header">
                <span className="ca-kam-name">{kp.kam}</span>
                <span className="ca-pct-badge" style={{ background: kp.pct >= 100 ? 'var(--status-green)' : kp.pct >= 75 ? 'var(--accent-orange)' : 'var(--status-red)' }}>
                  {formatPct(kp.pct)} Overall
                </span>
              </div>
              <div className="ca-divider" />
              <div className="ca-customer-lists">
                <div className="ca-customer-group">
                  <span className="ca-customer-group-label ca-customer-group-label--red">
                    ⚠️ Below Target ({unachievedCustomers.length})
                  </span>
                  <ul className="ca-customer-list ca-customer-list--red">
                    {unachievedCustomers.map(c => (
                      <li key={c.name} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '60%' }} title={c.name}>{c.name}</span>
                        <span style={{ fontSize: '11px', opacity: 0.8 }}>{formatNum(c.achieved)} / {formatNum(c.target)} units</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </section>
  );
}
