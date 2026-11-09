
import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { useDialogFocus } from './hooks/useDialogFocus';
import { createHashRouter, RouterProvider, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AIAssistant from './components/AIAssistant';
import AuthModal from './components/AuthModal';
import { UserRole, User } from './types';
import { X, BellRing, LogOut } from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { authClient } from './lib/auth-client';
import { getAuthUser } from './lib/auth-client';
import { StorageService } from './services/storageService';
import { useSystemTheme } from './hooks/useSystemTheme';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { isAdministrativeRole } from './lib/dashboardRouting';
import i18n, { isLanguageLoaded, loadLanguageAsync, languageCode } from './src/i18n';
import AppErrorBoundary from './components/AppErrorBoundary';
import { RouteStatus } from './components/RouteStatus';
import { messagesWorkspacePath } from './lib/workspaceLinks';

const Home = lazy(() => import('./pages/Home'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const ResearcherPortfolio = lazy(() => import('./pages/ResearcherPortfolio'));
const Dashboards = lazy(() => import('./pages/Dashboards'));
const Onboarding = lazy(() => import('./pages/Onboarding').then((module) => ({ default: module.Onboarding })));
const Products = lazy(() => import('./pages/Products'));
const News = lazy(() => import('./pages/News'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminLogin = lazy(() => import('./pages/AdminLogin').then((module) => ({ default: module.AdminLogin })));

const RouteFallback = () => (
  <div className="min-h-[50vh] flex items-center justify-center text-[11px] font-semibold tracking-[0.2em] text-ug-teal uppercase">
    Loading workspace...
  </div>
);

const LanguageGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(() => isLanguageLoaded(i18n.language));

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        await loadLanguageAsync(languageCode(i18n.language));
      } finally {
        if (mounted) setReady(true);
      }
    };
    void load();
    return () => { mounted = false; };
  }, []);

  if (!ready) return <RouteFallback />;
  return <>{children}</>;
};

