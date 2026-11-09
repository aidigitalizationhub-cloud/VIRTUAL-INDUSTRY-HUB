import React, { useEffect, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import { StorageService } from '../../services/storageService';
import { IpDisclosureService, type IpFileRecord } from '../../services/ipDisclosureService';
import { useToast } from '../../contexts/ToastContext';

export const DisclosureFiles: React.FC<{ disclosureId: string; enabled?: boolean; requestLabel?: string; onUploaded?: () => void }> = ({ disclosureId, enabled = false, requestLabel = 'Upload requested document', onUploaded }) => {
  const { showToast } = useToast();
  const [files, setFiles] = useState<IpFileRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = async () => {
    try {
      setLoadError('');
      setFiles(await IpDisclosureService.files(disclosureId));
    } catch {
      setLoadError('Files could not be loaded. Please try again.');
    }
  };

  useEffect(() => { load(); }, [disclosureId]);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!enabled) {
      showToast('A reviewer must request a document before upload.', 'error');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const urlOrPath = await StorageService.uploadFile(f, 'projects');
      // StorageService returns a public URL for images or object path; normalise to bucket/path.
      let objectKey = String(urlOrPath);
      const marker = '/object/public/';
      const idx = objectKey.indexOf(marker);
      if (idx >= 0) {
        objectKey = decodeURIComponent(objectKey.slice(idx + marker.length).split('?')[0]);
        if (!objectKey.includes('/')) objectKey = `projects/${objectKey}`;
      } else if (!objectKey.includes('/')) {
        objectKey = `projects/${objectKey}`;
      } else if (!objectKey.startsWith('projects/') && !objectKey.startsWith('avatars/')) {
        objectKey = `projects/${objectKey}`;
      }
      await fetch(`/api/ip/disclosures/${encodeURIComponent(disclosureId)}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          objectKey,
          originalName: f.name,
          mimeType: f.type || 'application/octet-stream',
          sizeBytes: f.size,
        }),
      }).then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error || 'File registration failed');
      });
      showToast('Confidential file attached.', 'success');
      await load();
      onUploaded?.();
    } catch (err: any) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
     <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 space-y-3">
       <div className="flex min-w-0 flex-col gap-3">
         <div><h4 className="text-sm font-semibold text-ug-navy">Upload supporting evidence</h4><p className="mt-1 text-xs text-slate-500">Documents remain private and linked to this disclosure.</p></div>
         <label className={`flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium ${enabled ? 'cursor-pointer text-slate-600' : 'cursor-not-allowed text-slate-500'}`}>
           {uploading ? <Loader2 size={14} className="animate-spin" /> : <FileUp size={14} />} Upload
            <input aria-label="Upload requested document" type="file" accept=".pdf,.doc,.docx,.txt" className="block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-slate-200 p-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-slate-700 focus-visible:outline-2" onChange={onPick} disabled={uploading || !enabled} />
         </label>
       </div>
       <p className="text-xs font-semibold text-slate-500">{enabled ? requestLabel : 'Upload is enabled after an administrator requests a document.'}</p>
      {loadError ? <div role="alert" className="text-sm text-red-700"><p>{loadError}</p><button type="button" onClick={() => void load()} className="mt-2 min-h-11 underline">Retry loading files</button></div> : files.length === 0 ? (
        <p className="text-xs text-gray-400">No files yet. Files stay private and need a signed URL to open.</p>
      ) : (
        <ul className="space-y-2">
          {files.map((f) => (
            <li key={f.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
              <span className="min-w-0 break-words font-medium text-slate-600">{f.original_name}</span>
              <span className="shrink-0 text-xs text-slate-500">{f.scan_status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
