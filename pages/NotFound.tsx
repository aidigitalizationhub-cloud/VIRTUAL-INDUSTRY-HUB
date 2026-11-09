import { Link } from 'react-router-dom';

const NotFound = () => <section className="mx-auto max-w-xl px-5 py-20 text-center">
  <p className="text-sm font-semibold text-ug-teal">404 — Page not found</p>
  <h1 className="mt-3 text-3xl font-bold text-ug-navy">We couldn’t find that page</h1>
  <p className="mt-4 text-slate-600">The link may have changed. Browse the research pipeline or return to the home page.</p>
  <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/" className="inline-flex min-h-11 items-center rounded-xl bg-ug-navy px-5 text-white">Home</Link><Link to="/projects" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-5 text-ug-navy">Browse projects</Link></div>
</section>;

export default NotFound;
