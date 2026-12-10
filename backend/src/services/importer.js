const path = require('path');
const { marked } = require('marked');
const { HttpError } = require('../utils/errors');

const ALLOWED_EXT = ['.txt', '.md', '.markdown'];
// Browsers report inconsistent MIME types for .md (often '' or octet-stream), so we accept those
// and rely on extension + content sniffing instead.
const ALLOWED_MIME = ['text/plain', 'text/markdown', 'text/x-markdown', 'application/octet-stream', ''];

const text = (value, marks) => (value ? [{ type: 'text', text: value, ...(marks?.length ? { marks } : {}) }] : []);

function inline(tokens = [], marks = []) {
  const out = [];
  for (const t of tokens) {
    switch (t.type) {
      case 'strong': out.push(...inline(t.tokens, [...marks, { type: 'bold' }])); break;
      case 'em': out.push(...inline(t.tokens, [...marks, { type: 'italic' }])); break;
      case 'del': out.push(...inline(t.tokens, [...marks, { type: 'strike' }])); break;
      case 'codespan': out.push(...text(t.text, [...marks, { type: 'code' }])); break;
      case 'link': {
        if (/^(https?:|mailto:)/i.test(t.href)) out.push(...inline(t.tokens, [...marks, { type: 'link', attrs: { href: t.href } }]));
        else out.push(...inline(t.tokens, marks));
        break;
      }
      case 'br': out.push({ type: 'hardBreak' }); break;
      case 'image': out.push(...text(t.text || t.href, marks)); break;
      case 'escape':
      case 'text':
        if (t.tokens?.length) out.push(...inline(t.tokens, marks));
        else out.push(...text(t.text.replace(/&(amp|lt|gt|quot|#39);/g, (m) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }[m])), marks));
        break;
      default: out.push(...text(t.raw ?? t.text ?? '', marks));
    }
  }
  return out;
}

function listItem(item) {
  const content = [];
  let leading = [];
  for (const t of item.tokens) {
    if (t.type === 'text' || t.type === 'paragraph') leading.push(...inline(t.tokens ?? [{ type: 'text', text: t.text }]));
    else {
      if (leading.length || !content.length) { content.push({ type: 'paragraph', ...(leading.length ? { content: leading } : {}) }); leading = []; }
      content.push(...blocks([t]));
    }
  }
  if (leading.length || !content.length) content.unshift({ type: 'paragraph', ...(leading.length ? { content: leading } : {}) });
  return { type: 'listItem', content };
}

function blocks(tokens) {
  const out = [];
  for (const t of tokens) {
    switch (t.type) {
      case 'heading':
        out.push({ type: 'heading', attrs: { level: Math.min(t.depth, 3) }, ...(t.tokens?.length ? { content: inline(t.tokens) } : {}) });
        break;
      case 'paragraph': {
        const c = inline(t.tokens);
        out.push({ type: 'paragraph', ...(c.length ? { content: c } : {}) });
        break;
      }
      case 'list':
        out.push({ type: t.ordered ? 'orderedList' : 'bulletList', content: t.items.map(listItem) });
        break;
      case 'blockquote': {
        const c = blocks(t.tokens);
        if (c.length) out.push({ type: 'blockquote', content: c });
        break;
      }
      case 'code':
        out.push({ type: 'codeBlock', ...(t.text ? { content: text(t.text) } : {}) });
        break;
      case 'hr': out.push({ type: 'horizontalRule' }); break;
      case 'space': break;
      default: {
        const raw = (t.raw ?? t.text ?? '').trim();
        if (raw) raw.split(/\n+/).forEach((line) => out.push({ type: 'paragraph', content: text(line) }));
      }
    }
  }
  return out;
}

function markdownToDoc(src) {
  const content = blocks(marked.lexer(src));
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}

function plainTextToDoc(src) {
  // Blank line separates paragraphs; single newlines become hard breaks.
  const content = src
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.replace(/^\n+|\n+$/g, ''))
    .filter((p) => p.trim())
    .map((p) => {
      const nodes = [];
      p.split('\n').forEach((line, i) => {
        if (i) nodes.push({ type: 'hardBreak' });
        nodes.push(...text(line));
      });
      return { type: 'paragraph', content: nodes };
    });
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}

/** Validates an uploaded file and converts it into { title, content } (TipTap JSON). */
function importFile(file) {
  if (!file) throw new HttpError(400, 'No file uploaded. Choose a .txt or .md file.');
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) throw new HttpError(415, 'Unsupported file type. Only .txt and .md files can be imported.');
  if (!ALLOWED_MIME.includes((file.mimetype || '').toLowerCase())) throw new HttpError(415, `Unsupported MIME type "${file.mimetype}".`);
  if (!file.buffer || file.buffer.length === 0) throw new HttpError(400, 'The file is empty.');
  if (file.buffer.includes(0)) throw new HttpError(415, 'The file appears to be binary, not text.');

  let src;
  try {
    src = new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
  } catch {
    throw new HttpError(422, 'The file is not valid UTF-8 text.');
  }
  src = src.replace(/^﻿/, '');
  if (!src.trim()) throw new HttpError(400, 'The file contains no text.');

  let content;
  try {
    content = ext === '.txt' ? plainTextToDoc(src) : markdownToDoc(src);
  } catch {
    throw new HttpError(422, 'Could not parse the file contents.');
  }
  const title = path.basename(file.originalname, ext).replace(/[_-]+/g, ' ').trim().slice(0, 200) || 'Imported document';
  return { title, content };
}

module.exports = { importFile, markdownToDoc, plainTextToDoc };
