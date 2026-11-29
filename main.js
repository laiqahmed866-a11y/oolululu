const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');

let win, ROOT, reposDir, dataFile;

function gitPath() {
  if (app.isPackaged) {
    const p = path.join(process.resourcesPath, 'git', 'cmd', 'git.exe');
    if (fs.existsSync(p)) return p;
  }
  return 'git';
}

function git(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile(gitPath(), ['-c', 'core.quotepath=off', ...args], { cwd, maxBuffer: 50 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        if (err.code === 'ENOENT') return reject(new Error('Git engine nahi mila. Development me Git install karo; EXE me ye already bundled hota hai.'));
        return reject(new Error((stderr || stdout || err.message).toString().trim()));
      }
      resolve(stdout);
    });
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

function load() {
  let d = {};
  try { d = JSON.parse(fs.readFileSync(dataFile, 'utf8')); } catch {}
  return { meta: d.meta || {}, issues: d.issues || {}, prs: d.prs || {}, settings: d.settings || { name: 'user', email: 'user@oolululu.local' } };
}
const save = (d) => fs.writeFileSync(dataFile, JSON.stringify(d, null, 2));

function rp(name) {
  if (!/^[A-Za-z0-9._-]+$/.test(name || '') || name.startsWith('.')) throw new Error('Galat repo name.');
  return path.join(reposDir, name);
}
function inside(base, rel) {
  const full = path.resolve(base, rel || '');
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error('Galat path.');
  if (full === path.join(base, '.git') || full.startsWith(path.join(base, '.git') + path.sep)) throw new Error('.git folder me kaam allowed nahi.');
  return full;
}

const H = {};

H['repo:list'] = async () => {
  const db = load();
  const names = fs.readdirSync(reposDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const out = [];
  for (const n of names) {
    let commits = 0, updated = '';
    try {
      commits = parseInt(await git(rp(n), ['rev-list', '--count', 'HEAD'])) || 0;
      updated = (await git(rp(n), ['log', '-1', '--format=%cr', 'HEAD'])).trim();
    } catch {}
    const m = db.meta[n] || {};
    out.push({ name: n, description: m.description || '', starred: !!m.starred, commits, updated, forkedFrom: m.forkedFrom || '' });
  }
  return out;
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

H['repo:meta'] = (n) => load().meta[n] || { description: '', starred: false };

H['repo:toggleStar'] = (n) => {
  const db = load();
  db.meta[n] = db.meta[n] || { description: '' };
  db.meta[n].starred = !db.meta[n].starred;
  save(db);
};

H['repo:delete'] = (n) => {
  fs.rmSync(rp(n), { recursive: true, force: true });
  const db = load();
  delete db.meta[n]; delete db.issues[n]; delete db.prs[n];
  save(db);
};

H['repo:openFolder'] = (n) => shell.openPath(rp(n));

H['repo:branches'] = async (n) => {
  const p = rp(n);
  const all = (await git(p, ['branch', '--format=%(refname:short)'])).split('\n').filter(Boolean);
  const current = (await git(p, ['rev-parse', '--abbrev-ref', 'HEAD'])).trim();
  return { all, current };
};

H['repo:checkout'] = (n, b) => git(rp(n), ['checkout', b]);
H['repo:newBranch'] = async (n, name, from) => {
  if (!/^[A-Za-z0-9._\/-]+$/.test(name || '')) throw new Error('Galat branch name.');
  await git(rp(n), ['checkout', '-b', name, from]);
};

H['repo:tree'] = async (n, b, p) => {
  const p0 = rp(n);
  const ref = p ? `${b}:${p}` : b;
  const out = await git(p0, ['ls-tree', ref]);
  const items = out.split('\n').filter(Boolean).map((l) => {
    const [meta, name] = l.split('\t');
    return { name, type: meta.split(' ')[1] };
  }).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'tree' ? -1 : 1));
  await Promise.all(items.slice(0, 40).map(async (it) => {
    try {
      const full = p ? p + '/' + it.name : it.name;
      const r = (await git(p0, ['log', '-1', '--format=%s%x1f%cr', b, '--', full])).trim().split('\x1f');
      it.msg = r[0]; it.when = r[1];
    } catch {}
  }));
  return items;
};

