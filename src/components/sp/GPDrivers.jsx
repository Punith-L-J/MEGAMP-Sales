import React from 'react';
import { useData } from '../../context/DataContext';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, LabelList
} from 'recharts';
import { formatINRCompact } from '../../utils/formatters';
import { getVal, toNum } from '../../utils/columnMapper';

// Fixed single-battery benchmark value
const BATTERY_BENCHMARK = 1400;

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  const gpPerBatt = data.gpPerBattery ?? 0;
  const isPositive = gpPerBatt >= BATTERY_BENCHMARK;
  return (
    <div className="sp-tooltip">
      <p className="sp-tooltip-label">{label}</p>
      <p style={{ color: isPositive ? 'var(--status-green)' : 'var(--status-red)', margin: '4px 0 0', fontWeight: 700 }}>
        {isPositive ? '▲ Above Benchmark' : '▼ Below Benchmark'}
      </p>
      <p style={{ color: 'var(--text-main)', margin: '4px 0 0', fontWeight: 600, fontSize: '1.1em' }}>
        GP / Battery: {formatINRCompact(gpPerBatt)}
      </p>
      <p style={{ color: 'var(--text-muted)', margin: '4px 0 0', fontSize: 12 }}>
        Total GP: {formatINRCompact(data.grossProfit)}
      </p>
      <p style={{ color: 'var(--text-muted)', margin: '2px 0 0', fontSize: 12 }}>
        Batteries Sold: {data.totalQuantity}
      </p>
    </div>
  );
};

const ValueLabel = ({ x, y, value }) => {
  const isPositive = value >= BATTERY_BENCHMARK;
  return (
    <text
      x={x}
      y={isPositive ? y - 12 : y + 20}
      fill={isPositive ? 'var(--status-green)' : 'var(--status-red)'}
      textAnchor="middle"
      fontSize={12}
      fontWeight={700}
      fontFamily="var(--font-mono)"
    >
      {formatINRCompact(value)}
    </text>
  );
};

