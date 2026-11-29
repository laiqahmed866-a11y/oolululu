'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { repo: null, tab: 'code', branch: 'main', branches: [], path: '', filter: 'open', user: { name: 'user' }, raw: false, hist: null, meta: {} };
const A = {};
const LABELS = { bug: '#d73a4a', documentation: '#0075ca', enhancement: '#a2eeef', question: '#d876e3', 'good first issue': '#7057ff', 'help wanted': '#008672' };

async function call(ch, ...a) {
  const r = await window.api(ch, ...a);
  if (!r.ok) throw new Error(r.error);
  return r.data;
}
function toast(msg, err) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
async function safe(fn) { try { return await fn(); } catch (e) { toast(e.message, true); } }
function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  for (const [n, v] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (s >= v) { const k = Math.floor(s / v); return `${k} ${n}${k > 1 ? 's' : ''} ago`; }
  }
}
const initial = (n) => esc((n || '?')[0].toUpperCase());

/* ---------- Markdown ---------- */
function md(src) {
  const blocks = [];
  src = String(src || '').replace(/\r/g, '').replace(/```[^\n]*\n([\s\S]*?)```/g, (_, c) => {
    blocks.push(`<pre class="code">${esc(c.replace(/\n$/, ''))}</pre>`);
    return `\u0000B${blocks.length - 1}\u0000`;
  });
  const inline = (t) => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '[image: $1]')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a class="link" data-act="ext" data-arg="$2">$1</a>');
  const out = []; let para = [], list = null;
  const fp = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  const fl = () => { if (list) { out.push(`<${list.t}>${list.items.map((i) => '<li>' + inline(i) + '</li>').join('')}</${list.t}>`); list = null; } };
  for (const l of src.split('\n')) {
    let m;
    if ((m = l.match(/^\u0000B(\d+)\u0000$/))) { fp(); fl(); out.push(blocks[m[1]]); }
    else if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { fp(); fl(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); }
    else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { fp(); fl(); out.push('<hr>'); }
    else if ((m = l.match(/^\s*[-*+]\s+(.*)$/))) { fp(); if (!list || list.t !== 'ul') { fl(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); }
    else if ((m = l.match(/^\s*\d+\.\s+(.*)$/))) { fp(); if (!list || list.t !== 'ol') { fl(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); }
    else if ((m = l.match(/^>\s?(.*)$/))) { fp(); fl(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); }
    else if (!l.trim()) { fp(); fl(); }
    else { fl(); para.push(l.trim()); }
  }
  fp(); fl();
  return out.join('\n');
}

const fmtDiff = (t) => `<pre class="code">${t.split('\n').map((l) => {
  let c = '';
  if (l.startsWith('+') && !l.startsWith('+++')) c = 'add';
  else if (l.startsWith('-') && !l.startsWith('---')) c = 'del';
  else if (l.startsWith('@@')) c = 'hunk';
  return `<span class="${c}">${esc(l)}</span>`;
}).join('\n')}</pre>`;

function chips(arr) {
  return (arr || []).map((l) => {
    const c = LABELS[l.toLowerCase()] || '#6e7781';
    const n = parseInt(c.slice(1), 16), lum = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
    return `<span class="chip" style="background:${c};color:${lum > 150 ? '#000' : '#fff'}">${esc(l)}</span>`;
  }).join('');
}

/* ---------- Modal ---------- */
function modal(title, fields, okText = 'OK') {
  return new Promise((resolve) => {
    const o = document.createElement('div');
    o.className = 'overlay';
    const inputs = fields.map((f, i) => {
      let el;
      if (f.type === 'textarea') el = `<textarea id="mf${i}" rows="${f.rows || 6}">${esc(f.value || '')}</textarea>`;
      else if (f.type === 'select') el = `<select id="mf${i}">${f.options.map((x) => `<option ${x === f.value ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
      else el = `<input id="mf${i}" value="${esc(f.value || '')}">`;
      return `<label>${esc(f.label)}</label>${el}`;
    }).join('');
    o.innerHTML = `<div class="modal"><h3>${esc(title)}</h3>${inputs}<div class="row"><button class="btn" id="mc">Cancel</button><button class="btn green" id="mo">${esc(okText)}</button></div></div>`;
    document.body.appendChild(o);
    const first = o.querySelector('input,textarea');
    if (first) first.focus();
    const close = (v) => { o.remove(); resolve(v); };
    o.querySelector('#mc').onclick = () => close(null);
    o.querySelector('#mo').onclick = () => close(fields.map((_, i) => o.querySelector('#mf' + i).value));
  });
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('details.dd')) document.querySelectorAll('details.dd[open]').forEach((d) => d.removeAttribute('open'));
  const t = e.target.closest('[data-act]');
  if (!t) return;
  document.querySelectorAll('details.dd[open]').forEach((d) => d.removeAttribute('open'));
  const fn = A[t.dataset.act];
  if (fn) safe(() => fn(t.dataset.arg));
});
document.addEventListener('change', (e) => {
  const t = e.target.closest('[data-change]');
  if (t && A[t.dataset.change]) safe(() => A[t.dataset.change](t.value));
});

