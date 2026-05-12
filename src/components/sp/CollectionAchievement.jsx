import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { formatINRCompact, formatPct } from '../../utils/formatters';
import { getVal, toNum } from '../../utils/columnMapper';

export default function CollectionAchievement() {
  const { kamPayments, filteredRows, mapping } = useData();
  const [displayStatus, setDisplayStatus] = useState('both'); // 'both', 'collected', 'outstanding'

  if (!kamPayments.length) {
    return (
      <section id="s-collection-achievement" className="sp-section sp-section--panel">
        <header className="sp-section-head">
          <h2 className="sp-section-title">Collection Achievement</h2>
        </header>
        <div className="sp-empty-state">No collection data available.</div>
      </section>
    );
  }

  // Build per-KAM customer map
  const kamCustomerMap = {};
  filteredRows.forEach(row => {
    const kam = getVal(row, mapping, 'kam', 'Unknown');
    const customer = getVal(row, mapping, 'customerName', 'Unknown');
    const received = toNum(getVal(row, mapping, 'paymentReceived'));
    const billed = toNum(getVal(row, mapping, 'salesValue'));
    const rawOutstanding = getVal(row, mapping, 'outstanding');
    const outstanding = rawOutstanding !== null && rawOutstanding !== undefined
      ? toNum(rawOutstanding)
      : Math.max(0, billed - received); // Calculate if not present

    if (!kamCustomerMap[kam]) kamCustomerMap[kam] = {};
    if (!kamCustomerMap[kam][customer]) {
      kamCustomerMap[kam][customer] = { name: customer, received: 0, outstanding: 0, billed: 0 };
    }
    kamCustomerMap[kam][customer].received += received;
    kamCustomerMap[kam][customer].outstanding += outstanding;
    kamCustomerMap[kam][customer].billed += billed;
  });

  return (
    <section id="s-collection-achievement" className="sp-section sp-section--panel">
      <header className="sp-section-head">
        <h2 className="sp-section-title">Collection Achievement</h2>
        <p className="sp-section-sub sp-section-sub--tight">
          KAM-wise payment collection performance.
          <span className="ca-legend-inline">
            <span className="ca-legend-dot ca-legend-dot--green" /> Collected &nbsp;
            <span className="ca-legend-dot ca-legend-dot--red" /> Outstanding
          </span>
        </p>
      </header>

      <div className="sp-controls" style={{ display: 'flex', justifyContent: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>Show Customers:</span>
          <button className={`sp-sort-btn ${displayStatus === 'both' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayStatus('both')}>All</button>
          <button className={`sp-sort-btn ${displayStatus === 'collected' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayStatus('collected')}>Collected Only</button>
          <button className={`sp-sort-btn ${displayStatus === 'outstanding' ? 'sp-sort-btn--active' : ''}`} onClick={() => setDisplayStatus('outstanding')}>Outstanding Only</button>
        </div>
      </div>

      <div className="ca-grid">
        {kamPayments.map((kp) => {
          const pct = kp.pctCollected;
          const isGood = pct >= 80;
          const customers = kamCustomerMap[kp.kam] ? Object.values(kamCustomerMap[kp.kam]) : [];

          // Green = paid something (received > 0)
          // Red = still has outstanding balance
          // A customer can appear in both if partially paid
          const collectedCustomers = customers
            .filter(c => c.received > 0)
            .sort((a, b) => b.received - a.received)
            .map(c => c.name);

          const outstandingCustomers = customers
            .filter(c => c.outstanding > 0)
            .sort((a, b) => b.outstanding - a.outstanding)
            .map(c => c.name);

          const showCollected = displayStatus === 'both' || displayStatus === 'collected';
          const showOutstanding = displayStatus === 'both' || displayStatus === 'outstanding';

          const statusColor = isGood
            ? 'var(--status-green)'
            : pct >= 50
            ? 'var(--accent-orange)'
            : 'var(--status-red)';

          return (
            <div key={kp.kam} className="ca-card">
              {/* KAM Header */}
              <div className="ca-kam-header">
                <span className="ca-kam-name">{kp.kam}</span>
                <span className="ca-pct-badge" style={{ background: statusColor }}>
                  {formatPct(pct)}
                </span>
              </div>

              {/* Amount Row */}
              <div className="ca-amounts-row">
                <div className="ca-amount-block ca-amount-block--collected">
                  <span className="ca-amount-block-val">{formatINRCompact(kp.received)}</span>
                  <span className="ca-amount-block-label">Collected</span>
                </div>
                <div className="ca-amount-divider">vs</div>
                <div className="ca-amount-block ca-amount-block--target">
                  <span className="ca-amount-block-val">{formatINRCompact(kp.billed)}</span>
                  <span className="ca-amount-block-label">Billed</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="ca-progress-wrap">
                <div className="ca-progress-bar">
                  <div
                    className="ca-progress-fill"
                    style={{
                      width: `${Math.min(100, pct)}%`,
                      background: statusColor,
                    }}
                  />
                </div>
              </div>

              {/* Customer Lists */}
              {(collectedCustomers.length > 0 || outstandingCustomers.length > 0) && (
                <>
                  <div className="ca-divider" />
                  <div className="ca-customer-lists">
                    {showCollected && collectedCustomers.length > 0 && (
                      <div className="ca-customer-group">
                        <span className="ca-customer-group-label ca-customer-group-label--green">
                          ✓ Collected ({collectedCustomers.length})
                        </span>
                        <ul className="ca-customer-list ca-customer-list--green">
                          {collectedCustomers.map(c => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {showOutstanding && outstandingCustomers.length > 0 && (
                      <div className="ca-customer-group">
                        <span className="ca-customer-group-label ca-customer-group-label--red">
                          ⏳ Outstanding ({outstandingCustomers.length})
                        </span>
                        <ul className="ca-customer-list ca-customer-list--red">
                          {outstandingCustomers.map(c => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </>
              )}

              {((!showCollected || collectedCustomers.length === 0) && (!showOutstanding || outstandingCustomers.length === 0)) && (
                <p className="ca-no-customers">No matching customers for this filter.</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
