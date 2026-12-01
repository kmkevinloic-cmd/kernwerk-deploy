import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Cpu, Package, Rocket, Users, LogOut, Layers } from 'lucide-react';
import { clsx } from 'clsx';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/devices', icon: Cpu, label: 'Devices' },
  { to: '/groups', icon: Layers, label: 'Groups' },
  { to: '/artifacts', icon: Package, label: 'Artifacts' },
  { to: '/deployments', icon: Rocket, label: 'Deployments' },
  { to: '/team', icon: Users, label: 'Team' },
];

export function AppShell() {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem('kw_token');
    navigate('/login');
  }

  return (
    <div className="flex h-screen bg-stone-950 text-stone-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 flex flex-col border-r border-stone-800 bg-stone-950">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-stone-800">
          <div className="flex items-center gap-2.5">
            {/* Copper K mark */}
            <span
              className="w-7 h-7 rounded flex items-center justify-center text-xs font-bold"
              style={{ background: '#1a1a1a', color: '#C4711A', border: '1px solid #C4711A44' }}
            >
              4K
            </span>
            <div>
              <div className="text-sm font-semibold text-stone-100 leading-none">Kernwerk</div>
              <div className="text-[10px] text-stone-500 leading-none mt-0.5">Deploy</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-stone-800 text-stone-100'
                    : 'text-stone-400 hover:text-stone-100 hover:bg-stone-900',
                )
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-3 py-4 border-t border-stone-800">
          <button
            onClick={logout}
            className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-stone-400 hover:text-stone-100 hover:bg-stone-900 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
