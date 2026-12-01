import { useId, useState } from 'react';
import { Mail, Lock, ArrowRight, CheckCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { getAuthUser, signInWithEmail, signOutWithEmail } from '../lib/auth-client';
import { StorageService } from '../services/storageService';
import { useToast } from '../contexts/ToastContext';
import { isAdministrativeRole } from '../lib/dashboardRouting';
import BrandLockup from '../components/BrandLockup';
import { useUiText } from '../hooks/useUiText';

export const AdminLogin: React.FC<{ onAuthenticated: (user: { id: string }) => Promise<void> | void }> = ({ onAuthenticated }) => {
  const { showToast } = useToast();
  const text = useUiText();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result: any = await signInWithEmail(email.trim(), password);
      if (result?.error) throw result.error;
      const authUserId = (await getAuthUser())?.id;
      if (!authUserId) throw new Error("Could not resolve authorization token.");

      // Check user role in profiles
      const profile = await StorageService.getCurrentProfile();
      const profileError = null;

      if (profileError || !profile) {
        throw new Error("Could not retrieve administrative profile.");
      }

       if (!isAdministrativeRole(profile.role)) {
        // Log out immediately to prevent illegal session
        await signOutWithEmail();
        throw new Error("Access Denied: Your profile does not possess Administrative clearance.");
      }

      showToast("Administrator Access Granted", "success");
      await onAuthenticated({ id: authUserId });
    } catch (err: any) {
      console.error("Admin Login Error:", err);
      setError(err.message || "Failed to establish administrative privileges.");
      showToast(err.message || "Failed to establish administrative privileges.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-[100dvh] bg-white text-slate-900 lg:grid-cols-2">
      <section aria-labelledby={`${id}-guide-title`} className="relative hidden min-h-[100dvh] overflow-hidden bg-gradient-to-br from-[#21105c] via-[#11142f] to-[#063b3d] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.13]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.2) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        <div className="relative"><BrandLockup showIast className="text-white" /></div>
        <div className="relative my-12 max-w-2xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-teal-200">{text('University of Ghana · IAST')}</p>
          <h1 id={`${id}-guide-title`} className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">{text('Your guide to signing in')}</h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-white/70">{text('Use your authorised institutional account to continue to the administration workspace.')}</p>
          <ol className="mt-10 space-y-6 border-l border-white/20 pl-5">
            {[
              ['01', 'Use your administrative account', 'Sign in with the email address assigned to your staff profile.'],
              ['02', 'Enter your credentials', 'Use your account password. Your email must be verified.'],
              ['03', 'Continue to the workspace', 'Your assigned role determines which administrative areas are available.'],
            ].map(([number, title, body]) => <li key={number} className="relative pl-1"><span className="absolute -left-[2.15rem] top-0 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-[#171832] text-[11px] font-semibold">{number}</span><h2 className="text-sm font-semibold">{text(title)}</h2><p className="mt-1 max-w-md text-xs leading-6 text-white/65">{text(body)}</p></li>)}
          </ol>
        </div>
        <div className="relative flex flex-wrap gap-2 text-xs text-white/75">{['Role-based access', 'Secure sign-in', 'Audited workspace'].map(label => <span key={label} className="rounded-full border border-white/20 bg-white/5 px-3 py-2">{text(label)}</span>)}</div>
        <p className="relative mt-5 text-xs text-white/50">{text('Authorised personnel only. Administrative actions are recorded.')}</p>
      </section>

      <section aria-labelledby={`${id}-login-title`} className="flex min-h-[100dvh] min-w-0 items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden"><BrandLockup compact className="text-ug-navy" /></div>
          <div className="mb-7 flex items-center gap-3 lg:mb-8">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm"><img src="/logo.svg" alt="University of Ghana crest" className="h-8 w-9 object-contain" /></span>
            <div className="min-w-0"><p className="text-sm font-semibold text-slate-900">{text('University of Ghana · IAST')}</p><p className="mt-0.5 text-xs text-slate-500">{text('Sign in to continue')}</p></div>
          </div>
          <h1 id={`${id}-login-title`} className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{text('Administrative sign in')}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{text('Sign in with your authorised administrator account.')}</p>
          <form onSubmit={handleAdminAuth} className="mt-7 space-y-5" aria-busy={loading}>
            {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-800">{error}</div>}
            <div className="space-y-2"><label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">{text('Administrative Email')}</label><div className="relative"><Mail size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input id="admin-email" required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@ug.edu.gh" className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-ug-teal focus:outline-none focus:ring-2 focus:ring-ug-teal/20 sm:text-sm" /></div></div>
            <div className="space-y-2"><label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">{text('Password')}</label><div className="relative"><Lock size={17} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input id="admin-password" required type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder={text('Enter your password')} className="min-h-12 w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-12 text-base text-slate-900 placeholder:text-slate-400 focus:border-ug-teal focus:outline-none focus:ring-2 focus:ring-ug-teal/20 sm:text-sm" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={text(showPassword ? 'Hide password' : 'Show password')} className="absolute right-1 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-50"><span className="sr-only">{text(showPassword ? 'Hide password' : 'Show password')}</span>{showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}</button></div></div>
            <button type="submit" disabled={loading} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-ug-navy px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-ug-teal disabled:cursor-wait disabled:opacity-60">{loading ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : null}{text(loading ? 'Verifying identity…' : 'Verify Credentials & Enter Panel')} {!loading && <ArrowRight size={17} aria-hidden="true" />}</button>
          </form>
          <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">{text('Authorised personnel only. Sign-in attempts and administrative actions are recorded.')}</p>
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500"><CheckCircle size={15} className="text-ug-teal" aria-hidden="true" />{text('Secure, role-based access')}</div>
        </div>
      </section>
    </main>
  );
};

export default AdminLogin;
