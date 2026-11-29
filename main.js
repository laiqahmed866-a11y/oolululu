const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');

let win, ROOT, reposDir, dataFile;

/* ---------- Git helpers ---------- */
function gitPath() {
  if (app.isPackaged) {
    const p = path.join(process.resourcesPath, 'git', 'cmd', 'git.exe');
    if (fs.existsSync(p)) return p;
  }
  return 'git';
}

function git(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile(
      gitPath(),
      ['-c', 'core.quotepath=off', '-c', 'safe.directory=*', ...args],
      { cwd, maxBuffer: 50 * 1024 * 1024, windowsHide: true },
      (err, stdout, stderr) => {
        if (err) {
          if (err.code === 'ENOENT') return reject(new Error('Git engine nahi mila. Development me Git install karo; EXE me ye already bundled hota hai.'));
          return reject(new Error((stderr || stdout || err.message).toString().trim()));
        }
        resolve(stdout);
      }
    );
  });
}

function idArgs() {
  const u = load().settings;
  return ['-c', 'user.name=' + u.name, '-c', 'user.email=' + u.email];
}
const commit = (p, msg) => git(p, [...idArgs(), 'commit', '-m', msg || 'Update']);
async function commitIfChanged(p, msg) {
  await git(p, ['add', '-A']);
  if (!(await git(p, ['status', '--porcelain'])).trim()) throw new Error('Koi change nahi hua.');
  await commit(p, msg);
}

/* ---------- Data file (atomic save, corrupt-safe load) ---------- */
function load() {
  let d = {};
  if (fs.existsSync(dataFile)) {
    try { d = JSON.parse(fs.readFileSync(dataFile, 'utf8')); }
    catch {
      try { fs.renameSync(dataFile, dataFile + '.corrupt-' + Date.now()); } catch {}
      d = {};
    }
  }
  return { meta: d.meta || {}, issues: d.issues || {}, prs: d.prs || {}, settings: d.settings || { name: 'user', email: 'user@oolululu.local' } };
}
function save(d) {
  const tmp = dataFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, dataFile);
}

/* ---------- Validation ---------- */
function rp(name) {
  if (!/^[A-Za-z0-9._-]+$/.test(name || '') || name.startsWith('.')) throw new Error('Galat repo name.');
  return path.join(reposDir, name);
}
const isRepo = (n) => fs.existsSync(path.join(reposDir, n, '.git'));
function inside(base, rel) {
  const full = path.resolve(base, rel || '');
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error('Galat path.');
  if (full === path.join(base, '.git') || full.startsWith(path.join(base, '.git') + path.sep)) throw new Error('.git folder me kaam allowed nahi.');
  return full;
}
const R = (b) => { if (!b || String(b).startsWith('-')) throw new Error('Galat branch/ref.'); return String(b); };
const okRef = (x) => /^[A-Za-z0-9._\/-]+$/.test(x || '') && !String(x).startsWith('-');
const K = (k) => { if (k !== 'issues' && k !== 'prs') throw new Error('Galat type.'); return k; };
const HEX = (h) => { if (!/^[0-9a-f]{4,40}$/i.test(h || '')) throw new Error('Galat commit id.'); return h; };

const H = {};

/* ---------- Repositories ---------- */
H['repo:list'] = async () => {
  const db = load();
  const names = fs.readdirSync(reposDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^[A-Za-z0-9._-]+$/.test(d.name) && !d.name.startsWith('.') && isRepo(d.name))
    .map((d) => d.name);
  return Promise.all(names.map(async (n) => {
    let commits = 0, updated = '', ts = 0;
    try {
      const [c, l] = await Promise.all([
        git(rp(n), ['rev-list', '--count', 'HEAD']),
        git(rp(n), ['log', '-1', '--format=%cr%x1f%ct', 'HEAD']),
      ]);
      commits = parseInt(c) || 0;
      const x = l.trim().split('\x1f');
      updated = x[0]; ts = +x[1] || 0;
    } catch {}
    const m = db.meta[n] || {};
    return { name: n, description: m.description || '', starred: !!m.starred, pinned: !!m.pinned, watching: !!m.watching, commits, updated, ts, forkedFrom: m.forkedFrom || '' };
  }));
};

