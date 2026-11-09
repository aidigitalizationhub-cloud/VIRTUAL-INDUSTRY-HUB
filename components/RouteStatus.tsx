import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { dashboardPageTitle } from '../lib/dashboardRouting';

const titles: Record<string, string> = {
  projects: 'Research projects', products: 'Products and technologies', news: 'News',
  researcher: 'Researcher portfolio', dashboard: 'Workspace', privacy: 'Privacy',
  terms: 'Terms', 'forgot-password': 'Password recovery', 'reset-password': 'Reset password',
  'verify-email': 'Email verification', admin: 'Administrative portal',
};

export const RouteStatus = () => {
  const location = useLocation();
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const page = location.pathname.split('/')[1];
    document.title = page ? `${page === 'dashboard' ? dashboardPageTitle(location.pathname) : titles[page] || 'Page not found'} | UG Virtual Industry Hub` : 'UG Virtual Industry Hub';
  }, [location.pathname]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update); window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return <div aria-live="polite">{!online && <p className="border-b border-amber-300 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">You appear to be offline. Keep this page open to preserve unsaved work and try again after reconnecting.</p>}</div>;
};
