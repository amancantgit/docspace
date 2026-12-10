import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FileX, Search } from 'lucide-react';
import api, { errorMessage } from '../api/client.js';
import DocCard from '../components/DocCard.jsx';
import { Button, ConfirmDialog } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const titles = { recent: 'Recent documents', mine: 'My documents', shared: 'Shared with me' };
const empties = {
  recent: 'No documents yet. Create one or import a .txt / .md file from the sidebar.',
  mine: 'You haven’t created any documents yet.',
  shared: 'Nothing has been shared with you yet.',
};

export default function Dashboard({ view }) {
  const { user } = useAuth();
  const toast = useToast();
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setDocs(null);
    setError('');
    try {
      let list;
      if (debounced) {
        const { data } = await api.get('/documents/search', { params: { q: debounced } });
        list = data.documents.filter((d) => view === 'recent' || (view === 'mine' ? d.role === 'owner' : d.role !== 'owner'));
      } else if (view === 'mine') list = (await api.get('/documents')).data.documents;
      else if (view === 'shared') list = (await api.get('/documents/shared')).data.documents;
      else {
        const [a, b] = await Promise.all([api.get('/documents', { params: { limit: 12 } }), api.get('/documents/shared', { params: { limit: 12 } })]);
        list = [...a.data.documents, ...b.data.documents].sort((x, y) => new Date(y.updatedAt) - new Date(x.updatedAt)).slice(0, 12);
      }
      setDocs(list);
    } catch (err) {
      setError(errorMessage(err, 'Could not load documents'));
    }
  }, [view, debounced]);

  useEffect(() => { load(); }, [load]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/documents/${toDelete.id}`);
      setDocs((d) => d.filter((x) => x.id !== toDelete.id));
      toast.success(`Deleted "${toDelete.title}"`);
      setToDelete(null);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete document'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{titles[view]}</h1>
          {view === 'recent' && <p className="text-sm text-slate-500">Hello, {user.name.split(' ')[0]} 👋</p>}
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title…" aria-label="Search documents"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500" />
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-10 text-center">
          <AlertCircle className="text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
          <Button variant="secondary" onClick={load}>Try again</Button>
        </div>
      ) : docs === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading documents">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-40 !rounded-xl" />)}
        </div>
      ) : docs.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <FileX className="text-slate-300" size={40} />
          <p className="max-w-sm text-sm text-slate-500">{debounced ? `No documents match “${debounced}”.` : empties[view]}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((d) => <DocCard key={d.id} doc={d} onDelete={setToDelete} />)}
        </div>
      )}

      {toDelete && (
        <ConfirmDialog title="Delete document?" loading={deleting} onCancel={() => setToDelete(null)} onConfirm={confirmDelete}
          message={`“${toDelete.title}” will be permanently deleted, and anyone it was shared with will lose access. This cannot be undone.`} />
      )}
    </div>
  );
}
