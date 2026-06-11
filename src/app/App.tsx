import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router';
import Logo from './components/Logo';
import Dashboard from './components/Dashboard';
import Employees from './components/Employees';
import TeamGoals from './components/TeamGoals';
import Fmath from './components/Fmath';
import Login from './components/Login';

const navigation = [
  { name: 'Dashboard', path: '/' },
  { name: 'Employees', path: '/employees' },
  { name: 'Fmath', path: '/fmath' },
];

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();
  }, []);

  function checkSession() {
    try {
      const storedUser = localStorage.getItem('footbridge_user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (err) {
      console.error('Session check error:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleSignOut() {
    try {
      localStorage.removeItem('footbridge_user');
      setUser(null);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-white">
        <nav className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-b border-gray-200 z-50">
          <div className="max-w-screen-2xl mx-auto px-8">
            <div className="flex items-center justify-between h-14">
              <div className="flex items-center gap-2">
                <Logo size={28} />
                <span className="text-lg font-semibold tracking-tight">Footbridge Manage</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  {navigation.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      className={({ isActive }) =>
                        `px-4 py-2 text-sm font-medium rounded-full transition-all ${
                          isActive
                            ? 'text-white bg-black'
                            : 'text-gray-700 hover:text-black hover:bg-gray-100'
                        }`
                      }
                    >
                      {item.name}
                    </NavLink>
                  ))}
                </div>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-black hover:bg-gray-100 rounded-full transition-all"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main className="pt-14">
          <Routes>
            <Route path="/" element={<Dashboard />} />
<Route path="/employees" element={<Employees />} />
            <Route path="/goals" element={<TeamGoals />} />
            <Route path="/fmath" element={<Fmath />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
