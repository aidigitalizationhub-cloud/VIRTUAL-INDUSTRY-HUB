import { useState } from 'react';
import type { AIProfile, User } from '../../types';
import { AIProfileService } from '../../services/aiProfileService';
import { StorageService } from '../../services/storageService';
import { EmbeddingService } from '../../services/embeddingService';
import type { Answers } from './onboardingConfig';

export const extractResumeText = async (file: File): Promise<string> => {
  if (file.size > 15 * 1024 * 1024) throw new Error('Choose a file smaller than 15 MB.');
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'txt') return file.text();
  if (extension !== 'pdf') throw new Error('Choose a PDF or TXT file, or paste your CV text.');
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    // @ts-expect-error Vite resolves the worker asset URL.
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), verbosity: 0 }).promise;
  try {
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => 'str' in item ? item.str : '').join(' '));
    }
    const text = pages.join('\n').trim();
    if (text.length < 20) throw new Error('No readable text was found. Paste your CV text instead.');
    return text;
  } finally { await pdf.destroy(); }
};

export const useProfileSetup = () => {
  const [profile, setProfile] = useState<AIProfile | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const process = async (user: User, entity: boolean, answers: Answers, cvText: string): Promise<boolean> => {
    setProcessing(true); setError(''); setWarning('');
    try {
      const input = { ...answers, role: user.role, user_name: user.name };
      const generated = entity ? await AIProfileService.processEntityProfile(input) : await AIProfileService.processProfile(cvText, input);
      let embedding: number[] | undefined;
      try { embedding = (await EmbeddingService.getEmbedding(generated.embedding_text || [user.name, user.role, generated.semantic_summary].join(' '))) || undefined; }
      catch { setWarning('Your profile was saved, but matching indexing will need another attempt.'); }
      await StorageService.updateProfile({ id: user.id, role: user.role, user_type: entity ? 'entity' : 'individual', ai_profile: generated,
        bio: generated.semantic_summary, semantic_summary: generated.semantic_summary, embedding, answers,
        ...(entity ? { company: String(answers.orgName || ''), website_url: String(answers.website || '') } : {}),
      });
      setProfile(generated);
      return true;
    } catch (error: unknown) { setError(error instanceof Error ? error.message : 'Profile setup could not finish. Your answers have been kept.'); return false; }
    finally { setProcessing(false); }
  };
  return { profile, processing, error, warning, process };
};
