import type { AIProfile } from '../../types';
import { Button } from '../ui/Button';
import { useUiText } from '../../hooks/useUiText';

export const SetupSummary = ({ profile, warning, onComplete }: { profile: AIProfile; warning: string; onComplete: () => void }) => {
  const text = useUiText();
  return <section className="space-y-6">
    <div><h1 className="text-2xl font-bold text-ug-navy">{text('Your profile is ready')}</h1><p className="mt-3 text-sm leading-6 text-slate-600">{profile.semantic_summary}</p></div>
    {warning && <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{text(warning)}</p>}
    <dl className="grid gap-4 sm:grid-cols-3">{[
      ['Role', profile.professional_profile?.professional_title || profile.professional_profile?.current_role],
      ['Experience', profile.professional_profile?.experience_level], ['Education', profile.education?.[0]?.degree],
    ].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-200 p-4"><dt className="text-xs font-semibold text-slate-600">{text(label)}</dt><dd className="mt-2 text-sm text-ug-navy">{value || text('Not provided')}</dd></div>)}</dl>
    <div><h2 className="text-lg font-semibold text-ug-navy">{text('Skills')}</h2><ul className="mt-3 flex flex-wrap gap-2">{[...new Set([...(profile.skills?.technical_skills || []), ...(profile.skills?.tools_and_technologies || [])])].slice(0, 10).map((skill) => <li key={skill} className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">{skill}</li>)}</ul></div>
    <div><h2 className="text-lg font-semibold text-ug-navy">{text('Your goals')}</h2><p className="mt-2 text-sm text-slate-600">{profile.collaboration_profile?.looking_for?.join(' · ') || text('Not provided')}</p></div>
    {Boolean(profile.work_experience?.length) && <div><h2 className="text-lg font-semibold text-ug-navy">{text('Work experience')}</h2>{profile.work_experience.slice(0, 2).map((job, index) => <p key={index} className="mt-3 text-sm text-slate-600">{job.role} — {job.organization} · {job.duration}</p>)}</div>}
    {Boolean(profile.projects?.length) && <div><h2 className="text-lg font-semibold text-ug-navy">{text('Projects')}</h2>{profile.projects.slice(0, 2).map((project, index) => <div key={index} className="mt-3"><h3 className="text-sm font-semibold text-ug-navy">{project.project_name}</h3><p className="text-sm text-slate-600">{project.description}</p></div>)}</div>}
    <Button onClick={onComplete}>{text('Enter dashboard')}</Button>
  </section>;
};
