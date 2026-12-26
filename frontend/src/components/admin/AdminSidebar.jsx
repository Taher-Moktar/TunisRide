import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Users,
  Car,
  Calendar,
  Shield,
  AlertTriangle,
  LayoutDashboard,
  ArrowRight,
  Activity,
  ChevronUp,
  ChevronDown,
  MessageSquare,
  Ban
} from 'lucide-react';
import api from '../../utils/axios';

//  SIDEBAR

const NAV_ITEMS = [
  { to: '/admin',                label: 'Tableau de bord',    icon: LayoutDashboard, badgeKey: null },
  { to: '/admin/users',          label: 'Utilisateurs',        icon: Users,           badgeKey: null },
  { to: '/admin/conducteurs',    label: 'Conducteurs',         icon: Car,             badgeKey: 'conducteurs_pending' },
  { to: '/admin/reservations',   label: 'Réservations',        icon: Calendar,        badgeKey: null },
  { to: '/admin/tracking',       label: 'Tracking',            icon: Activity,        badgeKey: null },
  { to: '/admin/signalements',   label: 'Signalements',        icon: AlertTriangle,   badgeKey: 'signalements_pending' },
  { to: '/admin/sos',            label: 'Alertes SOS',         icon: Shield,          badgeKey: 'sos_actifs' },
  { to: '/admin/sanctions',    label: 'Sanctions',    icon: Ban,         badgeKey: 'sanctions_total' },
  { to: '/admin/temoignages',  label: 'Témoignages',  icon: MessageSquare, badgeKey: null },
  { to: '/mes-messages',       label: 'Messages Support', icon: MessageSquare, badgeKey: 'messages_non_lus' },
];

function AdminSidebar() {
  const location = useLocation();
  const [badges, setBadges] = useState({});
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.get('/api/admin/dashboard')
      .then(r => setBadges(r.data))
      .catch(() => {});
  }, []);

  const isActive = (to) =>
    to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(to);

  const currentPage = NAV_ITEMS.find(n => isActive(n.to));

  return (
    <>
      {/* ── Barre mobile (< lg) ── */}
      <div className="lg:hidden bg-[#1A2E4A] px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#00B894] rounded-lg flex items-center justify-center flex-shrink-0">
            <Car className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-white font-bold text-sm">Admin</span>
          {currentPage && (
            <span className="text-[#00B894] text-sm font-medium">/ {currentPage.label}</span>
          )}
        </div>
        <button
          onClick={() => setMobileOpen(v => !v)}
          className="text-gray-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
        >
          {mobileOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </button>
      </div>

      {/* ── Menu mobile déroulant ── */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#1A2E4A] border-t border-white/10 px-3 pb-3 flex flex-col gap-0.5 shadow-lg z-40">
          {NAV_ITEMS.map(({ to, label, icon: Icon, badgeKey }) => {
            const active = isActive(to);
            const count = badgeKey ? (badges[badgeKey] || 0) : 0;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active ? 'bg-[#00B894] text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1">{label}</span>
                {count > 0 && (
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-red-500 text-white'}`}>
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
          <Link to="/" onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-xs text-gray-500 hover:text-gray-300 transition-colors mt-1">
            <ArrowRight className="w-3 h-3" /> Retour au site
          </Link>
        </div>
      )}

    <aside className="w-60 bg-[#1A2E4A] flex-shrink-0 hidden lg:flex flex-col shadow-xl">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#00B894] rounded-lg flex items-center justify-center flex-shrink-0">
            <Car className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-white font-black text-base tracking-wide">TunisRide</p>
            <p className="text-[#00B894] text-xs font-semibold">Administration</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, badgeKey }) => {
          const active  = isActive(to);
          const count   = badgeKey ? (badges[badgeKey] || 0) : 0;
          const hasBadge = count > 0;

          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                active
                  ? 'bg-[#00B894] text-white shadow-md shadow-[#00B894]/30'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-white' : 'text-gray-400 group-hover:text-white'}`} />
              <span className="flex-1">{label}</span>
              {hasBadge && (
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                  active ? 'bg-white/20 text-white' : 'bg-red-500 text-white'
                }`}>
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer sidebar */}
      <div className="px-4 py-4 border-t border-white/10">
        <Link
          to="/"
          className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          <ArrowRight className="w-3 h-3" />
          Retour au site
        </Link>
      </div>
    </aside>
    </>
  );
}

export default AdminSidebar;