H['repo:file'] = async (n, b, p) => {
  const out = await git(rp(n), ['show', `${b}:${p}`]);
  if (out.includes('\0')) return { binary: true, content: '' };
  return { binary: false, content: out.slice(0, 1000000) };
};

H['repo:log'] = async (n, b, p) => {
  const args = ['log', b, '--pretty=format:%H%x1f%an%x1f%ad%x1f%s', '--date=format:%Y-%m-%d %H:%M'];
  if (p) args.push('--', p);
  const out = await git(rp(n), args);
  return out.split('\n').filter(Boolean).map((l) => {
    const [hash, author, date, subject] = l.split('\x1f');
    return { hash, author, date, subject };
  });
};

H['repo:show'] = (n, hash) => git(rp(n), ['show', hash, '--stat', '--patch']);
H['repo:diff'] = (n, base, head) => git(rp(n), ['diff', `${base}...${head}`]);

H['repo:write'] = async (n, rel, content, msg) => {
  const p = rp(n);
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
    const out = await git(rp(n), ['grep', '-n', '-I', '-i', '-F', '-e', q, b, '--']);
    return out.split('\n').filter(Boolean).slice(0, 300).map((l) => (l.startsWith(b + ':') ? l.slice(b.length + 1) : l));
  } catch { return []; }
};

H['item:list'] = (n, kind) => load()[kind][n] || [];

H['item:create'] = (n, kind, o) => {
  if (!o.title || !o.title.trim()) throw new Error('Title zaroori hai.');
  const db = load();
  const list = (db[kind][n] = db[kind][n] || []);
  const labels = (o.labels || '').split(',').map((x) => x.trim()).filter(Boolean);
  const it = { id: list.length + 1, title: o.title.trim(), body: o.body || '', state: 'open', created: new Date().toISOString(), author: db.settings.name, labels, comments: [], source: o.source, target: o.target };
  list.push(it);
  save(db);
  return it;
};

function findItem(db, n, kind, id) {
  const it = (db[kind][n] || []).find((x) => x.id == id);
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
  const db = load();
  findItem(db, n, kind, id).state = state;
  save(db);
};

H['pr:merge'] = async (n, id) => {
  const db = load();
  const pr = findItem(db, n, 'prs', id);
  if (pr.state !== 'open') throw new Error('PR open nahi hai.');
  const p = rp(n);
  await git(p, ['checkout', pr.target]);
  try {
    await git(p, [...idArgs(), 'merge', '--no-ff', pr.source, '-m', `Merge PR #${pr.id}: ${pr.title}`]);
  } catch (e) {
    try { await git(p, ['merge', '--abort']); } catch {}
    throw new Error('Merge nahi ho paya (conflict ho sakta hai). ' + e.message);
  }
  pr.state = 'merged';
  save(db);
};


H['item:edit'] = (n, kind, id, title, body) => {
  if (!title || !title.trim()) throw new Error('Title zaroori hai.');
  const db = load();
  const it = findItem(db, n, kind, id);
  it.title = title.trim(); it.body = body || '';
  save(db);
};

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

H['repo:summary'] = async (n, b) => {
  const p = rp(n);
  const commits = parseInt(await git(p, ['rev-list', '--count', b])) || 0;
  const branches = (await git(p, ['branch', '--format=%(refname:short)'])).split('\n').filter(Boolean).length;
  const tags = (await git(p, ['tag'])).split('\n').filter(Boolean).length;
  const l = (await git(p, ['log', '-1', '--format=%s%x1f%an%x1f%cr%x1f%h', b])).trim().split('\x1f');
  return { commits, branches, tags, latest: { subject: l[0], author: l[1], when: l[2], short: l[3] }, path: p };
};

