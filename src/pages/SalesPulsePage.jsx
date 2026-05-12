import '../salespulse.css';
import { useRef, useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { formatINRCompact, formatPct } from '../utils/formatters';
import UploadSection from '../components/sp/UploadSection';
import DashboardSectionNav from '../components/sp/DashboardSectionNav';
import TargetAchievementChart from '../components/sp/TargetAchievementChart';
import CollectionAchievement from '../components/sp/CollectionAchievement';
import GPDrivers from '../components/sp/GPDrivers';
import PaymentCollections from '../components/sp/PaymentCollections';
import { Upload, X, ArrowUpDown, ChevronUp, BarChart2, TrendingUp, Users, TrendingDown, ArrowLeft, Activity, Filter } from 'lucide-react';

function SalesPulseNavbar({ onUploadNew, activeView, setActiveView }) {
  return (
    <header className="sp-navbar-modern">
      <div className="sp-navbar-container">
        <div className="sp-navbar-brand-area" style={{ gap: '16px' }}>
          <div className="sp-navbar-logo-mark">
            <BarChart2 size={20} />
          </div>
          <div className="sp-navbar-brand-text-group">
            <span className="sp-navbar-brand-name">MEGAMP</span>
            <span className="sp-navbar-brand-sub">SalesPulse</span>
          </div>
          {activeView !== 'landing' && (
            <button type="button" className="sp-navbar-back-btn" onClick={() => setActiveView('landing')}>
              <ArrowLeft size={14} /> Back to Modules
            </button>
          )}
        </div>
        <div className="sp-navbar-actions" style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
          <button type="button" className="sp-navbar-tv-btn" onClick={() => window.open('http://localhost:8080/tv_dashboard.html', '_blank')} style={{ background: 'rgba(255, 107, 0, 0.1)', color: '#ff6b00', border: '1px solid rgba(255, 107, 0, 0.3)', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Activity size={14} />
            <span>TV Mode</span>
          </button>
          <button type="button" className="sp-navbar-upload-btn" onClick={onUploadNew}>
            <Upload size={16} />
            <span>Upload Data</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function SectionFilter({ activeView, globalFilters, setGlobalFilters, uniqueKams, uniqueCustomers, dateRange, setDateRange }) {
  const hasAnyFilter = globalFilters.kam !== 'All' || globalFilters.customer !== 'All' || dateRange.start || dateRange.end;

  const clearAll = () => {
    setGlobalFilters({ kam: 'All', customer: 'All' });
    setDateRange({ start: null, end: null });
  };

  const showKamFilter = activeView === 'quantity' || activeView === 'payments' || activeView === 'gp';
  const showCustomerFilter = activeView === 'payments' || activeView === 'gp';

  return (
    <div className="sp-filter-bar-v2">
      <div className="sp-filter-bar-left">
        <span className="sp-filter-bar-icon"><Filter size={15} /></span>
        <span className="sp-filter-bar-label">Filters</span>
      </div>

      <div className="sp-filter-bar-controls">
        {/* Date Range - Available everywhere */}
        <div className="sp-filter-chip sp-filter-chip--date">
          <label className="sp-filter-chip-label">📅 From</label>
          <input
            type="date"
            className="sp-filter-chip-date"
            value={dateRange.start || ''}
            onChange={(e) => setDateRange(r => ({ ...r, start: e.target.value || null }))}
          />
        </div>
        <div className="sp-filter-chip sp-filter-chip--date">
          <label className="sp-filter-chip-label">📅 To</label>
          <input
            type="date"
            className="sp-filter-chip-date"
            value={dateRange.end || ''}
            onChange={(e) => setDateRange(r => ({ ...r, end: e.target.value || null }))}
          />
        </div>

        {/* Dynamic KAM Filter */}
        {showKamFilter && (
          <div className="sp-filter-chip">
            <label className="sp-filter-chip-label"><Users size={13} /> KAM Target</label>
            <select
              className="sp-filter-chip-select"
              value={globalFilters.kam}
              onChange={(e) => setGlobalFilters(prev => ({ ...prev, kam: e.target.value, customer: 'All' }))}
            >
              <option value="All">All KAMs</option>
              {uniqueKams.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
        )}

        {/* Dynamic Customer Filter */}
        {showCustomerFilter && (
          <div className="sp-filter-chip">
            <label className="sp-filter-chip-label">👤 Customer</label>
            <select
              className="sp-filter-chip-select"
              value={globalFilters.customer}
              onChange={(e) => setGlobalFilters(prev => ({ ...prev, customer: e.target.value }))}
            >
              <option value="All">All Customers</option>
              {uniqueCustomers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}
      </div>

      {hasAnyFilter && (
        <button className="sp-filter-clear-all" onClick={clearAll} title="Clear all filters">
          <X size={14} /> Clear
        </button>
      )}
    </div>
  );
}

function LandingMenu({ onSelectView }) {
  return (
    <div className="sp-landing-menu">
      <h2 className="sp-landing-title">Select Dashboard Module</h2>
      <div className="sp-landing-grid">
        <div className="sp-landing-card" onClick={() => onSelectView('quantity')}>
          <BarChart2 size={40} className="sp-landing-icon" />
          <h3>Target & Quantity</h3>
          <p>Analyze overall targets and achievements for battery quantities.</p>
        </div>
        <div className="sp-landing-card" onClick={() => onSelectView('gp')}>
          <Activity size={40} className="sp-landing-icon" />
          <h3>GP Drivers</h3>
          <p>Analyze Gross Profit per battery against established benchmarks.</p>
        </div>
        <div className="sp-landing-card" onClick={() => onSelectView('payments')}>
          <TrendingUp size={40} className="sp-landing-icon" />
          <h3>Payments & Receivables</h3>
          <p>View KAM-wise payment collections and track customer-level receivables.</p>
        </div>
      </div>
    </div>
  );
}

export default function SalesPulsePage() {
  const {
    loaded, resetData, filteredRows, summaryStats,
    kamTargetAchieved, uniqueKams, uniqueCustomers,
    dateRange, setDateRange, globalFilters, setGlobalFilters,
  } = useData();
  const mainRef = useRef(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeView, setActiveView] = useState('landing');

  const handleUploadNew = () => {
    setActiveView('landing');
    resetData();
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view && ['quantity', 'gp', 'payments'].includes(view)) {
      setActiveView(view);
    }
  }, []);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const onScroll = () => setShowScrollTop(el.scrollTop > 420);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [loaded]);

  const isKiosk = new URLSearchParams(window.location.search).get('kiosk') === 'true';

  if (!loaded) return <UploadSection />;

  return (
    <div className={`sp-app ${isKiosk ? 'sp-kiosk-mode' : ''}`}>
      {!isKiosk && activeView !== 'landing' && <DashboardSectionNav />}
      <div className="sp-main-wrapper">
        {!isKiosk && <SalesPulseNavbar onUploadNew={handleUploadNew} activeView={activeView} setActiveView={setActiveView} />}
        <main ref={mainRef} className="sp-main" style={isKiosk ? { padding: 0, overflow: 'hidden' } : {}}>
          
          {activeView === 'landing' ? (
            <LandingMenu onSelectView={setActiveView} />
          ) : (
            <>
              {/* Dynamic Filters for Active View */}
              {!isKiosk && (
                <div className="sp-section-with-filters">
                  <SectionFilter
                    activeView={activeView}
                    globalFilters={globalFilters}
                    setGlobalFilters={setGlobalFilters}
                    uniqueKams={uniqueKams}
                    uniqueCustomers={uniqueCustomers}
                    dateRange={dateRange}
                    setDateRange={setDateRange}
                  />
                </div>
              )}

              {/* Conditionally Render Sections */}
              <div className={isKiosk ? 'sp-kiosk-content' : ''}>
                {activeView === 'quantity' && (
                  <TargetAchievementChart />
                )}

                {activeView === 'gp' && (
                  <GPDrivers />
                )}

                {activeView === 'payments' && (
                  <>
                    <PaymentCollections />
                    <CollectionAchievement />
                  </>
                )}
              </div>
            </>
          )}

          {!isKiosk && (
            <footer className="sp-footer">
              <span>© 2026 MEGAMP Enterprises. All rights reserved.</span>
              <span>SalesPulse Dashboard</span>
            </footer>
          )}
        </main>
      </div>

      {showScrollTop && activeView !== 'landing' && (
        <button
          type="button"
          className="sp-scroll-top"
          onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
        >
          <ChevronUp size={22} />
        </button>
      )}
    </div>
  );
}
