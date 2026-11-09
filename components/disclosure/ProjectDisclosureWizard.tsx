import { useEffect, useRef, useState } from 'react';
import { DisclosureQuestions, type AnswerMap } from './DisclosureQuestions';
import { DisclosurePolicy } from './DisclosurePolicy';
import { IpDisclosureService } from '../../services/ipDisclosureService';
import { IP_POLICY_VERSION, IP_SUBMISSION_POLICY_VERSION, IP_QUESTIONS, missingIpAnswers } from '../../lib/ipSchemas';
import { StorageService } from '../../services/storageService';
import { Button } from '../ui/Button';
import { AsyncState } from '../ui/AsyncState';
import { UnsavedChangesGuard } from '../ui/UnsavedChangesGuard';
import { useUiText } from '../../hooks/useUiText';

export const ProjectDisclosureWizard = ({ disclosureId, onSubmitted }: { disclosureId: string; onSubmitted: () => void }) => {
  const text = useUiText();
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [savedAnswers, setSavedAnswers] = useState('');
  const [route, setRoute] = useState<'tto_review' | 'tto_opt_out'>('tto_review');
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [missing, setMissing] = useState<string[]>([]);
  const [questionKey, setQuestionKey] = useState('');
  const [researcherName, setResearcherName] = useState('Researcher');
  const summaryRef = useRef<HTMLDivElement>(null);
  const dirty = Boolean(savedAnswers) && JSON.stringify(answers) !== savedAnswers;

  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setSavedAnswers(''); setAccepted(false);
    void Promise.all([IpDisclosureService.get(disclosureId), StorageService.getCurrentProfile()]).then(([disclosure, profile]) => {
      if (!active) return;
      const loaded = (disclosure.answers || {}) as AnswerMap;
      setAnswers(loaded); setSavedAnswers(JSON.stringify(loaded));
      setRoute(disclosure.route || 'tto_review');
      setResearcherName(profile?.name || 'Researcher');
    }).catch(() => { if (active) setError('Your saved draft could not be loaded. Retry before editing.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [disclosureId, attempt]);

  const save = async () => {
    setSaving(true); setError(''); setStatus('');
    try {
      await IpDisclosureService.updateAnswers(disclosureId, answers);
      setSavedAnswers(JSON.stringify(answers)); setStatus('Draft answers saved. You can return later to continue.');
      return true;
    } catch (error: any) { setError(error?.message || 'Draft could not be saved. Your answers are still on this page.'); return false; }
    finally { setSaving(false); }
  };

  const submit = async () => {
    const remaining = missingIpAnswers(answers);
    setMissing(remaining);
    if (remaining.length || !accepted) {
      setError(remaining.length ? 'Complete the questions below before submitting.' : 'Accept the policy before submitting.');
      window.setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }
    setSaving(true); setError('');
    try {
      await IpDisclosureService.updateAnswers(disclosureId, answers);
      setSavedAnswers(JSON.stringify(answers));
      await IpDisclosureService.submit(disclosureId, { route, policyVersion: IP_POLICY_VERSION, submissionPolicyVersion: IP_SUBMISSION_POLICY_VERSION });
      setStatus('Disclosure submitted for review.'); onSubmitted();
    } catch (error: any) { setError(error?.message || 'Submission failed. Your answers remain available.'); }
    finally { setSaving(false); }
  };

  if (loading) return <AsyncState title={text('Loading saved draft…')} />;
  if (error && !savedAnswers.length) return <AsyncState title={text('Draft unavailable')} message={text(error)} error retry={() => setAttempt((n) => n + 1)} />;
  return <section className="disclosure-page space-y-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
    <UnsavedChangesGuard dirty={dirty && !saving} onSave={save} />
    <div><h2 className="text-lg font-bold text-ug-navy">{text('IP questions & route')}</h2><p className="mt-1 text-sm text-slate-600">{text('Save your answers at any time. Submission sends a versioned record for review.')}</p></div>
    {error && <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p>{error}</p>{missing.length > 0 && <ul className="mt-2 list-disc pl-5">{missing.map((label) => <li key={label}><button className="py-1 text-left underline" onClick={() => setQuestionKey(IP_QUESTIONS.find((q) => q.label === label)?.key || '')}>{label}</button></li>)}</ul>}<Button variant="secondary" className="mt-2" onClick={() => setAttempt((n) => n + 1)} disabled={dirty}>Reload saved draft</Button></div>}
    {status && <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">{text(status)}</p>}
    <fieldset disabled={saving} className="min-w-0 space-y-5">
      <DisclosureQuestions answers={answers} onChange={(next) => { setAnswers(next); setStatus(''); }} researcherName={researcherName} questionKey={questionKey} />
      <fieldset className="space-y-3"><legend className="text-sm font-semibold text-ug-navy">{text('Review route')}</legend>{[
        ['tto_review', 'TTO/IP Office review (recommended)'], ['tto_opt_out', 'Opt out of TTO review; administrative checks still apply'],
      ].map(([value, label]) => <label key={value} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700"><input type="radio" name={`route-${disclosureId}`} value={value} checked={route === value} onChange={() => setRoute(value as typeof route)} />{text(label)}</label>)}</fieldset>
      <DisclosurePolicy accepted={accepted} onAccept={setAccepted} />
    </fieldset>
    <p className="text-xs text-slate-600" role="status">{text(dirty ? 'You have unsaved answers.' : 'All answers are saved.')} {text('Route and policy acceptance are applied when you submit.')}</p>
    <div className="flex flex-wrap gap-3"><Button variant="secondary" pending={saving} disabled={!dirty || loading} onClick={() => void save()}>{text('Save draft')}</Button><Button pending={saving} onClick={() => void submit()}>{text('Submit disclosure')}</Button></div>
  </section>;
};
