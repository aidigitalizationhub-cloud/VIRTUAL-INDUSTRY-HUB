import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UNSAFE_DataRouterContext, useBlocker } from 'react-router-dom';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useUiText } from '../../hooks/useUiText';
import { Button } from './Button';

interface Props { dirty: boolean; onSave?: () => Promise<boolean> }

const RouteGuard = ({ dirty, onSave }: Props) => {
  const blocker = useBlocker(dirty);
  const ref = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const text = useUiText();
  const blocked = blocker.state === 'blocked';
  useDialogFocus(blocked, ref, () => { if (blocker.state === 'blocked' && !saving) blocker.reset(); });
  if (!blocked) return null;
  return createPortal(<div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/60 p-4">
    <div ref={ref} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="unsaved-title" aria-describedby="unsaved-description" className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 id="unsaved-title" className="text-xl font-bold text-ug-navy">{text('You have unsaved changes')}</h2>
      <p id="unsaved-description" className="text-sm leading-6 text-slate-600">{text('Stay on this page to keep editing, or leave and discard your unsaved changes.')}</p>
      {saveError && <p role="alert" className="text-sm text-red-700">{text('Changes could not be saved. Keep editing and try again.')}</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" disabled={saving} onClick={() => blocker.reset()}>{text('Keep editing')}</Button>
        <Button variant="danger" disabled={saving} onClick={() => blocker.proceed()}>{text('Discard and leave')}</Button>
        {onSave && <Button pending={saving} onClick={async () => {
          setSaving(true);
          setSaveError(false);
          try { if (await onSave()) blocker.proceed(); else setSaveError(true); }
          catch { setSaveError(true); }
          finally { setSaving(false); }
        }}>{text('Save and leave')}</Button>}
      </div>
    </div>
  </div>, document.body);
};

export const UnsavedChangesGuard = (props: Props) => {
  const dataRouter = useContext(UNSAFE_DataRouterContext);
  useEffect(() => {
    if (!props.dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [props.dirty]);
  return dataRouter ? <RouteGuard {...props} /> : null;
};
