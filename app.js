'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { repo: null, tab: 'code', branch: 'main', branches: [], path: '', filter: 'open' };
const A = {};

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
    o.innerHTML = `<div class="modal"><h3>${esc(title)}</h3>${inputs}<div class="row"><button class="btn" id="mc">Cancel</button><button class="btn primary" id="mo">${esc(okText)}</button></div></div>`;
    document.body.appendChild(o);
    const first = o.querySelector('input,textarea');
    if (first) first.focus();
    const close = (v) => { o.remove(); resolve(v); };
    o.querySelector('#mc').onclick = () => close(null);
    o.querySelector('#mo').onclick = () => close(fields.map((_, i) => o.querySelector('#mf' + i).value));
  });
}

const fmtDiff = (t) => `<pre class="code">${t.split('\n').map((l) => {
  let c = '';
  if (l.startsWith('+') && !l.startsWith('+++')) c = 'add';
  else if (l.startsWith('-') && !l.startsWith('---')) c = 'del';
  else if (l.startsWith('@@')) c = 'hunk';
  return `<span class="${c}">${esc(l)}</span>`;
}).join('\n')}</pre>`;

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const fn = A[t.dataset.act];
  if (fn) safe(() => fn(t.dataset.arg));
});
document.addEventListener('change', (e) => {
  const t = e.target.closest('[data-change]');
  if (t && A[t.dataset.change]) safe(() => A[t.dataset.change](t.value));
});

/* ---------- Home ---------- */
async function home() {
  S.repo = null;
  const repos = await call('repo:list');
  $('#main').innerHTML = `<div class="bar"><h2>Your repositories</h2><button class="btn primary" data-act="newRepo">+ New repository</button></div>` +
    (repos.length
      ? repos.map((r) => `<div class="card item" data-act="open" data-arg="${esc(r.name)}"><div><b class="link">${esc(r.name)}</b>${r.starred ? ' ⭐' : ''}<div class="muted">${esc(r.description || 'No description')}</div></div><div class="muted">${r.commits} commits</div></div>`).join('')
      : '<p class="muted">Abhi koi repository nahi hai. "New repository" dabao.</p>');
}
A.home = home;
A.newRepo = async () => {
  const m = await modal('New repository', [{ label: 'Repository name' }, { label: 'Description (optional)' }], 'Create');
  if (!m) return;
  const name = await call('repo:create', m[0], m[1]);
  await A.open(name);
};
async function refreshBranches() {
  const b = await call('repo:branches', S.repo);
  S.branches = b.all; S.branch = b.current;
}
A.open = async (name) => { S.repo = name; S.tab = 'code'; S.path = ''; await refreshBranches(); await render(); };

/* ---------- Repo page ---------- */
const TABS = [['code', 'Code'], ['commits', 'Commits'], ['issues', 'Issues'], ['prs', 'Pull requests'], ['search', 'Search']];
async function render() {
  const meta = await call('repo:meta', S.repo);
  $('#main').innerHTML = `<div class="bar"><div><a class="link" data-act="home">Repositories</a> / <b>${esc(S.repo)}</b></div><div><button class="btn" data-act="star">${meta.starred ? '⭐ Starred' : '☆ Star'}</button> <button class="btn danger" data-act="delRepo">Delete</button></div></div><div class="muted">${esc(meta.description || '')}</div><div class="tabs">${TABS.map(([k, l]) => `<a class="tab ${S.tab === k ? 'on' : ''}" data-act="tab" data-arg="${k}">${l}</a>`).join('')}</div><div id="tab"></div>`;
  await ({ code: tabCode, commits: tabCommits, issues: () => tabItems('issues'), prs: () => tabItems('prs'), search: tabSearch })[S.tab]();
}
A.tab = (k) => { S.tab = k; return render(); };
A.star = async () => { await call('repo:toggleStar', S.repo); await render(); };
A.delRepo = async () => {
  if (!confirm(`"${S.repo}" delete karna hai? Ye wapas nahi aayega.`)) return;
  await call('repo:delete', S.repo);
  await home();
};