H['repo:create'] = async (name, desc) => {
  name = (name || '').trim();
  const p = rp(name);
  if (fs.existsSync(p)) throw new Error('Is naam ka repository pehle se hai.');
  fs.mkdirSync(p, { recursive: true });
  await git(p, ['init']);
  await git(p, ['symbolic-ref', 'HEAD', 'refs/heads/main']);
  fs.writeFileSync(path.join(p, 'README.md'), `# ${name}\n\n${desc || ''}\n`);
  await git(p, ['add', '-A']);
  await commit(p, 'Initial commit');
  const db = load();
  db.meta[name] = { description: desc || '', starred: false };
  save(db);
  return name;
};

H['repo:meta'] = (n) => {
  const db = load();
  const m = db.meta[n] || { description: '', starred: false };
  const forks = Object.values(db.meta).filter((x) => x && x.forkedFrom === n).length;
  return { ...m, forks };
};

H['repo:toggle'] = (n, key) => {
  if (!['starred', 'pinned', 'watching'].includes(key)) throw new Error('Galat option.');
  rp(n);
  const db = load();
  db.meta[n] = db.meta[n] || { description: '' };
  db.meta[n][key] = !db.meta[n][key];
  save(db);
};

H['repo:delete'] = (n) => {
  fs.rmSync(rp(n), { recursive: true, force: true, maxRetries: 3 });
  const db = load();
  delete db.meta[n]; delete db.issues[n]; delete db.prs[n];
  save(db);
};

H['repo:openFolder'] = (n) => shell.openPath(rp(n));

H['repo:rename'] = (n, nn) => {
  nn = (nn || '').trim();
  const to = rp(nn);
  if (nn === n) return nn;
  if (fs.existsSync(to)) throw new Error('Is naam ka repo pehle se hai.');
  fs.renameSync(rp(n), to);
  const db = load();
  for (const k of ['meta', 'issues', 'prs']) if (db[k][n]) { db[k][nn] = db[k][n]; delete db[k][n]; }
  for (const m of Object.values(db.meta)) if (m && m.forkedFrom === n) m.forkedFrom = nn;
  save(db);
  return nn;
};

H['repo:setDesc'] = (n, desc) => {
  rp(n);
  const db = load();
  db.meta[n] = db.meta[n] || {};
  db.meta[n].description = (desc || '').slice(0, 350);
  save(db);
};

H['repo:fork'] = (n) => {
  let name = n + '-fork', i = 2;
  while (fs.existsSync(path.join(reposDir, name))) name = `${n}-fork${i++}`;
  fs.cpSync(rp(n), path.join(reposDir, name), { recursive: true });
  const db = load();
  db.meta[name] = { description: (db.meta[n] || {}).description || '', forkedFrom: n };
  save(db);
  return name;
};

H['repo:zip'] = async (n, b) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: `${n}.zip`, filters: [{ name: 'ZIP', extensions: ['zip'] }] });
  if (r.canceled || !r.filePath) return false;
  await git(rp(n), ['archive', '--format=zip', '-o', r.filePath, R(b)]);
  return true;
};

