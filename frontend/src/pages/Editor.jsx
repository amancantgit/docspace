import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { FontSize, TextStyle } from '@tiptap/extension-text-style';
import Placeholder from '@tiptap/extension-placeholder';
import { AlertCircle, ArrowLeft, Check, Eye, Loader2, Save, Share2 } from 'lucide-react';
import api, { API_URL, errorMessage, tokenStore } from '../api/client.js';
import Toolbar from '../components/Toolbar.jsx';
import ShareDialog from '../components/ShareDialog.jsx';
import { Button, ConfirmDialog, formatDate } from '../components/ui.jsx';

const AUTOSAVE_MS = 1200;

export default function EditorPage() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let live = true;
    setDoc(null); setError(null);
    api.get(`/documents/${id}`)
      .then((r) => live && setDoc(r.data.document))
      .catch((e) => live && setError(e.response?.status === 404 ? 'This document doesn’t exist, or you don’t have access to it.' : errorMessage(e, 'Could not load document')));
    return () => { live = false; };
  }, [id]);

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center p-4">
        <div className="max-w-sm text-center">
          <AlertCircle className="mx-auto mb-3 text-slate-300" size={40} />
          <p className="mb-4 text-slate-600">{error}</p>
          <Link to="/" className="text-sm font-medium text-brand-600 hover:underline">← Back to dashboard</Link>
        </div>
      </div>
    );
  }
  if (!doc) return <div className="mx-auto max-w-3xl p-8" aria-busy="true"><div className="skeleton mb-4 h-8 w-1/2" /><div className="skeleton h-64" /></div>;
  return <DocEditor key={doc.id} doc={doc} />;
}

function SaveStatus({ status, lastSaved, onRetry, message }) {
  if (status === 'saving') return <span className="flex items-center gap-1.5 text-xs text-slate-500"><Loader2 size={13} className="animate-spin" /> Saving…</span>;
  if (status === 'unsaved') return <span className="text-xs text-slate-500">Unsaved changes…</span>;
  if (status === 'error') return (
    <span className="flex items-center gap-1.5 text-xs text-red-600" role="alert">
      <AlertCircle size={13} /> Save failed{message ? `: ${message}` : ''}
      <button onClick={onRetry} className="font-medium underline">Retry</button>
    </span>
  );
  return <span className="flex items-center gap-1.5 text-xs text-emerald-600"><Check size={13} /> Saved <span className="hidden text-slate-400 sm:inline">· {formatDate(lastSaved)}</span></span>;
}