/* ---------- Code ---------- */
async function tabCode() {
  const items = await call('repo:tree', S.repo, S.branch, S.path);
  const parts = S.path ? S.path.split('/') : [];
  const crumbs = [`<a class="link" data-act="cd" data-arg="">${esc(S.repo)}</a>`]
    .concat(parts.map((p, i) => `<a class="link" data-act="cd" data-arg="${esc(parts.slice(0, i + 1).join('/'))}">${esc(p)}</a>`)).join(' / ');
  let html = `<div class="toolbar"><select data-change="switchBranch">${S.branches.map((b) => `<option ${b === S.branch ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select><button class="btn" data-act="newBranch">+ Branch</button><span class="grow"></span><button class="btn" data-act="newFile">+ New file</button><button class="btn" data-act="upload" data-arg="files">Upload files</button><button class="btn" data-act="upload" data-arg="folder">Upload folder</button><button class="btn" data-act="openFolder">Open folder</button></div><div class="crumbs">${crumbs}</div><div class="card">`;
  if (S.path) html += `<div class="row2" data-act="cd" data-arg="${esc(parts.slice(0, -1).join('/'))}">📁 ..</div>`;
  html += items.map((i) => `<div class="row2" data-act="${i.type === 'tree' ? 'cd' : 'viewFile'}" data-arg="${esc(S.path ? S.path + '/' + i.name : i.name)}">${i.type === 'tree' ? '📁' : '📄'} ${esc(i.name)}</div>`).join('') || '<div class="muted pad">Folder khali hai</div>';
  html += '</div>';
  $('#tab').innerHTML = html;
  if (!S.path) {
    const rd = items.find((i) => /^readme(\.md|\.txt)?$/i.test(i.name));
    if (rd) {
      const f = await call('repo:file', S.repo, S.branch, rd.name);
      if (!f.binary) $('#tab').insertAdjacentHTML('beforeend', `<div class="card"><div class="cardhead">${esc(rd.name)}</div><pre class="code">${esc(f.content)}</pre></div>`);
    }
  }
}
A.cd = (p) => { S.path = p || ''; S.tab = 'code'; return render(); };
A.switchBranch = async (b) => { await call('repo:checkout', S.repo, b); S.branch = b; S.path = ''; await render(); };
A.newBranch = async () => {
  const m = await modal('New branch', [{ label: `Branch name (from ${S.branch})` }], 'Create');
  if (!m) return;
  await call('repo:newBranch', S.repo, m[0].trim(), S.branch);
  await refreshBranches(); S.path = ''; await render();
};
A.openFolder = () => call('repo:openFolder', S.repo);
A.upload = async (kind) => {
  const m = await modal('Upload', [{ label: 'Commit message', value: 'Add files' }, { label: 'Repo ke andar folder (optional)', value: S.path }], 'Choose & commit');
  if (!m) return;
  const done = await call('repo:upload', S.repo, kind, m[1], m[0]);
  if (done) toast('Upload ho gaya');
  await render();
};
A.newFile = async () => {
  const m = await modal('New file', [
    { label: 'File name (folder/file.txt)', value: S.path ? S.path + '/' : '' },
    { label: 'Content', type: 'textarea', rows: 12 },
    { label: 'Commit message', value: 'Add file' },
  ], 'Commit');
  if (!m) return;
  await call('repo:write', S.repo, m[0].trim(), m[1], m[2]);
  await render();
};
A.viewFile = async (p) => {
  const f = await call('repo:file', S.repo, S.branch, p);
  const dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn" data-act="cd" data-arg="${esc(dir)}">← Back</button><b>${esc(p)}</b><span class="grow"></span><button class="btn" data-act="editFile" data-arg="${esc(p)}">Edit</button><button class="btn danger" data-act="delFile" data-arg="${esc(p)}">Delete</button></div><div class="card">${f.binary ? '<div class="muted pad">Binary file hai, dikhai nahi de sakti.</div>' : `<pre class="code">${esc(f.content)}</pre>`}</div>`;
};
A.editFile = async (p) => {
  const f = await call('repo:file', S.repo, S.branch, p);
  if (f.binary) throw new Error('Binary file edit nahi hoti.');
  const m = await modal('Edit ' + p, [{ label: 'Content', type: 'textarea', rows: 16, value: f.content }, { label: 'Commit message', value: 'Update ' + p }], 'Commit');
  if (!m) return;
  await call('repo:write', S.repo, p, m[0], m[1]);
  await A.viewFile(p);
};
A.delFile = async (p) => {
  if (!confirm(`${p} delete karni hai?`)) return;
  await call('repo:deleteFile', S.repo, p, 'Delete ' + p);
  const dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
  await A.cd(dir);
};

/* ---------- Commits ---------- */
async function tabCommits() {
  const log = await call('repo:log', S.repo, S.branch);
  $('#tab').innerHTML = `<div class="muted" style="margin-bottom:8px">Branch: ${esc(S.branch)}</div><div class="card">${log.map((c) => `<div class="row2" data-act="showCommit" data-arg="${c.hash}"><b>${esc(c.subject)}</b><div class="muted">${esc(c.author)} · ${esc(c.date)} · ${c.hash.slice(0, 7)}</div></div>`).join('')}</div>`;
}
A.showCommit = async (h) => {
  const d = await call('repo:show', S.repo, h);
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn" data-act="tab" data-arg="commits">← Back</button><b>${h.slice(0, 7)}</b></div><div class="card">${fmtDiff(d)}</div>`;
};

/* ---------- Issues & Pull requests ---------- */
const KIND = { issues: 'Issue', prs: 'Pull request' };
async function tabItems(kind) {
  const items = await call('item:list', S.repo, kind);
  const shown = items.filter((i) => (S.filter === 'open' ? i.state === 'open' : i.state !== 'open')).reverse();
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn ${S.filter === 'open' ? 'primary' : ''}" data-act="filter" data-arg="open">Open</button><button class="btn ${S.filter === 'closed' ? 'primary' : ''}" data-act="filter" data-arg="closed">Closed</button><span class="grow"></span><button class="btn primary" data-act="newItem" data-arg="${kind}">+ New ${KIND[kind]}</button></div><div class="card">${shown.map((i) => `<div class="row2" data-act="showItem" data-arg="${kind}:${i.id}"><b>${esc(i.title)}</b> <span class="badge ${i.state}">${i.state}</span><div class="muted">#${i.id} · ${new Date(i.created).toLocaleString()}${i.source ? ` · ${esc(i.source)} → ${esc(i.target)}` : ''} · ${i.comments.length} comments</div></div>`).join('') || '<div class="muted pad">Kuch nahi hai</div>'}</div>`;
}
A.filter = (f) => { S.filter = f; return render(); };
A.newItem = async (kind) => {
  const fields = [{ label: 'Title' }, { label: 'Description', type: 'textarea' }];
  if (kind === 'prs') {
    if (S.branches.length < 2) throw new Error('PR ke liye kam se kam 2 branches chahiye. Pehle "+ Branch" banao.');
    const other = S.branches.find((b) => b !== S.branch) || S.branches[0];
    fields.push({ label: 'Source branch (jo merge karni hai)', type: 'select', options: S.branches, value: S.branch });
    fields.push({ label: 'Target branch (jisme merge hogi)', type: 'select', options: S.branches, value: S.branches.includes('main') && S.branch !== 'main' ? 'main' : other });
  }
  const m = await modal('New ' + KIND[kind], fields, 'Create');
  if (!m) return;
  if (kind === 'prs' && m[2] === m[3]) throw new Error('Source aur target alag hone chahiye.');
  await call('item:create', S.repo, kind, { title: m[0], body: m[1], source: m[2], target: m[3] });
  await render();
};
A.showItem = async (arg) => {
  const [kind, id] = arg.split(':');
  const it = (await call('item:list', S.repo, kind)).find((x) => x.id == id);
  let diff = '';
  if (kind === 'prs') { try { diff = await call('repo:diff', S.repo, it.target, it.source); } catch { diff = '(diff nahi mil paya)'; } }
  const btns = it.state === 'open'
    ? `${kind === 'prs' ? `<button class="btn primary" data-act="merge" data-arg="${id}">Merge</button>` : ''}<button class="btn" data-act="setState" data-arg="${kind}:${id}:closed">Close</button>`
    : it.state === 'closed' ? `<button class="btn" data-act="setState" data-arg="${kind}:${id}:open">Reopen</button>` : '';
  $('#tab').innerHTML = `<div class="toolbar"><button class="btn" data-act="tab" data-arg="${kind}">← Back</button><span class="grow"></span>${btns}<button class="btn" data-act="comment" data-arg="${kind}:${id}">Comment</button></div>
  <div class="card"><div class="cardhead">${esc(it.title)} <span class="badge ${it.state}">${it.state}</span> <span class="muted">#${it.id}${it.source ? ` · ${esc(it.source)} → ${esc(it.target)}` : ''}</span></div><div class="comment">${esc(it.body) || '<span class="muted">No description</span>'}</div>${it.comments.map((c) => `<div class="comment"><div class="muted">${new Date(c.created).toLocaleString()}</div>${esc(c.text)}</div>`).join('')}</div>
  ${kind === 'prs' ? `<div class="card"><div class="cardhead">Changes</div>${diff.trim() ? fmtDiff(diff) : '<div class="muted pad">Koi difference nahi</div>'}</div>` : ''}`;
};
A.comment = async (arg) => {
  const [kind, id] = arg.split(':');
  const m = await modal('Add comment', [{ label: 'Comment', type: 'textarea' }], 'Comment');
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
  if (!confirm('Is PR ko merge karna hai?')) return;
  await call('pr:merge', S.repo, id);
  await refreshBranches();
  toast('Merge ho gaya');
  await A.showItem('prs:' + id);
};

/* ---------- Search ---------- */
async function tabSearch() {
  $('#tab').innerHTML = `<div class="toolbar"><input id="q" class="grow" placeholder="Code me search karo (branch: ${esc(S.branch)})"><button class="btn primary" data-act="doSearch">Search</button></div><div id="res"></div>`;
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'Enter') safe(A.doSearch); });
}
A.doSearch = async () => {
  const q = $('#q').value.trim();
  if (!q) return;
  const r = await call('repo:search', S.repo, S.branch, q);
  $('#res').innerHTML = r.length ? `<div class="card"><pre class="code">${r.map(esc).join('\n')}</pre></div>` : '<p class="muted">Kuch nahi mila</p>';
};

safe(home);
