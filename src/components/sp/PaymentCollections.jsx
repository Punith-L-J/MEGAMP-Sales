import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts';
import { formatINRCompact, formatPct } from '../../utils/formatters';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="sp-tooltip">
      <p className="sp-tooltip-label">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill, margin: '4px 0 0', fontWeight: 500 }}>
          {p.name}: {formatINRCompact(p.value)}
        </p>
      ))}
    </div>
  );
};

const TopLabel = ({ x, y, width, value }) => {
  if (!value || value <= 0) return null;
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      fill="var(--text-muted)"
      textAnchor="middle"
      fontSize={11}
      fontWeight={700}
      fontFamily="var(--font-mono)"
    >
      {formatINRCompact(value)}
    </text>
  );
};

export default function PaymentCollections() {
  const { kamPayments, missingColumns } = useData();
  const [displayMetric, setDisplayMetric] = useState('both'); // 'both', 'achieved', 'pending'

  if (missingColumns.includes('paymentReceived') && kamPayments.length === 0) {
    return (
      <section id="s-collections" className="sp-section sp-section--panel">
        <header className="sp-section-head">
          <h2 className="sp-section-title">Payment Collections Suite</h2>
        </header>
        <div className="sp-empty-state">No data available for Payment Collections</div>
      </section>
    );
  }

  let target = 0;
  let achieved = 0;

  kamPayments.forEach(d => {
    target += d.billed;
    achieved += d.received;
  });

  const pctAchieved = target > 0 ? (achieved / target) * 100 : 0;

  const chartData = kamPayments.map(k => ({
    name: k.kam,
    Achieved: k.received,
    'Yet to Collect': k.yetToAchieve,
  }));

  const chartHeight = Math.max(380, chartData.length * 70);

  return (
    <section id="s-collections" className="sp-section sp-section--panel">
      <header className="sp-section-head">
        <h2 className="sp-section-title">Payment Collections Suite</h2>
        <p className="sp-section-sub sp-section-sub--tight">KAM-wise collection status — achieved vs. yet to collect.</p>
      </header>

      {/* KPI Summary Row */}
      <div className="sp-fin-grid" style={{ marginBottom: '24px' }}>
        <div className="sp-card sp-card--chart">
          <div className="sp-fin-kpi">
            <p className="sp-kpi-label">Collection Target (Total Billed)</p>
            <p className="sp-kpi-value">{formatINRCompact(target)}</p>
          </div>
        </div>
        <div className="sp-card sp-card--chart">
          <div className="sp-fin-kpi">
            <p className="sp-kpi-label">Collection Achievement</p>
            <p className="sp-kpi-value" style={{ color: 'var(--status-green)' }}>{formatINRCompact(achieved)}</p>
            <span
              className={`sp-pct-badge ${pctAchieved >= 80 ? 'sp-pct-badge--green' : 'sp-pct-badge--red'}`}
              style={{ marginTop: '8px' }}
            >
              {formatPct(pctAchieved)} Achieved
            </span>
          </div>
        </div>
      </div>

      <div className="sp-controls" style={{ display: 'flex', justifyContent: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Show Status:</span>
          <button className={`sp-sort-btn ${displayMetric === 'both' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayMetric('both')}>Both</button>
          <button className={`sp-sort-btn ${displayMetric === 'achieved' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayMetric('achieved')}>Achieved Only</button>
          <button className={`sp-sort-btn ${displayMetric === 'pending' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayMetric('pending')}>Yet to Collect Only</button>
        </div>
      </div>

      <div className="sp-card sp-card--chart">
        <h3
          className="sp-subsection-title"
          style={{ marginTop: 0, paddingTop: '16px', paddingLeft: '16px', color: 'var(--text-main)' }}
        >
          Collection Status by KAM
        </h3>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart
            data={chartData}
            margin={{ top: 48, right: 32, left: 0, bottom: 48 }}
            barGap={4}
            barCategoryGap="30%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" vertical={false} />
            <XAxis
              dataKey="name"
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
              tickFormatter={v => formatINRCompact(v)}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--accent-soft)' }} />
            <Legend
              verticalAlign="top"
              height={36}
              wrapperStyle={{ paddingBottom: 10, fontSize: 14, color: 'var(--text-main)', fontWeight: 600 }}
            />
            {(displayMetric === 'both' || displayMetric === 'achieved') && (
              <Bar dataKey="Achieved" fill="var(--status-green)" barSize={22} radius={[6, 6, 0, 0]}>
                <LabelList dataKey="Achieved" position="top" content={<TopLabel />} />
              </Bar>
            )}
            {(displayMetric === 'both' || displayMetric === 'pending') && (
              <Bar dataKey="Yet to Collect" fill="var(--status-red)" barSize={22} radius={[6, 6, 0, 0]}>
                <LabelList dataKey="Yet to Collect" position="top" content={<TopLabel />} />
              </Bar>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