/* ---------- Header, theme, profile ---------- */
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('theme', t); } catch {}
}
A.theme = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
function header() {
  $('#hdr').innerHTML = `<a class="logo" data-act="home">◆ <b>oolululu</b></a><span class="grow"></span><button class="icon" data-act="theme" title="Dark / Light">◐</button><button class="btn sm" data-act="newRepo">+ New repository</button><span class="avatar" data-act="profile" title="${esc(S.user.name)}">${initial(S.user.name)}</span>`;
}
A.profile = async () => {
  const m = await modal('Your profile (commits me ye naam use hoga)', [{ label: 'Name', value: S.user.name }, { label: 'Email', value: S.user.email }], 'Save');
  if (!m) return;
  await call('settings:set', m[0], m[1]);
  S.user = await call('settings:get');
  header();
  S.repo ? await render() : await home();
};
A.ext = (u) => call('app:openExternal', u);

/* ---------- Home ---------- */
async function home() {
  S.repo = null;
  const repos = await call('repo:list');
  $('#main').innerHTML = `<div class="toolbar"><h2 style="margin:0">Repositories</h2><span class="grow"></span><input id="rf" placeholder="Find a repository…"><button class="btn green" data-act="newRepo">New</button></div><div class="box" id="rl"></div>`;
  const draw = () => {
    const q = $('#rf').value.toLowerCase();
    const list = repos.filter((r) => r.name.toLowerCase().includes(q));
    $('#rl').innerHTML = list.map((r) => `<div class="rrow" data-act="open" data-arg="${esc(r.name)}"><div class="grow"><a class="link big">${esc(S.user.name)} / ${esc(r.name)}</a> <span class="badge">Local</span><div class="muted">${esc(r.description || '')}</div><div class="muted small">${r.starred ? '★ Starred · ' : ''}${r.commits} commits${r.updated ? ' · Updated ' + esc(r.updated) : ''}${r.forkedFrom ? ' · forked from ' + esc(r.forkedFrom) : ''}</div></div></div>`).join('') || '<div class="muted pad">Koi repository nahi mili. "New" dabao.</div>';
  };
  draw();
  $('#rf').addEventListener('input', draw);
}
A.home = home;
A.newRepo = async () => {
  const m = await modal('Create a new repository', [{ label: 'Repository name' }, { label: 'Description (optional)' }], 'Create repository');
  if (!m) return;
  await A.open(await call('repo:create', m[0], m[1]));
};
async function refreshBranches() {
  const b = await call('repo:branches', S.repo);
  S.branches = b.all; S.branch = b.current;
}
A.open = async (name) => { S.repo = name; S.tab = 'code'; S.path = ''; S.hist = null; await refreshBranches(); await render(); };