// Protected Route Component
const ProtectedRoute: React.FC<{ 
  isAuthenticated: boolean | null;
  children: React.ReactNode;
  onUnauthorized: () => void;
}> = ({ isAuthenticated, children, onUnauthorized }) => {
  const location = useLocation();

  useEffect(() => {
    if (isAuthenticated === false && location.pathname.startsWith('/dashboard')) {
      onUnauthorized();
    }
  }, [isAuthenticated, location.pathname, onUnauthorized]);

  if (isAuthenticated === null) {
    return <RouteFallback />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const AppContent: React.FC = () => {
  useSystemTheme();
  const { showToast } = useToast();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const logoutDialogRef = useRef<HTMLDivElement>(null);
  const closeLogout = useCallback(() => setShowLogoutConfirm(false), []);
  useDialogFocus(showLogoutConfirm, logoutDialogRef, closeLogout);
  
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    (async () => {
      try {
        const user = await getAuthUser();
        if (user?.id) {
          await loadProfile(user.id);
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        setIsAuthenticated(false);
        setSessionError('Your session could not be loaded. Please try again.');
      }
    })();
  }, []);

  // Periodic unread count check (every 30 seconds or on route change)
  useEffect(() => {
    if (isAuthenticated && userProfile?.id) {
      const fetchCount = async () => {
        const count = await StorageService.getUnreadCount(userProfile.id);
        setUnreadCount(count);
      };
      fetchCount();
      
      // Setup interval for live updates
      const interval = setInterval(fetchCount, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated, userProfile?.id]);

  const loadProfile = async (userId: string) => {
    try {
      const profile = await StorageService.getCurrentProfile();
      if (profile) {
        setUserProfile(profile);
      } else {
        setUserProfile(null);
        setSessionError('Your profile is not ready yet. Please retry or contact the platform administrator.');
      }
    } catch (error) {
      console.error('Profile load failed:', error);
      setUserProfile(null);
      setSessionError('Your profile could not be loaded. Please try again.');
    }
  };

  const handleAuthenticated = async (user: { id: string }) => {
    setIsAuthenticated(null);
    setShowLoginPrompt(false);
    setIsAuthModalOpen(false);
    await loadProfile(user.id);
    setIsAuthenticated(true);
    navigate('/dashboard');
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const executeLogout = async () => {
    setShowLogoutConfirm(false);
    try {
      const result = await authClient.signOut();
      if (result?.error) throw result.error;
    } catch {
      showToast('Sign out did not finish. Please try again.', 'error');
      return;
    }
    setIsAuthenticated(false);
    setUserProfile(null);
    setUnreadCount(0);
    showToast("Session Secured & Terminated", "info");
    navigate('/');
  };

  const handleUserIconClick = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      setIsAuthModalOpen(true);
    }
  };

  const handleUnauthorizedAccess = () => {
    setShowLoginPrompt(true);
    setIsAuthModalOpen(true);
  };

  const handleSelectMessage = (threadId: string) => {
    setSelectedThreadId(threadId);
    navigate(messagesWorkspacePath({ targetId: threadId }));
  };

  const isDashboard = location.pathname.startsWith('/dashboard');
  const isAdminLogin = location.pathname === '/admin/login';
  const isAuthPage = ['/forgot-password', '/reset-password'].includes(location.pathname);
  const hideLayout = isDashboard || isAdminLogin || isAuthPage;

  if (sessionError) return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><section role="alert" className="max-w-md rounded-2xl border bg-white p-6"><h1 className="text-xl font-bold text-ug-navy">Unable to open your workspace</h1><p className="mt-3 text-sm text-slate-600">{sessionError}</p><button onClick={() => window.location.reload()} className="mt-5 min-h-11 rounded-xl bg-ug-navy px-5 text-white">Try again</button></section></main>;

  return (
      <div className="flex flex-col min-h-screen font-sans text-gray-900">
        <a href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById('main-content')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10000] focus:rounded-xl focus:bg-white focus:p-4 focus:text-ug-navy">Skip to main content</a>
        <RouteStatus />
        {!hideLayout && (
          <Navbar 
              isAuthenticated={isAuthenticated === true}
              user={userProfile}
              onUserIconClick={handleUserIconClick}
              onLogout={handleLogout}
              onSelectMessage={handleSelectMessage}
              unreadCount={unreadCount}
          />
        )}
        
        {showLoginPrompt && !isAuthenticated && (
          <div className="bg-ug-warning/90 backdrop-blur-sm text-ug-navy py-3 px-4 flex items-center justify-center gap-3 animate-fade-in shadow-xl relative z-40 border-b border-ug-warning">
            <BellRing size={20} className="shrink-0 animate-bounce" />
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wide">
              Identity Required: Please sign in to access secure researcher tools.
            </span>
            <button 
              onClick={() => setShowLoginPrompt(false)}
              className="ml-4 p-1 hover:bg-black/10 rounded-full transition"
            >
              <X size={16} />
            </button>
          </div>
        )}
        
        <main id="main-content" tabIndex={-1} className="flex-grow">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/researcher/:id" element={<ResearcherPortfolio />} />
              <Route path="/products" element={<Products />} />
              <Route path="/news" element={<News />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/verify-otp" element={<Navigate to="/forgot-password" replace />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
               <Route path="/admin/login" element={<AdminLogin onAuthenticated={handleAuthenticated} />} />
              
              <Route 
                  path="/dashboard/*" 
                  element={
                    <ProtectedRoute 
                      isAuthenticated={isAuthenticated} 
                      onUnauthorized={handleUnauthorizedAccess}
                    >
                      {!isAdministrativeRole(userProfile?.role) && !userProfile?.ai_profile && !localStorage.getItem(`onboarding_skipped_${userProfile?.id}`) ? (
                        <Onboarding 
                          user={userProfile} 
                          onComplete={() => userProfile && loadProfile(userProfile.id)} 
                          onSkip={() => {
                            if (userProfile?.id) {
                              localStorage.setItem(`onboarding_skipped_${userProfile.id}`, 'true');
                              loadProfile(userProfile.id);
                            }
                          }}
                        />
                      ) : (
                        <Dashboards 
                          role={userProfile?.role || UserRole.Researcher} 
                          user={userProfile} 
                          initialThreadId={selectedThreadId}
                          onThreadHandled={() => setSelectedThreadId(null)}
                          onLogout={handleLogout}
                          onProfileUpdate={() => userProfile && loadProfile(userProfile.id)}
                        />
                      )}
                    </ProtectedRoute>
                  } 
              />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>

        <AuthModal 
            isOpen={isAuthModalOpen} 
            onClose={() => setIsAuthModalOpen(false)}
            onAuthenticated={handleAuthenticated}
        />

        <AnimatePresence>
          {showLogoutConfirm && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowLogoutConfirm(false)}
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
              />

              {/* Modal Card */}
              <motion.div
                ref={logoutDialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-labelledby="logout-dialog-title"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: "spring", duration: 0.4 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-xl max-w-sm w-full overflow-hidden text-center relative z-10 p-6 sm:p-8"
              >
                {/* Warning Icon */}
                <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 text-[#ef4444] flex items-center justify-center mb-5 shadow-inner">
                  <LogOut size={28} className="translate-x-0.5" />
                </div>

                {/* Title */}
                <h3 id="logout-dialog-title" className="text-lg font-extrabold text-ug-navy uppercase tracking-wider mb-2">
                  Terminate {userProfile?.role === UserRole.SuperAdmin ? "Admin Session" : "Active Session"}?
                </h3>

                {/* Body message */}
                <p className="text-xs text-gray-500 font-medium leading-relaxed mb-6">
                  Are you sure you want to log out? Any unsaved edits or active curator tasks will be terminated securely.
                </p>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(false)}
                    className="flex-1 py-3 px-4 text-[11px] font-semibold tracking-wider text-gray-500 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition cursor-pointer text-center"
                  >
                    Keep Session
                  </button>
                  <button
                    type="button"
                    onClick={executeLogout}
                    className="flex-1 py-3 px-4 text-[11px] font-semibold tracking-wider text-white bg-[#ef4444] hover:bg-red-600 rounded-xl transition cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-lg shadow-red-500/15"
                  >
                    <span>Secure Sign Out</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {!hideLayout && !isAuthModalOpen && !showLogoutConfirm && <AIAssistant />}
        {!hideLayout && <Footer />}
      </div>
  );
};

const AppShell: React.FC = () => {
  return (
      <MotionConfig reducedMotion="user"><ToastProvider>
        <LanguageGate><AppErrorBoundary><AppContent /></AppErrorBoundary></LanguageGate>
      </ToastProvider></MotionConfig>
  );
};

const App: React.FC = () => {
  const [router] = useState(() => createHashRouter([{ path: '*', element: <AppShell /> }]));
  return <RouterProvider router={router} />;
};

export default App;
