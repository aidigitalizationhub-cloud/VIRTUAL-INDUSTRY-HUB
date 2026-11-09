import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { authClient } from '../lib/auth-client';

const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setState('error');
      setMessage('This verification link is missing its token.');
      return;
    }

    (async () => {
      try {
        const result = await (authClient as any).verifyEmail({ query: { token } });
        if (result?.error) throw result.error;
        setState('success');
        setMessage('Your email has been verified. You can now sign in.');
      } catch (error: any) {
        setState('error');
        setMessage(error?.message || 'This verification link is invalid or has expired.');
      }
    })();
  }, [searchParams]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {state === 'loading' && <Loader2 className="mx-auto animate-spin text-ug-teal" size={40} />}
        {state === 'success' && <CheckCircle2 className="mx-auto text-emerald-600" size={40} />}
        {state === 'error' && <XCircle className="mx-auto text-red-600" size={40} />}
        <h1 className="mt-5 text-xl font-extrabold text-ug-navy">Email verification</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
        {state !== 'loading' && <Link to="/" className="mt-6 inline-flex rounded-xl bg-ug-navy px-5 py-3 text-xs font-bold text-white">Return to sign in</Link>}
      </section>
    </div>
  );
};

export default VerifyEmail;