function DocEditor({ doc }) {
  const navigate = useNavigate();
  const canEdit = doc.role !== 'viewer';
  const [title, setTitle] = useState(doc.title);
  const [status, setStatus] = useState('saved'); // saved | unsaved | saving | error
  const [saveError, setSaveError] = useState('');
  const [lastSaved, setLastSaved] = useState(doc.updatedAt);
  const [showShare, setShowShare] = useState(false);

  const latest = useRef({ title: doc.title, content: doc.content });
  const saved = useRef({ title: doc.title, content: JSON.stringify(doc.content) });
  const timer = useRef(null);
  const running = useRef(null); // promise of the save loop currently in progress
  const again = useRef(false);
  const retryTimer = useRef(null);
  const failed = useRef(false);
  const [leaveBlocked, setLeaveBlocked] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const discarded = useRef(false); // user explicitly chose to throw away unsaved changes

  const isDirty = () =>
    (latest.current.title.trim() && latest.current.title.trim() !== saved.current.title) ||
    JSON.stringify(latest.current.content) !== saved.current.content;

  // One save attempt. Resolves true when the server has everything (or nothing needed saving), false on failure.
  const saveOnce = useCallback(async () => {
    const newTitle = latest.current.title.trim();
    const contentStr = JSON.stringify(latest.current.content);
    const patch = {};
    if (newTitle && newTitle !== saved.current.title) patch.title = newTitle;
    if (contentStr !== saved.current.content) patch.content = latest.current.content;
    if (!Object.keys(patch).length) return true; // nothing changed → no request

    setStatus('saving');
    try {
      const { data } = await api.patch(`/documents/${doc.id}`, patch);
      saved.current = { title: patch.title ?? saved.current.title, content: patch.content ? contentStr : saved.current.content };
      setLastSaved(data.document.updatedAt);
      setSaveError('');
      failed.current = false;
      return true;
    } catch (err) {
      setSaveError(errorMessage(err));
      setStatus('error');
      failed.current = true;
      // transient failures retry automatically; 4xx (e.g. access revoked) need user attention
      if (!err.response) retryTimer.current = setTimeout(() => save(), 8000); // eslint-disable-line no-use-before-define
      return false;
    }
  }, [doc.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Saves until the server is up to date. Concurrent calls share one loop (no overlapping writes).
  // Returns a promise<boolean> so callers (e.g. the Back button) can wait for the real outcome.
  const save = useCallback(() => {
    if (!canEdit) return Promise.resolve(true);
    clearTimeout(timer.current);
    clearTimeout(retryTimer.current);
    if (running.current) { again.current = true; return running.current; }
    running.current = (async () => {
      let ok;
      do {
        again.current = false;
        ok = await saveOnce();
      } while (ok && (again.current || isDirty()));
      if (ok) { setStatus('saved'); setLeaveBlocked(false); }
      return ok;
    })().finally(() => { running.current = null; });
    return running.current;
  }, [canEdit, saveOnce]); // eslint-disable-line react-hooks/exhaustive-deps

  const schedule = useCallback(() => {
    if (!canEdit) return;
    setStatus((s) => (s === 'saving' ? s : 'unsaved'));
    clearTimeout(timer.current);
    timer.current = setTimeout(save, AUTOSAVE_MS);
  }, [save, canEdit]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      FontSize,
      Placeholder.configure({ placeholder: canEdit ? 'Start writing…' : '' }),
    ],
    content: doc.content,
    editable: canEdit,
    editorProps: { attributes: { 'aria-label': 'Document content' } },
    onUpdate: ({ editor: e }) => { latest.current.content = e.getJSON(); schedule(); },
  });

  // Flush pending edits when leaving the page (route change) or closing/refreshing the tab.
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (running.current || isDirty() || failed.current) { e.preventDefault(); e.returnValue = ''; }
    };
    const onPageHide = () => {
      if (!canEdit || !isDirty()) return;
      const patch = {};
      if (latest.current.title.trim()) patch.title = latest.current.title.trim();
      patch.content = latest.current.content;
      fetch(`${API_URL}/documents/${doc.id}`, {
        method: 'PATCH', keepalive: true,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenStore.get()}` },
        body: JSON.stringify(patch),
      }).catch(() => {});
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('keydown', onKey);
      clearTimeout(retryTimer.current);
      if (!discarded.current && isDirty()) save(); // fire-and-forget flush on in-app navigation
    };
  }, [save, canEdit, doc.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onTitle = (e) => {
    setTitle(e.target.value);
    latest.current.title = e.target.value;
    if (e.target.value.trim()) schedule();
  };
  const onTitleBlur = () => { if (!title.trim()) { setTitle(saved.current.title); latest.current.title = saved.current.title; } };

  const back = async (e) => {
    e.preventDefault();
    if (canEdit && (running.current || failed.current || isDirty())) {
      const ok = await save();
      if (!ok || isDirty()) { setLeaveBlocked(true); return; } // keep the user (and their unsaved text) here
    }
    navigate('/');
  };

  const roleLabel = doc.role === 'owner' ? null : doc.role === 'editor' ? 'Can edit' : 'View only';

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <header className="sticky top-0 z-20 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 px-3 py-2 sm:px-4">
          <Link to="/" onClick={back} aria-label="Back to dashboard" title="Back to dashboard" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><ArrowLeft size={18} /></Link>
          <div className="min-w-[10rem] flex-1">
            <input value={title} onChange={onTitle} onBlur={onTitleBlur} readOnly={!canEdit} maxLength={200} aria-label="Document title"
              className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-semibold text-slate-900 hover:border-slate-200 focus:border-brand-500 focus:bg-white read-only:hover:border-transparent" />
            <div className="flex flex-wrap items-center gap-x-3 px-2">
              {doc.role !== 'owner' && <span className="text-xs text-slate-500">Owner: <b className="font-medium text-slate-700">{doc.owner.name}</b> ({doc.owner.email})</span>}
              {canEdit ? <SaveStatus status={status} lastSaved={lastSaved} message={saveError} onRetry={save} />
                : <span className="text-xs text-slate-400">Last updated {formatDate(doc.updatedAt)}</span>}
            </div>
          </div>
          {roleLabel && (
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${doc.role === 'viewer' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
              {doc.role === 'viewer' && <Eye size={12} />}{roleLabel}
            </span>
          )}
          {canEdit && <Button variant="secondary" onClick={save} disabled={status === 'saved'} title="Save (Ctrl+S)"><Save size={16} /> <span className="hidden sm:inline">Save</span></Button>}
          {doc.role === 'owner' && <Button onClick={() => setShowShare(true)}><Share2 size={16} /> Share</Button>}
        </div>
        {canEdit && editor && <Toolbar editor={editor} />}
      </header>

      {leaveBlocked && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-3 bg-red-50 px-4 py-2 text-sm text-red-800">
          <span>Your latest changes couldn’t be saved{saveError ? ` (${saveError})` : ''}, so you’re still on this page. Your text is safe here.</span>
          <button onClick={() => save()} className="rounded-md bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700">Retry save</button>
          <button onClick={() => setConfirmDiscard(true)} className="font-medium underline">Leave without saving</button>
        </div>
      )}

      {!canEdit && (
        <div className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-800" role="note">
          You have view-only access to this document. Ask the owner for edit access to make changes.
        </div>
      )}

      <main className="flex-1 px-3 py-6 sm:px-6">
        <div className="doc-editor mx-auto max-w-3xl rounded-lg bg-white px-6 py-8 shadow-sm ring-1 ring-slate-200 sm:px-12 sm:py-12">
          <EditorContent editor={editor} />
        </div>
      </main>

      {confirmDiscard && (
        <ConfirmDialog
          title="Discard unsaved changes?"
          message="Your latest changes have not been saved. If you leave now they will be permanently lost. This cannot be undone."
          confirmLabel="Discard and leave"
          onCancel={() => setConfirmDiscard(false)}
          onConfirm={() => {
            discarded.current = true;
            clearTimeout(timer.current);
            clearTimeout(retryTimer.current);
            navigate('/');
          }}
        />
      )}

      {showShare && <ShareDialog docId={doc.id} onClose={() => setShowShare(false)} />}
    </div>
  );
}
