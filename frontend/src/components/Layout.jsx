import { useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Clock, FileText, FolderOpen, LogOut, Plus, Upload, Users } from 'lucide-react';
import api, { errorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Avatar, Button } from './ui.jsx';

const MAX_BYTES = 1024 * 1024;
const EXTS = ['.txt', '.md', '.markdown'];

const nav = [
  { to: '/', label: 'Recent', icon: Clock, end: true },
  { to: '/my', label: 'My Documents', icon: FolderOpen },
  { to: '/shared', label: 'Shared With Me', icon: Users },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState('');

  const createDoc = async () => {
    setBusy('create');
    try {
      const { data } = await api.post('/documents', {});
      navigate(`/docs/${data.document.id}`);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create document'));
      setBusy('');
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!EXTS.includes(ext)) return toast.error('Unsupported file type. Import a .txt or .md file.');
    if (file.size === 0) return toast.error('That file is empty.');
    if (file.size > MAX_BYTES) return toast.error('File is too large (max 1 MB).');
    setBusy('import');
    try {
      const body = new FormData();
      body.append('file', file);
      const { data } = await api.post('/documents/import', body);
      toast.success(`Imported "${data.document.title}"`);
      navigate(`/docs/${data.document.id}`);
    } catch (err) {
      toast.error(errorMessage(err, 'Import failed'));
      setBusy('');
    }
  };

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex h-full flex-col gap-4 p-4">
          <div className="flex items-center gap-2 text-brand-700">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white"><FileText size={18} /></span>
            <span className="text-lg font-bold tracking-tight">DocSpace</span>
          </div>
          <div className="flex gap-2 md:flex-col">
            <Button onClick={createDoc} loading={busy === 'create'} className="flex-1"><Plus size={16} /> New document</Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={busy === 'import'} className="flex-1"><Upload size={16} /> Import file</Button>
            <input ref={fileRef} type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" className="hidden" onChange={onFile} aria-label="Import file" />
          </div>
          <p className="-mt-2 hidden text-xs text-slate-400 md:block">Supported: .txt, .md (max 1 MB)</p>
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {nav.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}>
                <Icon size={18} /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto hidden items-center gap-2 border-t border-slate-100 pt-4 md:flex">
            <NavLink to="/profile" className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 hover:bg-slate-100" title="Account">
              <Avatar name={user.name} />
              <span className="min-w-0 text-left">
                <span className="block truncate text-sm font-medium text-slate-800">{user.name}</span>
                <span className="block truncate text-xs text-slate-500">{user.email}</span>
              </span>
            </NavLink>
            <button onClick={logout} aria-label="Log out" title="Log out" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"><LogOut size={18} /></button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
        <div className="mt-8 flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3 md:hidden">
          <NavLink to="/profile" className="flex items-center gap-2 text-sm"><Avatar name={user.name} size={28} />{user.name}</NavLink>
          <button onClick={logout} className="flex items-center gap-1 text-sm text-slate-600"><LogOut size={16} /> Log out</button>
        </div>
      </main>
    </div>
  );
}
