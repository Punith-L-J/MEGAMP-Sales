import {
  LayoutDashboard,
  Target,
  TrendingUp,
  CreditCard,
  Zap,
} from 'lucide-react';

const SECTIONS = [
  { id: 's-top',                  label: 'Overview',            icon: LayoutDashboard },
  { id: 's-target-achievement',   label: 'Target vs Achieved',  icon: Target },
  { id: 's-collection-achievement', label: 'Collection',        icon: TrendingUp },
  { id: 's-gp-drivers',           label: 'GP Drivers',          icon: Zap },
  { id: 's-collections',          label: 'Payment Collections', icon: CreditCard },
];

export default function DashboardSectionNav() {
  return (
    <aside className="sp-sidebar">
      <div className="sp-sidebar-header">
        <div className="sp-sidebar-user">
          <div className="sp-avatar">ME</div>
          <div className="sp-user-info">
            <span className="sp-user-name">MegaMp Admin</span>
            <span className="sp-user-role">SalesPulse Dashboard</span>
          </div>
        </div>
      </div>
      <nav className="sp-sidebar-nav" aria-label="Sidebar navigation">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <a key={s.id} href={`#${s.id}`} className="sp-sidebar-link">
              <Icon size={18} />
              <span>{s.label}</span>
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
