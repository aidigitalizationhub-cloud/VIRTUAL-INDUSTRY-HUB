import { Button } from './Button';

export const AsyncState = ({ title, message, error = false, retry }: { title: string; message?: string; error?: boolean; retry?: () => void }) => (
  <section role={error ? 'alert' : 'status'} className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
    <h2 className="text-lg font-semibold text-ug-navy">{title}</h2>
    {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
    {retry && <Button variant="secondary" onClick={retry} className="mt-4">Try again</Button>}
  </section>
);
