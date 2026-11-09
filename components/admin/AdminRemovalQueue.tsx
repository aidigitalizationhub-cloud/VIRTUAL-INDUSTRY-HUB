import { useEffect, useState } from 'react';
import { Trash2, RefreshCw } from 'lucide-react';
import { StorageService } from '../../services/storageService';
import { useToast } from '../../contexts/ToastContext';

export const AdminRemovalQueue = () => {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      setRequests(await StorageService.getProjectRemovalRequests());
    } catch (error: any) {
      setErrorMessage(error?.message || 'Removal queue could not be loaded.');
      showToast(error?.message || 'Removal queue could not be loaded.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const permanentlyDelete = async (project: any) => {
    if (deletingId) return;
    if (!window.confirm(`Permanently delete “${project.title || 'this project'}”? This cannot be undone.`)) return;
    try {
      setDeletingId(project.id);
      await StorageService.deleteProject(project.id);
      showToast('Project permanently deleted.', 'success');
      await load();
    } catch (error: any) {
      showToast(error?.message || 'Project could not be deleted.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mb-6 rounded-2xl border border-red-100 bg-red-50/40 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-ug-navy">Project Removal Queue</h2>
          <p className="text-xs text-gray-500">Requested projects are already hidden from public listings.</p>
        </div>
        <button onClick={() => void load()} className="rounded-xl border border-gray-200 bg-white p-2 text-gray-500" title="Refresh removal queue">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>
      {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage} Use the refresh button to retry.</p>}
      {loading && <p role="status" className="text-sm text-gray-500">Loading removal requests…</p>}
      {!loading && !errorMessage && requests.length === 0 && <p className="text-sm text-gray-500">No pending removal requests.</p>}
      <div className="space-y-3">
        {requests.map((project) => (
          <div key={project.id} className="flex flex-col gap-3 rounded-xl border border-red-100 bg-white p-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-bold text-ug-navy">{project.title || 'Untitled project'}</p>
              <p className="text-xs text-gray-500">{project.owner?.name || project.owner?.email || project.owner_id}</p>
              {project.removal_reason && <p className="mt-1 text-xs text-gray-600">Reason: {project.removal_reason}</p>}
            </div>
            <button disabled={Boolean(deletingId)} onClick={() => void permanentlyDelete(project)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50">
              <Trash2 size={14} /> {deletingId === project.id ? 'Deleting…' : 'Permanently Delete'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