/* ---------- Repo shell ---------- */
async function render() {
  const [meta, issues, prs] = await Promise.all([call('repo:meta', S.repo), call('item:list', S.repo, 'issues'), call('item:list', S.repo, 'prs')]);
  S.meta = meta;
  const oi = issues.filter((i) => i.state === 'open').length, op = prs.filter((i) => i.state === 'open').length;
  const tabs = [['code', 'Code'], ['issues', 'Issues', oi], ['prs', 'Pull requests', op], ['releases', 'Releases'], ['insights', 'Insights'], ['search', 'Search'], ['settings', 'Settings']];
  $('#main').innerHTML = `<div class="repohead"><div class="title"><a class="link" data-act="home">${esc(S.user.name)}</a> / <b class="link" data-act="cd" data-arg="">${esc(S.repo)}</b> <span class="badge">Local</span>${meta.forkedFrom ? ` <span class="muted small">forked from ${esc(meta.forkedFrom)}</span>` : ''}</div><div><button class="btn sm" data-act="fork">⑂ Fork</button> <button class="btn sm" data-act="star">${meta.starred ? '★ Starred' : '☆ Star'} <span class="count">${meta.starred ? 1 : 0}</span></button></div></div><nav class="tabs">${tabs.map(([k, l, c]) => `<a class="tab ${S.tab === k || (k === 'code' && S.tab === 'commits') ? 'on' : ''}" data-act="tab" data-arg="${k}">${l}${c ? ` <span class="count">${c}</span>` : ''}</a>`).join('')}</nav><div id="tab"></div>`;
  await ({ code: tabCode, commits: tabCommits, issues: () => tabItems('issues'), prs: () => tabItems('prs'), releases: tabReleases, insights: tabInsights, search: tabSearch, settings: tabSettings })[S.tab]();
}
A.tab = (k) => { S.tab = k; S.hist = null; return render(); };
A.star = async () => { await call('repo:toggleStar', S.repo); await render(); };
A.fork = async () => {
  if (!confirm(`"${S.repo}" ka fork banana hai?`)) return;
  const n = await call('repo:fork', S.repo);
  toast('Fork ban gaya: ' + n);
  await A.open(n);
};
A.delRepo = async () => {
  if (!confirm(`"${S.repo}" delete karna hai? Ye wapas nahi aayega.`)) return;
  await call('repo:delete', S.repo);
  await home();
};