const LANGS = {
  js: ['JavaScript', '#f1e05a'], mjs: ['JavaScript', '#f1e05a'], ts: ['TypeScript', '#3178c6'], tsx: ['TypeScript', '#3178c6'],
  jsx: ['JavaScript', '#f1e05a'], py: ['Python', '#3572A5'], html: ['HTML', '#e34c26'], css: ['CSS', '#7057ff'],
  java: ['Java', '#b07219'], c: ['C', '#888888'], cpp: ['C++', '#f34b7d'], cs: ['C#', '#178600'], go: ['Go', '#00ADD8'],
  rs: ['Rust', '#dea584'], php: ['PHP', '#4F5D95'], rb: ['Ruby', '#cc342d'], kt: ['Kotlin', '#A97BFF'], swift: ['Swift', '#F05138'],
  sh: ['Shell', '#89e051'], dart: ['Dart', '#00B4AB'], lua: ['Lua', '#000080'],
};
H['repo:languages'] = async (n, b) => {
  const out = await git(rp(n), ['ls-tree', '-r', '-l', b]);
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
  return Object.entries(tot).map(([name, v]) => ({ name, color: v.color, pct: sum ? (v.size * 100) / sum : 0 })).sort((a, b) => b.pct - a.pct);
};

H['repo:files'] = async (n, b) => (await git(rp(n), ['ls-tree', '-r', '--name-only', b])).split('\n').filter(Boolean);

H['repo:tags'] = async (n) => {
  const out = await git(rp(n), ['for-each-ref', 'refs/tags', '--sort=-creatordate', '--format=%(refname:short)%1f%(creatordate:short)%1f%(contents)%1e']);
  return out.split('\x1e').map((r) => r.trim()).filter(Boolean).map((r) => {
    const [name, date, notes] = r.split('\x1f');
    return { name, date, notes: (notes || '').trim() };
  });
};
H['repo:newTag'] = async (n, name, notes, b) => {
  if (!/^[A-Za-z0-9._\/-]+$/.test(name || '')) throw new Error('Galat tag name.');
  await git(rp(n), [...idArgs(), 'tag', '-a', name, '-m', notes && notes.trim() ? notes : name, b]);
};

H['repo:contributors'] = async (n, b) =>
  (await git(rp(n), ['shortlog', '-sn', b])).split('\n').filter(Boolean).map((l) => {
    const m = l.trim().match(/^(\d+)\s+(.*)$/);
    return { count: +m[1], name: m[2] };
  });

H['repo:fork'] = (n) => {
  let name = n + '-fork', i = 2;
  while (fs.existsSync(path.join(reposDir, name))) name = `${n}-fork${i++}`;
  fs.cpSync(rp(n), path.join(reposDir, name), { recursive: true });
  const db = load();
  db.meta[name] = { description: (db.meta[n] || {}).description || '', forkedFrom: n };
  save(db);
  return name;
};

H['repo:rename'] = (n, nn) => {
  nn = (nn || '').trim();
  const to = rp(nn);
  if (fs.existsSync(to)) throw new Error('Is naam ka repo pehle se hai.');
  fs.renameSync(rp(n), to);
  const db = load();
  for (const k of ['meta', 'issues', 'prs']) if (db[k][n]) { db[k][nn] = db[k][n]; delete db[k][n]; }
  save(db);
  return nn;
};

H['repo:setDesc'] = (n, desc) => {
  const db = load();
  db.meta[n] = db.meta[n] || {};
  db.meta[n].description = desc || '';
  save(db);
};

H['repo:zip'] = async (n, b) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: `${n}.zip`, filters: [{ name: 'ZIP', extensions: ['zip'] }] });
  if (r.canceled || !r.filePath) return false;
  await git(rp(n), ['archive', '--format=zip', '-o', r.filePath, b]);
  return true;
};

function createWindow() {
  win = new BrowserWindow({
    width: 1200, height: 800, title: 'oolululu',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false },
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'index.html'));
}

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