export default function GPDrivers() {
  const { filteredRows, globalFilters, mapping } = useData();
  
  // We always drill down to specific customers. 
  // If a KAM is selected, the filteredRows already only contains that KAM's customers.
  // If 'All' KAMs is selected, it will show all customers across all KAMs.
  const isKamSelected = globalFilters.kam !== 'All';
  const groupKey = 'customerName';

  const profitability = React.useMemo(() => {
    const groups = {};
    filteredRows.forEach(row => {
      const key = getVal(row, mapping, groupKey, 'Unknown');
      const gp = toNum(getVal(row, mapping, 'grossProfit'));
      const qty = toNum(getVal(row, mapping, 'batteries')) || toNum(getVal(row, mapping, 'quantity'));
      
      if (!groups[key]) groups[key] = { name: key, totalGP: 0, totalQuantity: 0 };
      groups[key].totalGP += gp;
      groups[key].totalQuantity += qty;
    });

    return Object.values(groups).map(g => ({
      ...g,
      gpPerBattery: g.totalQuantity > 0 ? (g.totalGP / g.totalQuantity) : 0
    }));
  }, [filteredRows, mapping, groupKey]);

  const visible = profitability.filter(k => k.totalQuantity > 0);

  if (!visible.length) {
    return (
      <section id="s-gp-drivers" className="sp-section sp-section--panel">
        <header className="sp-section-head">
          <h2 className="sp-section-title">GP Drivers by Customer</h2>
        </header>
        <div className="sp-empty-state">No battery quantity data available to identify GP per battery.</div>
      </section>
    );
  }

  const chartData = visible
    .map(row => ({
      ...row,
      gpPerBattery: Math.round(row.gpPerBattery),
      delta: row.gpPerBattery - BATTERY_BENCHMARK,
    }))
    .sort((a, b) => b.gpPerBattery - a.gpPerBattery);

  const pullingUp = chartData.filter(d => d.gpPerBattery >= BATTERY_BENCHMARK);
  const draggingDown = chartData.filter(d => d.gpPerBattery < BATTERY_BENCHMARK);
  const chartHeight = Math.max(400, chartData.length * 72);

  // Custom dot rendering to change color based on benchmark
  const CustomDot = (props) => {
    const { cx, cy, payload } = props;
    const isPositive = payload.gpPerBattery >= BATTERY_BENCHMARK;
    return (
      <circle 
        cx={cx} cy={cy} r={6} 
        fill={isPositive ? 'var(--status-green)' : 'var(--status-red)'} 
        stroke="var(--bg-card)" strokeWidth={2} 
      />
    );
  };

  return (
    <section id="s-gp-drivers" className="sp-section sp-section--panel">
      <header className="sp-section-head">
        <h2 className="sp-section-title">GP Per Battery by Customer</h2>
        <p className="sp-section-sub sp-section-sub--tight">
          Analyzing customer-wise gross profit realized per single battery sold against the ₹1,400 benchmark.
        </p>
      </header>

      {/* Battery Legend */}
      <div className="gp-battery-legend">
        <div className="gp-battery-pill gp-battery-pill--up">
          <span className="gp-battery-dot gp-battery-dot--green" />
          ▲ Above ₹1,400 ({pullingUp.length} Customer{pullingUp.length !== 1 ? 's' : ''})
        </div>
        <div className="gp-battery-center">
          <span className="gp-battery-benchmark-label">⚡ Single Battery Target</span>
          <span className="gp-battery-benchmark-val">₹1,400</span>
        </div>
        <div className="gp-battery-pill gp-battery-pill--down">
          <span className="gp-battery-dot gp-battery-dot--red" />
          ▼ Below ₹1,400 ({draggingDown.length} Customer{draggingDown.length !== 1 ? 's' : ''})
        </div>
      </div>

      <div className="sp-card sp-card--chart">
        <ResponsiveContainer width="100%" height={chartHeight}>
          <LineChart
            data={chartData}
            margin={{ top: 48, right: 32, left: 8, bottom: 48 }}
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
              domain={['auto', 'auto']}
              tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={value => formatINRCompact(value)}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--accent-soft)', strokeWidth: 2 }} />
            <ReferenceLine
              y={BATTERY_BENCHMARK}
              stroke="var(--accent-primary)"
              strokeWidth={2.5}
              strokeDasharray="6 3"
              label={{
                position: 'insideTopRight',
                value: '⚡ Benchmark = ₹1,400',
                fill: 'var(--accent-primary)',
                fontSize: 12,
                fontWeight: 700,
              }}
            />
            <Line 
              type="monotone" 
              dataKey="gpPerBattery" 
              name="GP per Battery" 
              stroke="var(--text-muted)" 
              strokeWidth={3}
              dot={<CustomDot />}
              activeDot={{ r: 8 }}
            >
              <LabelList dataKey="gpPerBattery" content={<ValueLabel />} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* KAM Split Summary */}
      <div className="gp-kam-split">
        <div className="gp-kam-split-col gp-kam-split-col--up">
          <h4 className="gp-kam-split-title">▲ Above Benchmark</h4>
          {pullingUp.map(k => (
            <div key={k.kam} className="gp-kam-split-row">
              <span className="gp-kam-split-name">{k.kam}</span>
              <span className="gp-kam-split-val gp-kam-split-val--green">{formatINRCompact(k.gpPerBattery)} / batt</span>
            </div>
          ))}
          {pullingUp.length === 0 && <p className="gp-kam-split-empty">None above ₹1,400</p>}
        </div>
        <div className="gp-kam-split-divider" />
        <div className="gp-kam-split-col gp-kam-split-col--down">
          <h4 className="gp-kam-split-title">▼ Below Benchmark</h4>
          {draggingDown.map(k => (
            <div key={k.kam} className="gp-kam-split-row">
              <span className="gp-kam-split-name">{k.kam}</span>
              <span className="gp-kam-split-val gp-kam-split-val--red">{formatINRCompact(k.gpPerBattery)} / batt</span>
            </div>
          ))}
          {draggingDown.length === 0 && <p className="gp-kam-split-empty">All above ₹1,400 🎉</p>}
        </div>
      </div>
    </section>
  );
}
