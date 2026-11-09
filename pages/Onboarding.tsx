import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { UserRole, type User } from '../types';
import { Button } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { SetupFields } from '../components/onboarding/SetupFields';
import { SetupSummary } from '../components/onboarding/SetupSummary';
import { setupSteps, validateSetupStep, type Answers } from '../components/onboarding/onboardingConfig';
import { extractResumeText, useProfileSetup } from '../components/onboarding/useProfileSetup';
import { useUiText } from '../hooks/useUiText';
import { UnsavedChangesGuard } from '../components/ui/UnsavedChangesGuard';

interface OnboardingProps { user: User | null; onComplete: () => void; onSkip?: () => void; isEmbedded?: boolean }

export const Onboarding = ({ user, onComplete, onSkip, isEmbedded = false }: OnboardingProps) => {
  const text = useUiText();
  const [entity, setEntity] = useState(user?.user_type === 'entity');
  const [answers, setAnswers] = useState<Answers>(() => ({ orgName: user?.company || '', website: user?.website_url || '', contactEmail: user?.email || '', sectorVector: ['pharmaceutical', 'drugs', 'diagnostics'], ...(user?.answers || {}) }));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [cvText, setCvText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dirty, setDirty] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { profile, processing, error, warning, process } = useProfileSetup();
  if (!user) return <p role="alert" className="p-6 text-sm text-red-700">{text('Your profile could not be loaded. Please try again.')}</p>;
  const canRepresentEntity = user.role === UserRole.Investor || user.role === UserRole.IndustryPartner;
  const isEntity = canRepresentEntity && entity;
  const steps = setupSteps(user.role, isEntity);
  const current = steps[step];
  const resumeStep = !isEntity && step === steps.length;
  const cvRequired = user.role === UserRole.Student || user.role === UserRole.Researcher;
  const total = steps.length + (isEntity ? 0 : 1);
  const changeStep = (next: number) => { setStep(next); setErrors([]); window.setTimeout(() => headingRef.current?.focus(), 0); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const invalid = resumeStep ? (cvRequired && cvText.trim().length < 20 ? ['cvText'] : []) : validateSetupStep(current.fields, answers);
    setErrors(invalid);
    if (invalid.length) { window.setTimeout(() => summaryRef.current?.focus(), 0); return; }
    if (step < total - 1) { changeStep(step + 1); return; }
    if (await process(user, isEntity, answers, cvText)) setDirty(false);
  };
  const skip = () => { if (!dirty || window.confirm(text('Leave without saving your changes?'))) onSkip?.(); };

  return <section className={`${isEmbedded ? 'rounded-2xl border border-slate-200' : 'min-h-screen'} bg-white px-4 py-6 text-ug-navy sm:px-6`}>
    <UnsavedChangesGuard dirty={dirty && !processing} />
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4"><p className="font-bold">{text('Profile setup')}</p><div className="flex flex-wrap gap-2">{onSkip && !processing && <Button variant="secondary" onClick={skip}>{text(isEmbedded ? 'Close setup' : 'Skip setup')}</Button>}<Link to="/" className="inline-flex min-h-11 items-center px-3 text-sm underline">{text('Home')}</Link></div></header>
      <p className="text-sm text-slate-600">{text('Account type')}: <strong>{text(user.role)}</strong>. {text('Contact administration to correct your account type.')}</p>
      {profile ? <SetupSummary profile={profile} warning={warning} onComplete={onComplete} /> : processing ? <div role="status" className="rounded-2xl border border-slate-200 p-8"><h1 className="text-xl font-bold">{text('Preparing your matching profile…')}</h1><p className="mt-3 text-sm text-slate-600">{text('Keep this page open. Your answers are being processed and saved.')}</p></div> : <>
        <div><p className="text-sm text-ug-teal">{text('Step {{current}} of {{total}}', { current: step + 1, total })}</p><progress aria-label={text('Setup progress')} value={step + 1} max={total} className="mt-2 h-2 w-full accent-ug-teal" /></div>
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">{text(resumeStep ? 'Experience and CV' : current.title)}</h1>
        {canRepresentEntity && step === 0 && <fieldset className="flex flex-wrap gap-4 rounded-xl border border-slate-200 p-4"><legend className="px-1 text-sm font-semibold">{text('Who does this profile represent?')}</legend>{[[false, 'Individual'], [true, 'Organization']].map(([value, label]) => <label key={String(value)} className="flex min-h-11 items-center gap-2 text-sm"><input type="radio" name="setup-entity" checked={entity === value} onChange={() => { setEntity(Boolean(value)); setErrors([]); setDirty(true); }} />{text(String(label))}</label>)}</fieldset>}
        {errors.length > 0 && <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{text('Check the highlighted fields before continuing.')}</div>}
        {error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{text(error)}</p>}
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
          {resumeStep ? <>
            <label htmlFor="setup-cv-file" className="block text-sm font-semibold">{text('Upload a CV (PDF or TXT)')}</label>
            <p id="setup-cv-hint" className="text-xs text-slate-600">{text('Maximum file size: 15 MB. You can paste your CV text instead.')}</p>
            <input id="setup-cv-file" aria-describedby="setup-cv-hint" type="file" accept=".pdf,.txt" disabled={uploading} className="block w-full rounded-xl border border-slate-300 p-3 text-sm" onChange={async (event) => {
              const file = event.target.files?.[0]; if (!file) return;
              setUploading(true); setUploadError('');
              try { setCvText(await extractResumeText(file)); setDirty(true); setErrors([]); }
              catch (error) { setUploadError(error instanceof Error ? error.message : 'CV extraction failed. Paste the text instead.'); }
              finally { setUploading(false); event.target.value = ''; }
            }} />
            {uploading && <p role="status" className="text-sm text-slate-600">{text('Reading CV…')}</p>}
            {uploadError && <p role="alert" className="text-sm text-red-700">{text(uploadError)}</p>}
            <FormField id="setup-cv" label={text('CV or experience text')} multiline value={cvText} onChange={(value) => { setCvText(value); setDirty(true); setErrors([]); }} required={cvRequired} error={errors.includes('cvText') ? text('Paste at least 20 characters of CV text before continuing.') : undefined} />
          </> : <SetupFields fields={current.fields} answers={answers} errors={errors} onChange={(key, value) => { setAnswers((previous) => ({ ...previous, [key]: value })); setDirty(true); setErrors((previous) => previous.filter((field) => field !== key)); }} />}
          <div className="flex flex-wrap justify-between gap-3">{step > 0 ? <Button variant="secondary" onClick={() => changeStep(step - 1)}>{text('Back')}</Button> : <span />}<Button type="submit" pending={uploading} disabled={uploading}>{text(step === total - 1 ? 'Create matching profile' : 'Continue')}</Button></div>
        </form>
      </>}
    </div>
  </section>;
};
