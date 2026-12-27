// Markdown → HTML: tabele w widoku na żywo oraz eksport.
import MarkdownIt from 'markdown-it';
import taskLists from 'markdown-it-task-lists';
import { api } from './api.js';
import { language } from './i18n.js';

// html: false — kod HTML z pliku jest pokazywany jako tekst, nigdy wykonywany.
const md = new MarkdownIt({ html: false, linkify: true }).use(taskLists);

const TYPES = { svg: 'image/svg+xml', jpg: 'image/jpeg', ico: 'image/x-icon' };

const isRemote = (src) => /^(?:https?|data|blob):/i.test(src);

async function readLocal(src, docPath) {
  let path = src;
  try { path = decodeURI(src); } catch { /* nazwa z dosłownym znakiem % */ }
  const ext = path.split('.').pop().toLowerCase();
  return new Blob([await api.readImage(docPath, path)], { type: TYPES[ext] ?? `image/${ext}` });
}

/** Adres obrazu, który można wyświetlić w oknie. */
export async function imageUrl(src, docPath) {
  return isRemote(src) ? src : URL.createObjectURL(await readLocal(src, docPath));
}

const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

/** Element z tabelą; obrazy lokalne doczytują się w tle. */
export function renderFragment(source, docPath) {
  const template = document.createElement('template');
  template.innerHTML = md.render(source);
  for (const img of template.content.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (isRemote(src)) continue;
    img.removeAttribute('src');
    imageUrl(src, docPath).then((url) => { img.src = url; }, () => img.classList.add('broken'));
  }
  return template.content;
}

/** Treść do eksportu z obrazami lokalnymi zapisanymi w środku. */
export async function renderExport(source, docPath) {
  const template = document.createElement('template');
  template.innerHTML = md.render(source);
  let missing = 0;
  await Promise.all([...template.content.querySelectorAll('img')].map(async (img) => {
    const src = img.getAttribute('src');
    if (isRemote(src)) return;
    try { img.src = await toDataUrl(await readLocal(src, docPath)); } catch { missing++; }
  }));
  return { html: template.innerHTML, missing };
}

export const DOC_CSS = `
.doc{font:16px/1.65 "Segoe UI",system-ui,sans-serif;color:#1f1f1f;overflow-wrap:break-word}
.doc h1,.doc h2,.doc h3,.doc h4,.doc h5,.doc h6{line-height:1.25;margin:1.5em 0 .5em;break-after:avoid}
.doc>:first-child{margin-top:0}
.doc h1{font-size:2em}.doc h2{font-size:1.5em}.doc h3{font-size:1.25em}
.doc a{color:#3d5a70}
.doc img{max-width:100%}
.doc code{font-family:"Cascadia Code",Consolas,monospace;font-size:.88em;background:#f1efed;padding:.15em .35em;border-radius:4px}
.doc pre{background:#f1efed;padding:1em;border-radius:8px;white-space:pre-wrap}
.doc pre code{padding:0;background:none}
.doc blockquote{margin:1em 0;padding:.1em 1em;border-left:3px solid #4a5f70;color:#555}
.doc table{border-collapse:collapse;margin:1em 0}
.doc th,.doc td{border:1px solid #cfcac6;padding:.4em .8em;text-align:left}
.doc th{background:#f1efed}
.doc tr,.doc img,.doc pre{break-inside:avoid}
.doc hr{border:0;border-top:1px solid #cfcac6;margin:2em 0}
.doc .task-list-item{list-style:none}
.doc .task-list-item input{margin:0 .5em 0 -1.4em}`;

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const htmlPage = (title, body) => `<!DOCTYPE html>
<html lang="${language()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>body{margin:0 auto;max-width:46rem;padding:3rem 1.5rem}${DOC_CSS}
</style>
</head>
<body class="doc">
${body}</body>
</html>
`;
