import { useEditorState } from '@tiptap/react';
import { Bold, Italic, List, ListOrdered, Redo2, Underline, Undo2 } from 'lucide-react';

const SIZES = [
  { label: '12', value: '12px' },
  { label: '14', value: '14px' },
  { label: '16 (default)', value: '' },
  { label: '18', value: '18px' },
  { label: '24', value: '24px' },
  { label: '32', value: '32px' },
];

function Btn({ active, disabled, onClick, label, children }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={`grid h-8 w-8 place-items-center rounded-md transition-colors disabled:opacity-30 ${active ? 'bg-brand-100 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}>
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-slate-200" />;
const selectCls = 'h-8 rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-700 hover:bg-slate-50';

export default function Toolbar({ editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'),
      bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'),
      canUndo: e.can().undo(), canRedo: e.can().redo(),
      block: e.isActive('heading', { level: 1 }) ? 'h1' : e.isActive('heading', { level: 2 }) ? 'h2' : e.isActive('heading', { level: 3 }) ? 'h3' : 'p',
      size: e.getAttributes('textStyle').fontSize || '',
    }),
  });
  const chain = () => editor.chain().focus();

  const setBlock = (v) => {
    if (v === 'p') chain().setParagraph().run();
    else chain().setHeading({ level: Number(v[1]) }).run();
  };
  const setSize = (v) => (v ? chain().setFontSize(v).run() : chain().unsetFontSize().run());

  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-white px-3 py-1.5">
      <Btn label="Undo (Ctrl+Z)" disabled={!s.canUndo} onClick={() => chain().undo().run()}><Undo2 size={16} /></Btn>
      <Btn label="Redo (Ctrl+Y)" disabled={!s.canRedo} onClick={() => chain().redo().run()}><Redo2 size={16} /></Btn>
      <Sep />
      <select aria-label="Paragraph style" className={selectCls} value={s.block} onChange={(e) => setBlock(e.target.value)}>
        <option value="p">Paragraph</option>
        <option value="h1">Heading 1</option>
        <option value="h2">Heading 2</option>
        <option value="h3">Heading 3</option>
      </select>
      <select aria-label="Text size" className={`${selectCls} ml-1`} value={SIZES.some((x) => x.value === s.size) ? s.size : ''} onChange={(e) => setSize(e.target.value)}>
        {SIZES.map((x) => <option key={x.label} value={x.value}>{x.label}</option>)}
      </select>
      <Sep />
      <Btn label="Bold (Ctrl+B)" active={s.bold} onClick={() => chain().toggleBold().run()}><Bold size={16} /></Btn>
      <Btn label="Italic (Ctrl+I)" active={s.italic} onClick={() => chain().toggleItalic().run()}><Italic size={16} /></Btn>
      <Btn label="Underline (Ctrl+U)" active={s.underline} onClick={() => chain().toggleUnderline().run()}><Underline size={16} /></Btn>
      <Sep />
      <Btn label="Bulleted list" active={s.bullet} onClick={() => chain().toggleBulletList().run()}><List size={16} /></Btn>
      <Btn label="Numbered list" active={s.ordered} onClick={() => chain().toggleOrderedList().run()}><ListOrdered size={16} /></Btn>
    </div>
  );
}
