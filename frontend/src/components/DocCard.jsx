import { Link } from 'react-router-dom';
import { Eye, FileText, Pencil, Trash2, Crown } from 'lucide-react';
import { formatDate } from './ui.jsx';

const badge = {
  owner: { label: 'Owned by you', cls: 'bg-slate-100 text-slate-600', icon: Crown },
  editor: { label: 'Can edit', cls: 'bg-emerald-50 text-emerald-700', icon: Pencil },
  viewer: { label: 'View only', cls: 'bg-amber-50 text-amber-700', icon: Eye },
};

export default function DocCard({ doc, onDelete }) {
  const b = badge[doc.role];
  const Icon = b.icon;
  return (
    <div className="group relative flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-brand-500/50 hover:shadow-md">
      <Link to={`/docs/${doc.id}`} className="absolute inset-0 rounded-xl" aria-label={`Open ${doc.title}`} />
      <div className="mb-3 flex items-start justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-600"><FileText size={20} /></span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${b.cls}`}><Icon size={12} />{b.label}</span>
      </div>
      <h3 className="truncate font-medium text-slate-900" title={doc.title}>{doc.title}</h3>
      <p className="mt-1 text-xs text-slate-500">
        {doc.role === 'owner' ? 'You' : <>Owner: <span className="font-medium text-slate-700">{doc.owner.name}</span></>}
      </p>
      <p className="text-xs text-slate-400">Updated {formatDate(doc.updatedAt)}</p>
      <div className="relative z-10 mt-3 flex gap-1 border-t border-slate-100 pt-3">
        <Link to={`/docs/${doc.id}`} className="rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50">Open</Link>
        {doc.role === 'owner' && (
          <button onClick={() => onDelete(doc)} className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50" aria-label={`Delete ${doc.title}`}>
            <Trash2 size={13} /> Delete
          </button>
        )}
      </div>
    </div>
  );
}
