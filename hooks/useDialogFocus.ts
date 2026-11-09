import { useEffect, useRef, type RefObject } from 'react';

const activeDialogs: Array<RefObject<HTMLDivElement | null>> = [];

/** Focus containment and restoration for a modal; the caller supplies dialog semantics. */
export const useDialogFocus = (open: boolean, ref: RefObject<HTMLDivElement | null>, onClose: () => void) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    activeDialogs.push(ref);
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const backgrounds: Element[] = [];
    let ancestor: Element | null = ref.current;
    while (ancestor?.parentElement && ancestor !== document.body) {
      const parent: HTMLElement = ancestor.parentElement;
      backgrounds.push(...Array.from(parent.children).filter((child) => child !== ancestor));
      ancestor = parent;
    }
    const inertStates = backgrounds.map((child) => [child, (child as HTMLElement).inert] as const);
    inertStates.forEach(([child]) => { (child as HTMLElement).inert = true; });
    ref.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (activeDialogs[activeDialogs.length - 1] !== ref) return;
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab') return;
      const items = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]') || [])
        .filter((element) => element.getClientRects().length > 0);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === ref.current)) {
        event.preventDefault(); first.focus();
      }
    };
    const containFocus = (event: FocusEvent) => {
      if (activeDialogs[activeDialogs.length - 1] !== ref) return;
      if (ref.current && !ref.current.contains(event.target as Node)) ref.current.focus();
    };
    document.addEventListener('keydown', keydown);
    document.addEventListener('focusin', containFocus);
    return () => {
      const index = activeDialogs.lastIndexOf(ref);
      if (index >= 0) activeDialogs.splice(index, 1);
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('focusin', containFocus);
      inertStates.forEach(([child, wasInert]) => { (child as HTMLElement).inert = wasInert; });
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open, ref]);
};
