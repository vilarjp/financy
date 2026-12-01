import { Link, NavLink, Outlet } from 'react-router-dom';
import logoFull from '@/assets/logo-full.svg';
import { Avatar } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/transacoes', label: 'Transações', end: false },
  { to: '/categorias', label: 'Categorias', end: false },
];

export function AppLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-[68px] flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0 flex items-center">
            <img src={logoFull} alt="Financy" className="h-6 w-auto" />
          </Link>

          <nav className="flex items-center gap-6 sm:gap-8">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm transition-colors ${
                    isActive
                      ? 'font-semibold text-brand-base'
                      : 'font-normal text-gray-600 hover:text-gray-800'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Link
            to="/perfil"
            aria-label="Perfil do usuário"
            className="shrink-0 rounded-full hover:opacity-90 transition-opacity"
          >
            <Avatar name={user?.name} size="sm" />
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