/* ---------- Branches & tags ---------- */
H['repo:branches'] = async (n) => {
  const p = rp(n);
  const all = (await git(p, ['branch', '--format=%(refname:short)'])).split('\n').filter(Boolean);
  const current = (await git(p, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  return { all, current };
};

H['repo:branchList'] = async (n) => {
  const p = rp(n);
  const cur = (await git(p, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  const out = await git(p, ['for-each-ref', 'refs/heads', '--sort=-committerdate', '--format=%(refname:short)%1f%(objectname:short)%1f%(subject)%1f%(committerdate:relative)%1f%(authorname)']);
  const rows = out.split('\n').filter(Boolean).map((l) => {
    const [name, hash, subject, when, author] = l.split('\x1f');
    return { name, hash, subject, when, author, current: name === cur, ahead: 0, behind: 0 };
  });
  const base = rows.find((r) => r.name === 'main') ? 'main' : rows.find((r) => r.name === 'master') ? 'master' : '';
  for (const r of rows) {
    if (!base || r.name === base) continue;
    try {
      const [b, a] = (await git(p, ['rev-list', '--left-right', '--count', `${base}...${r.name}`])).trim().split(/\s+/);
      r.behind = +b || 0; r.ahead = +a || 0;
    } catch {}
  }
  return { rows, base };
};

H['repo:checkout'] = (n, b) => git(rp(n), ['checkout', R(b)]);

H['repo:newBranch'] = async (n, name, from) => {
  if (!okRef(name)) throw new Error('Galat branch name.');
  await git(rp(n), ['checkout', '-b', name, R(from)]);
};

H['repo:deleteBranch'] = async (n, name) => {
  if (!okRef(name)) throw new Error('Galat branch name.');
  await git(rp(n), ['branch', '-D', name]);
};

H['repo:tags'] = async (n) => {
  const out = await git(rp(n), ['for-each-ref', 'refs/tags', '--sort=-creatordate', '--format=%(refname:short)%1f%(creatordate:short)%1f%(contents)%1e']);
  return out.split('\x1e').map((r) => r.trim()).filter(Boolean).map((r) => {
    const [name, date, notes] = r.split('\x1f');
    return { name, date, notes: (notes || '').trim() };
  });
};

H['repo:newTag'] = async (n, name, notes, b) => {
  if (!okRef(name)) throw new Error('Galat tag name.');
  await git(rp(n), [...idArgs(), 'tag', '-a', name, '-m', notes && notes.trim() ? notes : name, R(b)]);
};

H['repo:deleteTag'] = async (n, name) => {
  if (!okRef(name)) throw new Error('Galat tag name.');
  await git(rp(n), ['tag', '-d', name]);
};

/* ---------- Code browsing ---------- */
H['repo:tree'] = async (n, b, p) => {
  const p0 = rp(n);
  const ref = p ? `${R(b)}:${p}` : R(b);
  const out = await git(p0, ['ls-tree', ref]);
  const items = out.split('\n').filter(Boolean).map((l) => {
    const [meta, name] = l.split('\t');
    return { name, type: meta.split(' ')[1] };
  }).sort((a, c) => (a.type === c.type ? a.name.localeCompare(c.name) : a.type === 'tree' ? -1 : 1));
  // one git process finds the last commit for every entry
  try {
    const log = await git(p0, ['log', '-n', '500', '--format=%x1e%s%x1f%cr', '--name-only', R(b), '--', p || '.']);
    const prefix = p ? p + '/' : '';
    const left = new Set(items.map((i) => i.name));
    const map = {};
    for (const rec of log.split('\x1e')) {
      if (!rec.trim()) continue;
      const lines = rec.split('\n');
      const [msg, when] = lines[0].split('\x1f');
      for (const f of lines.slice(1)) {
        if (!f || !f.startsWith(prefix)) continue;
        const nm = f.slice(prefix.length).split('/')[0];
        if (left.has(nm)) { map[nm] = { msg, when }; left.delete(nm); }
      }
      if (!left.size) break;
    }
    for (const it of items) if (map[it.name]) { it.msg = map[it.name].msg; it.when = map[it.name].when; }
  } catch {}
  return items;
};

H['repo:file'] = async (n, b, p) => {
  const out = await git(rp(n), ['show', `${R(b)}:${p}`]);
  if (out.includes('\0')) return { binary: true, content: '', size: out.length };
  return { binary: false, content: out.slice(0, 1000000), size: Buffer.byteLength(out) };
};

H['repo:files'] = async (n, b) => (await git(rp(n), ['ls-tree', '-r', '--name-only', R(b)])).split('\n').filter(Boolean);

H['repo:log'] = async (n, b, p) => {
  const args = ['log', R(b), '-n', '500', '--pretty=format:%H%x1f%an%x1f%ad%x1f%s', '--date=format:%Y-%m-%d %H:%M'];
  if (p) args.push('--', p);
  const out = await git(rp(n), args);
  return out.split('\n').filter(Boolean).map((l) => {
    const [hash, author, date, subject] = l.split('\x1f');
    return { hash, author, date, subject };
  });
};

H['repo:rangeLog'] = async (n, base, head) => {
  const out = await git(rp(n), ['log', `${R(base)}..${R(head)}`, '--pretty=format:%H%x1f%an%x1f%ad%x1f%s', '--date=format:%Y-%m-%d %H:%M']);
  return out.split('\n').filter(Boolean).map((l) => {
    const [hash, author, date, subject] = l.split('\x1f');
    return { hash, author, date, subject };
  });
};

H['repo:show'] = (n, hash) => git(rp(n), ['show', HEX(hash), '--stat', '--patch']);
H['repo:diff'] = (n, base, head) => git(rp(n), ['diff', `${R(base)}...${R(head)}`]);

H['repo:write'] = async (n, rel, content, msg) => {
  const p = rp(n);
  rel = String(rel || '').trim().replace(/^[\/\\]+/, '');
  if (!rel || /[\/\\]$/.test(rel)) throw new Error('File ka naam zaroori hai.');
  const full = inside(p, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  await commitIfChanged(p, msg);
};

H['repo:deleteFile'] = async (n, rel, msg) => {
  const p = rp(n);
  inside(p, rel);
  await git(p, ['rm', '-r', '-q', '--', rel]);
  await commit(p, msg);
};

H['repo:upload'] = async (n, kind, subdir, msg) => {
  const p = rp(n);
  const dest = inside(p, subdir || '');
  const r = await dialog.showOpenDialog(win, { properties: kind === 'folder' ? ['openDirectory', 'multiSelections'] : ['openFile', 'multiSelections'] });
  if (r.canceled || !r.filePaths.length) return false;
  fs.mkdirSync(dest, { recursive: true });
  for (const src of r.filePaths) {
    fs.cpSync(src, path.join(dest, path.basename(src)), {
      recursive: true,
      filter: (s) => !['.git', 'node_modules'].includes(path.basename(s)),
    });
  }
  await commitIfChanged(p, msg);
  return true;
};

H['repo:search'] = async (n, b, q) => {
  try {
    const out = await git(rp(n), ['grep', '-n', '-I', '-i', '-F', '-e', q, R(b), '--']);
    return out.split('\n').filter(Boolean).slice(0, 300).map((l) => (l.startsWith(b + ':') ? l.slice(b.length + 1) : l));
  } catch { return []; }
};

/* ---------- Repo stats ---------- */
H['repo:summary'] = async (n, b) => {
  const p = rp(n);
  const commits = parseInt(await git(p, ['rev-list', '--count', R(b)])) || 0;
  const branches = (await git(p, ['branch', '--format=%(refname:short)'])).split('\n').filter(Boolean).length;
  const tags = (await git(p, ['tag'])).split('\n').filter(Boolean).length;
  const l = (await git(p, ['log', '-1', '--format=%s%x1f%an%x1f%cr%x1f%h%x1f%H', b])).trim().split('\x1f');
  return { commits, branches, tags, latest: { subject: l[0], author: l[1], when: l[2], short: l[3], hash: l[4] }, path: p };
};

const LANGS = {
  js: ['JavaScript', '#f1e05a'], mjs: ['JavaScript', '#f1e05a'], ts: ['TypeScript', '#3178c6'], tsx: ['TypeScript', '#3178c6'],
  jsx: ['JavaScript', '#f1e05a'], py: ['Python', '#3572A5'], html: ['HTML', '#e34c26'], css: ['CSS', '#7057ff'],
  java: ['Java', '#b07219'], c: ['C', '#888888'], cpp: ['C++', '#f34b7d'], cs: ['C#', '#178600'], go: ['Go', '#00ADD8'],
  rs: ['Rust', '#dea584'], php: ['PHP', '#4F5D95'], rb: ['Ruby', '#cc342d'], kt: ['Kotlin', '#A97BFF'], swift: ['Swift', '#F05138'],
  sh: ['Shell', '#89e051'], dart: ['Dart', '#00B4AB'], lua: ['Lua', '#000080'],
};
H['repo:languages'] = async (n, b) => {
  const out = await git(rp(n), ['ls-tree', '-r', '-l', R(b)]);
  const tot = {};
  let sum = 0;
  for (const l of out.split('\n')) {
    if (!l) continue;
    const [meta, file] = l.split('\t');
    const size = parseInt(meta.trim().split(/\s+/)[3]) || 0;
    const L = LANGS[file.split('.').pop().toLowerCase()];
    if (!L) continue;
    tot[L[0]] = tot[L[0]] || { size: 0, color: L[1] };
    tot[L[0]].size += size; sum += size;
  }
  return Object.entries(tot).map(([name, v]) => ({ name, color: v.color, pct: sum ? (v.size * 100) / sum : 0 })).sort((a, b2) => b2.pct - a.pct);
};

H['repo:contributors'] = async (n, b) =>
  (await git(rp(n), ['shortlog', '-sn', R(b), '--'])).split('\n').filter(Boolean).map((l) => {
    const m = l.trim().match(/^(\d+)\s+(.*)$/);
    return { count: +m[1], name: m[2] };
  });

H['repo:activity'] = async (n, b) => {
  const out = await git(rp(n), ['log', R(b), '--since=12 weeks ago', '--format=%ct']);
  const weeks = Array(12).fill(0);
  const now = Date.now() / 1000;
  out.split('\n').filter(Boolean).forEach((t) => {
    const w = Math.floor((now - +t) / 604800);
    if (w >= 0 && w < 12) weeks[11 - w]++;
  });
  return weeks;
};

/* ---------- Issues & pull requests ---------- */
H['item:list'] = (n, kind) => load()[K(kind)][n] || [];

H['item:create'] = (n, kind, o) => {
  K(kind); rp(n);
  if (!o.title || !o.title.trim()) throw new Error('Title zaroori hai.');
  const db = load();
  const list = (db[kind][n] = db[kind][n] || []);
  const labels = (o.labels || '').split(',').map((x) => x.trim()).filter(Boolean);
  const it = { id: list.reduce((m, x) => Math.max(m, x.id), 0) + 1, title: o.title.trim(), body: o.body || '', state: 'open', created: new Date().toISOString(), author: db.settings.name, labels, comments: [] };
  if (kind === 'prs') {
    if (!o.source || !o.target) throw new Error('Source aur target branch chahiye.');
    it.source = o.source; it.target = o.target;
  }
  list.push(it);
  save(db);
  return it;
};

function findItem(db, n, kind, id) {
  const it = (db[K(kind)][n] || []).find((x) => x.id == id);
  if (!it) throw new Error('Item nahi mila.');
  return it;
}

H['item:comment'] = (n, kind, id, text) => {
  if (!text || !text.trim()) throw new Error('Comment khali hai.');
  const db = load();
  findItem(db, n, kind, id).comments.push({ text: text.trim(), created: new Date().toISOString(), author: db.settings.name });
  save(db);
};

H['item:state'] = (n, kind, id, state) => {
  if (!['open', 'closed'].includes(state)) throw new Error('Galat state.');
  const db = load();
  const it = findItem(db, n, kind, id);
  if (it.state === 'merged') throw new Error('Merged PR ki state nahi badal sakte.');
  it.state = state;
  save(db);
};

H['item:edit'] = (n, kind, id, title, body, labels) => {
  if (!title || !title.trim()) throw new Error('Title zaroori hai.');
  const db = load();
  const it = findItem(db, n, kind, id);
  it.title = title.trim(); it.body = body || '';
  if (typeof labels === 'string') it.labels = labels.split(',').map((x) => x.trim()).filter(Boolean);
  save(db);
};

H['pr:merge'] = async (n, id) => {
  const pr = findItem(load(), n, 'prs', id);
  if (pr.state !== 'open') throw new Error('PR open nahi hai.');
  const p = rp(n);
  await git(p, ['checkout', R(pr.target)]);
  try {
    await git(p, [...idArgs(), 'merge', '--no-ff', R(pr.source), '-m', `Merge PR #${pr.id}: ${pr.title}`]);
  } catch (e) {
    try { await git(p, ['merge', '--abort']); } catch {}
    throw new Error('Merge nahi ho paya (conflict ho sakta hai). ' + e.message);
  }
  const db = load();
  findItem(db, n, 'prs', id).state = 'merged';
  save(db);
};

/* ---------- Dashboard & global search ---------- */
H['dash:data'] = async () => {
  const db = load();
  const repos = await H['repo:list']();
  const issues = [], prs = [], activity = [];
  for (const r of repos) {
    (db.issues[r.name] || []).forEach((i) => issues.push({ ...i, repo: r.name }));
    (db.prs[r.name] || []).forEach((i) => prs.push({ ...i, repo: r.name }));
    try {
      const out = await git(rp(r.name), ['log', '-5', '--format=%h%x1f%an%x1f%cr%x1f%s%x1f%ct', 'HEAD']);
      out.split('\n').filter(Boolean).forEach((l) => {
        const [hash, author, when, subject, ct] = l.split('\x1f');
        activity.push({ repo: r.name, hash, author, when, subject, ct: +ct || 0 });
      });
    } catch {}
  }
  const byNew = (a, b) => new Date(b.created) - new Date(a.created);
  return { repos, issues: issues.sort(byNew), prs: prs.sort(byNew), activity: activity.sort((a, b) => b.ct - a.ct).slice(0, 10) };
};

H['dash:search'] = async (q) => {
  q = (q || '').trim();
  if (!q) return { repos: [], code: [], items: [] };
  const low = q.toLowerCase();
  const db = load();
  const all = await H['repo:list']();
  const repos = all.filter((r) => r.name.toLowerCase().includes(low) || (r.description || '').toLowerCase().includes(low));
  const items = [], code = [];
  for (const r of all) {
    for (const kind of ['issues', 'prs']) {
      (db[kind][r.name] || []).forEach((i) => {
        if (i.title.toLowerCase().includes(low) || (i.body || '').toLowerCase().includes(low)) items.push({ ...i, repo: r.name, kind });
      });
    }
    if (code.length >= 100) continue;
    try {
      const out = await git(rp(r.name), ['grep', '-n', '-I', '-i', '-F', '-e', q, 'HEAD', '--']);
      out.split('\n').filter(Boolean).slice(0, 25).forEach((l) => {
        const m = l.replace(/^HEAD:/, '').match(/^(.*?):(\d+):(.*)$/);
        if (m) code.push({ repo: r.name, path: m[1], line: +m[2], text: m[3].slice(0, 300) });
      });
    } catch {}
  }
  return { repos, code: code.slice(0, 100), items: items.slice(0, 50) };
};

/* ---------- Settings & misc ---------- */
H['settings:get'] = () => load().settings;
H['settings:set'] = (name, email) => {
  if (!name || !name.trim()) throw new Error('Naam zaroori hai.');
  const db = load();
  db.settings = { name: name.trim(), email: (email || '').trim() || 'user@oolululu.local' };
  save(db);
};

H['app:openExternal'] = (u) => {
  if (!/^https?:\/\//i.test(u || '')) throw new Error('Sirf http/https links allowed hain.');
  return shell.openExternal(u);
};

/* ---------- Window ---------- */
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 900, minHeight: 600, title: 'oolululu',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, 'index.html'));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    ROOT = path.join(app.getPath('documents'), 'oolululu');
    reposDir = path.join(ROOT, 'repos');
    dataFile = path.join(ROOT, 'oolululu-data.json');
    fs.mkdirSync(reposDir, { recursive: true });
    for (const key of Object.keys(H)) {
      ipcMain.handle(key, async (_e, ...args) => {
        try { return { ok: true, data: await H[key](...args) }; }
        catch (e) { return { ok: false, error: e.message }; }
      });
    }
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
