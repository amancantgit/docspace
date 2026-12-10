import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api, { errorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Avatar, Button, Modal } from './ui.jsx';

const selectCls = 'rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm';

export default function ShareDialog({ docId, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState('viewer');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/documents/${docId}/shares`).then((r) => setData(r.data)).catch((e) => setLoadError(errorMessage(e)));
  }, [docId]);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address');
    setBusy(true);
    try {
      const { data: r } = await api.post(`/documents/${docId}/share`, { email: email.trim(), permission });
      setData((d) => ({ ...d, shares: [...d.shares, r.share] }));
      toast.success(`Shared with ${r.share.user.email}`);
      setEmail('');
    } catch (err) {
      setError(errorMessage(err, 'Could not share document'));
    } finally {
      setBusy(false);
    }
  };

  const change = async (share, value) => {
    try {
      const { data: r } = await api.patch(`/documents/${docId}/shares/${share.id}`, { permission: value });
      setData((d) => ({ ...d, shares: d.shares.map((s) => (s.id === share.id ? r.share : s)) }));
      toast.success(`${share.user.name} is now ${value === 'editor' ? 'an editor' : 'a viewer'}`);
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const revoke = async (share) => {
    try {
      await api.delete(`/documents/${docId}/shares/${share.id}`);
      setData((d) => ({ ...d, shares: d.shares.filter((s) => s.id !== share.id) }));
      toast.success(`Access revoked for ${share.user.email}`);
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <Modal title="Share document" onClose={onClose} width="max-w-lg">
      <form onSubmit={add} className="flex flex-wrap gap-2" noValidate>
        <label htmlFor="share-email" className="sr-only">Recipient email</label>
        <input id="share-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Registered user's email"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500" />
        <label htmlFor="share-perm" className="sr-only">Permission</label>
        <select id="share-perm" value={permission} onChange={(e) => setPermission(e.target.value)} className={selectCls}>
          <option value="viewer">Viewer</option>
          <option value="editor">Editor</option>
        </select>
        <Button type="submit" loading={busy}>Share</Button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}

      <h3 className="mb-2 mt-6 text-sm font-medium text-slate-500">People with access</h3>
      {loadError ? <p className="text-sm text-red-600">{loadError}</p> : !data ? <div className="skeleton h-12" /> : (
        <ul className="divide-y divide-slate-100">
          <li className="flex items-center gap-3 py-2.5">
            <Avatar name={data.owner.name} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{data.owner.name}</p><p className="truncate text-xs text-slate-500">{data.owner.email}</p></div>
            <span className="text-xs font-medium text-slate-500">Owner</span>
          </li>
          {data.shares.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5">
              <Avatar name={s.user.name} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{s.user.name}</p><p className="truncate text-xs text-slate-500">{s.user.email}</p></div>
              <select aria-label={`Permission for ${s.user.email}`} value={s.permission} onChange={(e) => change(s, e.target.value)} className={`${selectCls} !py-1`}>
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
              <button onClick={() => revoke(s)} aria-label={`Revoke access for ${s.user.email}`} title="Revoke access" className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
            </li>
          ))}
          {data.shares.length === 0 && <li className="py-3 text-sm text-slate-400">Not shared with anyone yet.</li>}
        </ul>
      )}
    </Modal>
  );
}