/* ---------- Code ---------- */
async function tabCode() {
  const [items, sum, langs, tags] = await Promise.all([
    call('repo:tree', S.repo, S.branch, S.path), call('repo:summary', S.repo, S.branch),
    call('repo:languages', S.repo, S.branch), call('repo:tags', S.repo)]);
  const parts = S.path ? S.path.split('/') : [];
  const crumbs = parts.map((p, i) => `<a class="link" data-act="cd" data-arg="${esc(parts.slice(0, i + 1).join('/'))}">${esc(p)}</a>`).join(' / ');
  const L = sum.latest;
  let html = `<div class="toolbar"><select data-change="switchBranch">${S.branches.map((b) => `<option ${b === S.branch ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select><button class="btn sm" data-act="newBranch">⑂ ${sum.branches} Branch${sum.branches > 1 ? 'es' : ''} (+)</button><a class="link small" data-act="tab" data-arg="releases">🏷 ${sum.tags} Tags</a><span class="grow"></span><button class="btn" data-act="goFile">Go to file</button>
  <details class="dd"><summary class="btn">Add file ▾</summary><div class="menu"><a data-act="newFile">Create new file</a><a data-act="upload" data-arg="files">Upload files</a><a data-act="upload" data-arg="folder">Upload folder</a></div></details>
  <details class="dd"><summary class="btn green">&lt;&gt; Code ▾</summary><div class="menu"><div class="info">Location:<br>${esc(sum.path)}</div><a data-act="openFolder">Open folder in Explorer</a><a data-act="zip">Download ZIP</a></div></details></div>`;
  if (crumbs) html += `<div class="crumbs"><a class="link" data-act="cd" data-arg="">${esc(S.repo)}</a> / ${crumbs}</div>`;
  html += `<div class="layout"><div><div class="box"><div class="lastc"><span class="avatar sm">${initial(L.author)}</span><b>${esc(L.author)}</b> <span class="muted ellip">${esc(L.subject)}</span><span class="grow"></span><span class="muted small">${esc(L.short)} · ${esc(L.when)}</span> <a class="link" data-act="tab" data-arg="commits">🕒 ${sum.commits} Commits</a></div>`;
  if (S.path) html += `<div class="frow" data-act="cd" data-arg="${esc(parts.slice(0, -1).join('/'))}"><span>📁 ..</span><span></span><span></span></div>`;
  html += items.map((i) => `<div class="frow" data-act="${i.type === 'tree' ? 'cd' : 'viewFile'}" data-arg="${esc(S.path ? S.path + '/' + i.name : i.name)}"><span>${i.type === 'tree' ? '📁' : '📄'} ${esc(i.name)}</span><span class="fmsg muted">${esc(i.msg || '')}</span><span class="fwhen muted">${esc(i.when || '')}</span></div>`).join('') || '<div class="muted pad">Ye folder khali hai</div>';
  html += '</div>';
  const rd = !S.path && items.find((i) => /^readme(\.md|\.txt)?$/i.test(i.name));
  if (rd) {
    const f = await call('repo:file', S.repo, S.branch, rd.name);
    if (!f.binary) html += `<div class="box"><div class="boxhead">📖 ${esc(rd.name)}</div><div class="md">${md(f.content)}</div></div>`;
  }
  html += `</div><aside><div class="side"><h3>About</h3><p>${esc(S.meta.description) || '<span class="muted">No description provided.</span>'}</p><div class="muted small">★ ${S.meta.starred ? 1 : 0} stars · ⑂ ${S.meta.forkedFrom ? 'forked' : 'original'}</div></div>
  <div class="side"><h3>Releases</h3>${tags.length ? `<a class="link" data-act="tab" data-arg="releases">🏷 ${esc(tags[0].name)}</a> <span class="count">${tags.length}</span>` : '<span class="muted">No releases published</span>'}</div>
  <div class="side"><h3>Languages</h3>${langs.length ? `<div class="langbar">${langs.map((l) => `<span style="background:${l.color};width:${l.pct}%"></span>`).join('')}</div>${langs.map((l) => `<span class="small" style="margin-right:12px"><span class="dot" style="background:${l.color}"></span><b>${esc(l.name)}</b> <span class="muted">${l.pct.toFixed(1)}%</span></span>`).join('')}` : '<span class="muted">—</span>'}</div></aside></div>`;
  $('#tab').innerHTML = html;
}
A.cd = (p) => { S.path = p || ''; S.tab = 'code'; return render(); };
A.switchBranch = async (b) => { await call('repo:checkout', S.repo, b); S.branch = b; S.path = ''; await render(); };
A.newBranch = async () => {
  const m = await modal('Create a branch', [{ label: `New branch name (from ${S.branch})` }], 'Create branch');
  if (!m) return;
  await call('repo:newBranch', S.repo, m[0].trim(), S.branch);
  await refreshBranches(); S.path = ''; await render();
};
A.openFolder = () => call('repo:openFolder', S.repo);
A.zip = async () => { if (await call('repo:zip', S.repo, S.branch)) toast('ZIP save ho gayi'); };
A.upload = async (kind) => {
  const m = await modal('Upload', [{ label: 'Commit message', value: 'Add files' }, { label: 'Repo ke andar folder (optional)', value: S.path }], 'Choose files & commit');
  if (!m) return;
  if (await call('repo:upload', S.repo, kind, m[1], m[0])) toast('Upload ho gaya');
  await render();
};
A.newFile = async () => {
  const m = await modal('Create new file', [
    { label: 'Name your file (folder/file.txt)', value: S.path ? S.path + '/' : '' },
    { label: 'Content', type: 'textarea', rows: 12 },
    { label: 'Commit message', value: 'Create new file' }], 'Commit new file');
  if (!m) return;
  await call('repo:write', S.repo, m[0].trim(), m[1], m[2]);
  await render();
};
A.goFile = async () => {
  const files = await call('repo:files', S.repo, S.branch);
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = '<div class="modal"><input id="pf" placeholder="Go to file"><div id="pl" class="pl"></div></div>';
  document.body.appendChild(o);
  const draw = () => {
    const q = $('#pf').value.toLowerCase();
    $('#pl').innerHTML = files.filter((f) => f.toLowerCase().includes(q)).slice(0, 50).map((f) => `<div class="row2" data-f="${esc(f)}">📄 ${esc(f)}</div>`).join('');
  };
  draw(); $('#pf').focus();
  $('#pf').addEventListener('input', draw);
  o.addEventListener('click', (e) => {
    const r = e.target.closest('[data-f]');
    if (r) { o.remove(); safe(() => A.viewFile(r.dataset.f)); } else if (e.target === o) o.remove();
  });
};
A.viewFile = async (p) => {
  const f = await call('repo:file', S.repo, S.branch, p);
  const isMd = /\.md$/i.test(p);
  const dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
  const lines = f.content.split('\n').slice(0, 3000);
  const body = f.binary ? '<div class="muted pad">Binary file hai, dikhai nahi de sakti.</div>'
    : isMd && !S.raw ? `<div class="md">${md(f.content)}</div>`
    : `<table class="blob">${lines.map((l, i) => `<tr><td class="num">${i + 1}</td><td class="src">${esc(l)}</td></tr>`).join('')}</table>`;
  $('#tab').innerHTML = `<div class="crumbs"><a class="link" data-act="cd" data-arg="">${esc(S.repo)}</a> / ${p.split('/').map((x, i, a) => i < a.length - 1 ? `<a class="link" data-act="cd" data-arg="${esc(a.slice(0, i + 1).join('/'))}">${esc(x)}</a>` : `<b>${esc(x)}</b>`).join(' / ')}</div>
  <div class="box"><div class="boxhead"><span class="muted">${f.binary ? 'binary' : lines.length + ' lines'}</span><span class="grow"></span>${isMd ? `<button class="btn sm" data-act="toggleRaw" data-arg="${esc(p)}">${S.raw ? 'Preview' : 'Code'}</button>` : ''}<button class="btn sm" data-act="copy" data-arg="${esc(p)}">Copy</button><button class="btn sm" data-act="fileHistory" data-arg="${esc(p)}">History</button><button class="btn sm" data-act="editFile" data-arg="${esc(p)}">Edit</button><button class="btn sm danger" data-act="delFile" data-arg="${esc(p)}">Delete</button></div>${body}</div>`;
};
A.toggleRaw = (p) => { S.raw = !S.raw; return A.viewFile(p); };
A.copy = async (p) => { const f = await call('repo:file', S.repo, S.branch, p); await navigator.clipboard.writeText(f.content); toast('Copy ho gaya'); };
A.fileHistory = (p) => { S.hist = p; S.tab = 'commits'; return render(); };
A.editFile = async (p) => {
  const f = await call('repo:file', S.repo, S.branch, p);
  if (f.binary) throw new Error('Binary file edit nahi hoti.');
  const m = await modal('Editing ' + p, [{ label: 'Content', type: 'textarea', rows: 16, value: f.content }, { label: 'Commit message', value: 'Update ' + p }], 'Commit changes');
  if (!m) return;
  await call('repo:write', S.repo, p, m[0], m[1]);
  await A.viewFile(p);
};
A.delFile = async (p) => {
  if (!confirm(`${p} delete karni hai?`)) return;
  await call('repo:deleteFile', S.repo, p, 'Delete ' + p);
  await A.cd(p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
};

/* ---------- Commits ---------- */
async function tabCommits() {
  const log = await call('repo:log', S.repo, S.branch, S.hist);
  const groups = {};
  log.forEach((c) => (groups[c.date.slice(0, 10)] = groups[c.date.slice(0, 10)] || []).push(c));
  $('#tab').innerHTML = `<h3 style="margin-top:0">Commits ${S.hist ? '· ' + esc(S.hist) : ''} <span class="muted small">(${esc(S.branch)})</span></h3>` +
    Object.entries(groups).map(([d, cs]) => `<div class="muted" style="margin:12px 0 6px">Commits on ${d}</div><div class="box">${cs.map((c) => `<div class="crow" data-act="showCommit" data-arg="${c.hash}"><div class="grow"><b>${esc(c.subject)}</b><div class="muted small"><span class="avatar sm">${initial(c.author)}</span>${esc(c.author)} committed at ${esc(c.date.slice(11))}</div></div><code class="muted">${c.hash.slice(0, 7)}</code></div>`).join('')}</div>`).join('');
}
A.showCommit = async (h) => {
  const d = await call('repo:show', S.repo, h);
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn" data-act="tab" data-arg="commits">← Commits</button><b>${h.slice(0, 7)}</b></div><div class="box">${fmtDiff(d)}</div>`;
};

/* ---------- Issues & Pull requests ---------- */
const KIND = { issues: 'Issue', prs: 'Pull request' };
const ICON = { issues: { open: '◎', closed: '✔' }, prs: { open: '⇄', merged: '⑃', closed: '✖' } };
async function tabItems(kind) {
  const items = await call('item:list', S.repo, kind);
  const open = items.filter((i) => i.state === 'open'), closed = items.filter((i) => i.state !== 'open');
  const shown = (S.filter === 'open' ? open : closed).slice().reverse();
  $('#tab').innerHTML = `<div class="toolbar"><span class="grow"></span><button class="btn green" data-act="newItem" data-arg="${kind}">New ${KIND[kind].toLowerCase()}</button></div><div class="box"><div class="boxhead"><a class="link" style="${S.filter === 'open' ? 'color:var(--text)' : ''}" data-act="filter" data-arg="open">◎ ${open.length} Open</a><a class="link" style="margin-left:12px;${S.filter === 'closed' ? 'color:var(--text)' : ''}" data-act="filter" data-arg="closed">✔ ${closed.length} Closed</a></div>${shown.map((i) => `<div class="irow" data-act="showItem" data-arg="${kind}:${i.id}"><span class="ic ${i.state}">${ICON[kind][i.state] || '◎'}</span><div><b>${esc(i.title)}</b> ${chips(i.labels)}<div class="muted small">#${i.id} ${i.state === 'open' ? 'opened' : i.state} ${ago(i.created)} by ${esc(i.author || S.user.name)}${i.source ? ` · ${esc(i.source)} → ${esc(i.target)}` : ''} · 💬 ${i.comments.length}</div></div></div>`).join('') || `<div class="muted pad" style="text-align:center">Koi ${KIND[kind].toLowerCase()} nahi hai</div>`}</div>`;
}
A.filter = (f) => { S.filter = f; return render(); };
A.newItem = async (kind) => {
  const fields = [{ label: 'Title' }, { label: 'Description (Markdown chalta hai)', type: 'textarea', rows: 8 }];
  if (kind === 'prs') {
    if (S.branches.length < 2) throw new Error('PR ke liye kam se kam 2 branches chahiye. Pehle Code tab me branch banao.');
    const other = S.branches.find((b) => b !== S.branch) || S.branches[0];
    fields.push({ label: 'Compare (source branch)', type: 'select', options: S.branches, value: S.branch });
    fields.push({ label: 'Base (target branch)', type: 'select', options: S.branches, value: S.branches.includes('main') && S.branch !== 'main' ? 'main' : other });
  }
  fields.push({ label: 'Labels (comma se: bug, enhancement, question, documentation, help wanted)' });
  const m = await modal('New ' + KIND[kind].toLowerCase(), fields, 'Submit new ' + KIND[kind].toLowerCase());
  if (!m) return;
  if (kind === 'prs' && m[2] === m[3]) throw new Error('Source aur target alag hone chahiye.');
  await call('item:create', S.repo, kind, { title: m[0], body: m[1], source: m[2], target: m[3], labels: m[kind === 'prs' ? 4 : 2] });
  await render();
};
const cbox = (author, when, text) => `<div class="cbox"><span class="avatar" style="cursor:default">${initial(author)}</span><div class="body"><div class="head"><b>${esc(author)}</b> commented ${ago(when)}</div><div class="md" style="padding:12px 16px">${md(text) || '<span class="muted">No description provided.</span>'}</div></div></div>`;
A.showItem = async (arg) => {
  const [kind, id] = arg.split(':');
  const it = (await call('item:list', S.repo, kind)).find((x) => x.id == id);
  let diff = '';
  if (kind === 'prs') { try { diff = await call('repo:diff', S.repo, it.target, it.source); } catch { diff = '(diff nahi mil paya)'; } }
  const open = it.state === 'open';
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn sm" data-act="tab" data-arg="${kind}">← Back</button><span class="grow"></span><button class="btn sm" data-act="editItem" data-arg="${arg}">Edit</button></div>
  <h2 style="margin:0 0 8px;font-weight:400">${esc(it.title)} <span class="muted">#${it.id}</span></h2>
  <div style="margin-bottom:16px"><span class="state ${it.state}">${it.state === 'open' ? 'Open' : it.state === 'merged' ? 'Merged' : 'Closed'}</span> <span class="muted">${esc(it.author || S.user.name)} ${kind === 'prs' ? `wants to merge <code>${esc(it.source)}</code> into <code>${esc(it.target)}</code>` : 'opened this issue'} · ${ago(it.created)}</span> ${chips(it.labels)}</div>
  ${cbox(it.author || S.user.name, it.created, it.body)}${it.comments.map((c) => cbox(c.author || S.user.name, c.created, c.text)).join('')}
  ${kind === 'prs' && open ? `<div class="mergebox"><button class="btn green" data-act="merge" data-arg="${id}">Merge pull request</button><span class="muted">${esc(it.source)} → ${esc(it.target)}</span></div>` : ''}
  <div class="toolbar"><button class="btn green" data-act="comment" data-arg="${arg}">Comment</button>${open ? `<button class="btn" data-act="setState" data-arg="${arg}:closed">Close ${kind === 'prs' ? 'pull request' : 'issue'}</button>` : it.state === 'closed' ? `<button class="btn" data-act="setState" data-arg="${arg}:open">Reopen</button>` : ''}</div>
  ${kind === 'prs' ? `<div class="box"><div class="boxhead">Files changed</div>${diff.trim() ? fmtDiff(diff) : '<div class="muted pad">Koi difference nahi</div>'}</div>` : ''}`;
};
A.editItem = async (arg) => {
  const [kind, id] = arg.split(':');
  const it = (await call('item:list', S.repo, kind)).find((x) => x.id == id);
  const m = await modal('Edit', [{ label: 'Title', value: it.title }, { label: 'Description', type: 'textarea', rows: 8, value: it.body }], 'Save');
  if (!m) return;
  await call('item:edit', S.repo, kind, id, m[0], m[1]);
  await A.showItem(arg);
};
A.comment = async (arg) => {
  const [kind, id] = arg.split(':');
  const m = await modal('Add a comment', [{ label: 'Comment (Markdown chalta hai)', type: 'textarea', rows: 8 }], 'Comment');
  if (!m) return;
  await call('item:comment', S.repo, kind, id, m[0]);
  await A.showItem(arg);
};
A.setState = async (arg) => {
  const [kind, id, state] = arg.split(':');
  await call('item:state', S.repo, kind, id, state);
  await A.showItem(`${kind}:${id}`);
};
A.merge = async (id) => {
  if (!confirm('Is pull request ko merge karna hai?')) return;
  await call('pr:merge', S.repo, id);
  await refreshBranches();
  toast('Merge ho gaya');
  await A.showItem('prs:' + id);
};

/* ---------- Releases, Insights, Search, Settings ---------- */
async function tabReleases() {
  const tags = await call('repo:tags', S.repo);
  $('#tab').innerHTML = `<div class="toolbar"><h3 style="margin:0">Releases</h3><span class="grow"></span><button class="btn green" data-act="newRelease">Draft a new release</button></div>${tags.map((t) => `<div class="box"><div class="boxhead">🏷 ${esc(t.name)} <span class="muted small">${esc(t.date)}</span></div><div class="md">${md(t.notes)}</div></div>`).join('') || '<div class="muted pad">Abhi koi release nahi hai.</div>'}`;
}
A.newRelease = async () => {
  const m = await modal(`New release (branch: ${S.branch})`, [{ label: 'Tag (jaise v1.0.0)' }, { label: 'Release notes', type: 'textarea', rows: 8 }], 'Publish release');
  if (!m) return;
  await call('repo:newTag', S.repo, m[0].trim(), m[1], S.branch);
  await render();
};
async function tabInsights() {
  const [cs, sum] = await Promise.all([call('repo:contributors', S.repo, S.branch), call('repo:summary', S.repo, S.branch)]);
  const max = Math.max(1, ...cs.map((c) => c.count));
  $('#tab').innerHTML = `<h3 style="margin-top:0">Contributors</h3><p class="muted">${sum.commits} commits on ${esc(S.branch)}</p><div class="box">${cs.map((c) => `<div class="crow"><span class="avatar sm">${initial(c.name)}</span><b style="width:180px">${esc(c.name)}</b><div class="bar grow"><div class="fill" style="width:${(c.count * 100) / max}%"></div></div><span class="muted">${c.count} commits</span></div>`).join('')}</div>`;
}
async function tabSearch() {
  $('#tab').innerHTML = `<div class="toolbar"><input id="q" style="max-width:none;flex:1" placeholder="Code me search karo (branch: ${esc(S.branch)})"><button class="btn green" data-act="doSearch">Search</button></div><div id="res"></div>`;
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') safe(A.doSearch); });
}
A.doSearch = async () => {
  const q = $('#q').value.trim();
  if (!q) return;
  const r = await call('repo:search', S.repo, S.branch, q);
  $('#res').innerHTML = r.length ? `<div class="box"><div class="boxhead">${r.length} results</div><pre class="code">${r.map(esc).join('\n')}</pre></div>` : '<p class="muted">Kuch nahi mila</p>';
};
async function tabSettings() {
  $('#tab').innerHTML = `<div class="box pad"><h3 style="margin-top:0">Repository name</h3><div class="toolbar" style="margin:0"><input id="rn" value="${esc(S.repo)}"><button class="btn" data-act="rename">Rename</button></div></div>
  <div class="box pad"><h3 style="margin-top:0">Description</h3><div class="toolbar" style="margin:0"><input id="rd" value="${esc(S.meta.description || '')}"><button class="btn" data-act="saveDesc">Save</button></div></div>
  <div class="box pad danger-box"><h3 style="margin-top:0;color:var(--red)">Danger zone</h3><button class="btn danger" data-act="delRepo">Delete this repository</button></div>`;
}
A.rename = async () => { S.repo = await call('repo:rename', S.repo, $('#rn').value); toast('Rename ho gaya'); await render(); };
A.saveDesc = async () => { await call('repo:setDesc', S.repo, $('#rd').value); toast('Save ho gaya'); await render(); };

/* ---------- Start ---------- */
(async () => {
  let t = null;
  try { t = localStorage.getItem('theme'); } catch {}
  setTheme(t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  await safe(async () => { S.user = await call('settings:get'); header(); await home(); });
})();
