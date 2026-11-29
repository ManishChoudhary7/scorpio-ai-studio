import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { CONFIG, TAX, COLLECTIONS, lab } from './config.js';

const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pubUrl = p => `${CONFIG.SUPABASE_URL}/storage/v1/object/public/clips/${p}`;
const fmtDur = s => (s ? `${Math.round(s)}s` : '-');
const fmtMB = b => (b ? (b / 1048576).toFixed(1) + ' MB' : '-');
const fmtDate = d => new Date(d).toLocaleDateString();

// ---------- favourites (stored on this device) ----------
const favs = () => { try { return JSON.parse(localStorage.getItem('favs') || '[]'); } catch { return []; } };
const setFavs = a => { try { localStorage.setItem('favs', JSON.stringify(a)); } catch { /* ignore */ } };

// ---------- helpers ----------
function opts(list, sel, ph) {
  let h = ph != null ? `<option value="">${esc(ph)}</option>` : '';
  const groups = [...new Set(list.map(x => x[2]).filter(Boolean))];
  if (groups.length) {
    for (const g of groups) h += `<optgroup label="${esc(g)}">${list.filter(x => x[2] === g).map(x => `<option value="${x[0]}" ${x[0] === sel ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</optgroup>`;
  } else h += list.map(x => `<option value="${x[0]}" ${x[0] === sel ? 'selected' : ''}>${esc(x[1])}</option>`).join('');
  return h;
}
const empty = msg => `<p class="empty">${msg}</p>`;
const heading = (t, sub) => `<div class="pagehead"><h1>${esc(t)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

function card(c) {
  const media = c.thumb_path
    ? `<img loading="lazy" src="${pubUrl(c.thumb_path)}" alt="${esc(c.title)}">`
    : `<video muted playsinline preload="metadata" src="${pubUrl(c.video_path)}#t=0.5"></video>`;
  const fav = favs().includes(c.id);
  return `<article class="card">
    <a class="thumb" href="#/clip/${c.id}" aria-label="${esc(c.title)}">${media}<span class="dur">${fmtDur(c.duration_seconds)}</span>${c.source === 'ai_generated' ? '<span class="ai">AI</span>' : ''}</a>
    <div class="cbody"><h3><a href="#/clip/${c.id}">${esc(c.title)}</a></h3>
      <p class="tags"><span>${esc(lab('models', c.model))}</span><span class="c-${c.color}">${esc(lab('colors', c.color))}</span>${c.angle ? `<span>${esc(lab('angles', c.angle))}</span>` : ''}</p>
      <button class="fav ${fav ? 'on' : ''}" data-fav="${c.id}" aria-label="Favourite">${fav ? '♥' : '♡'}</button></div></article>`;
}
const grid = list => (list.length ? `<div class="grid">${list.map(card).join('')}</div>` : empty('No clips here yet. Real clips appear once the owner uploads or generates them.'));

async function fetchClips({ f = {}, q = '', sort = 'new', from = 0, limit = CONFIG.PAGE_SIZE, featured = false, source = '', ids = null, exclude = null } = {}) {
  let qb = sb.from('clips').select('*', { count: 'exact' }).eq('status', 'published');
  for (const k of ['model', 'color', 'angle', 'location', 'action']) if (f[k]) qb = qb.eq(k, f[k]);
  if (f.in) qb = qb.in(f.in.field, f.in.values);
  if (featured) qb = qb.eq('featured', true);
  if (source) qb = qb.eq('source', source);
  if (ids) qb = qb.in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']);
  if (exclude) qb = qb.neq('id', exclude);
  const clean = q.replace(/[%,()*\\]/g, ' ').trim();
  if (clean) qb = qb.or(`title.ilike.%${clean}%,description.ilike.%${clean}%`);
  qb = sort === 'downloads' || sort === 'popular' ? qb.order('download_count', { ascending: false }).order('created_at', { ascending: false })
    : sort === 'old' ? qb.order('created_at', { ascending: true }) : qb.order('created_at', { ascending: false });
  const { data, error, count } = await qb.range(from, from + limit - 1);
  if (error) throw error;
  return { data: data || [], count: count || 0 };
}
const section = async (title, opts2, more) => {
  try { const { data } = await fetchClips({ limit: 8, ...opts2 }); return `<section class="block"><div class="bh"><h2>${title}</h2>${more ? `<a href="${more}">View all</a>` : ''}</div>${grid(data)}</section>`; }
  catch (e) { return `<section class="block"><h2>${title}</h2>${empty('Could not load clips: ' + esc(e.message))}</section>`; }
};

// ---------- public pages ----------
async function home() {
  setTitle('Scorpio AI Studio - Mahindra Scorpio video library & AI clips');
  const tiles = (arr, base) => `<div class="tiles">${arr.map(x => `<a class="tile" href="#/${base}/${x[0]}">${esc(x[1])}</a>`).join('')}</div>`;
  app.innerHTML = `<section class="hero"><div class="herotxt"><p class="kicker">Fan-made Mahindra Scorpio studio</p>
      <h1>SCORPIO <span>AI</span> STUDIO</h1><p>Explore a growing library of Scorpio S11, Scorpio-N and Scorpio Classic clips. Download free MP4s.</p>
      <div class="cta"><a class="btn red" href="#/generator">Generate with AI</a><a class="btn" href="#/explore">Explore clips</a></div></div></section>
    <section class="block"><h2>Choose your Scorpio</h2>${tiles(TAX.models, 'model')}</section>
    <section class="block"><h2>Choose colour</h2>${tiles(TAX.colors, 'color')}</section>
    <section class="block"><h2>Collections</h2><div class="tiles">${Object.entries(COLLECTIONS).map(([k, v]) => `<a class="tile" href="#/collection/${k}">${esc(v.title)}</a>`).join('')}</div></section>
    <div id="homeclips"><p class="empty">Loading clips...</p></div>
    <section class="block about"><h2>About Scorpio AI Studio</h2><p>An independent fan project for Scorpio enthusiasts. Clips are uploaded by the owner or generated with open-source AI. This site is not affiliated with Mahindra &amp; Mahindra.</p></section>`;
  const parts = await Promise.all([
    section('Featured videos', { featured: true }, '#/explore'),
    section('Recently added', { sort: 'new' }, '#/explore'),
    section('Recently generated (AI)', { source: 'ai_generated' }),
    section('Most downloaded', { sort: 'downloads' }),
  ]);
  const el = document.getElementById('homeclips'); if (el) el.innerHTML = parts.join('');
}

async function explore(base, title, baseLabel) {
  setTitle(title + ' - Scorpio AI Studio');
  const st = { q: '', sort: 'new', model: base.model || '', color: base.color || '', angle: '', location: '', action: '' };
  app.innerHTML = `${heading(title, baseLabel || '')}
    <form class="filters" id="ff">
      <input type="search" name="q" placeholder="Search clips..." aria-label="Search">
      <select name="model">${opts(TAX.models, st.model, 'All models')}</select>
      <select name="color">${opts(TAX.colors, st.color, 'All colours')}</select>
      <select name="angle">${opts(TAX.angles, '', 'Any camera angle')}</select>
      <select name="location">${opts(TAX.locations, '', 'Any location')}</select>
      <select name="action">${opts(TAX.actions, '', 'Any action')}</select>
      <select name="sort"><option value="new">Newest</option><option value="old">Oldest</option><option value="downloads">Most downloaded</option></select>
    </form><div id="res"></div><div class="more"><button class="btn" id="more" hidden>Load more</button></div>`;
  const form = document.getElementById('ff'), res = document.getElementById('res'), more = document.getElementById('more');
  let shown = 0, total = 0, timer;
  const run = async reset => {
    if (reset) { shown = 0; res.innerHTML = '<p class="empty">Loading...</p>'; }
    const d = new FormData(form); Object.keys(st).forEach(k => { st[k] = d.get(k) || ''; });
    const f = { model: st.model, color: st.color, angle: st.angle, location: st.location, action: st.action };
    if (base.in) f.in = base.in;
    try {
      const { data, count } = await fetchClips({ f, q: st.q, sort: st.sort, from: shown });
      total = count; shown += data.length;
      const html = data.map(card).join('');
      if (reset) res.innerHTML = data.length ? `<p class="count">${total} clip${total === 1 ? '' : 's'}</p><div class="grid">${html}</div>` : empty('No clips match. Try different filters.');
      else res.querySelector('.grid').insertAdjacentHTML('beforeend', html);
      more.hidden = shown >= total;
    } catch (e) { res.innerHTML = empty('Could not load clips: ' + esc(e.message)); more.hidden = true; }
  };
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(true), 300); });
  form.addEventListener('submit', e => { e.preventDefault(); run(true); });
  more.addEventListener('click', () => run(false));
  run(true);
}

async function clipPage(id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
  const { data: c } = await sb.from('clips').select('*').eq('id', id).maybeSingle();
  if (!c) return notFound();
  setTitle(c.title + ' - Scorpio AI Studio');
  const url = pubUrl(c.video_path), fav = favs().includes(c.id);
  app.innerHTML = `<div class="detail"><div class="player"><video controls playsinline preload="metadata" ${c.thumb_path ? `poster="${pubUrl(c.thumb_path)}"` : ''} src="${url}"></video></div>
    <div class="info"><h1>${esc(c.title)}</h1>
    ${c.status !== 'published' ? '<p class="warn">Unpublished (visible to admin only)</p>' : ''}
    <p class="desc">${esc(c.description)}</p>
    <dl><dt>Model</dt><dd>${esc(lab('models', c.model))}</dd><dt>Colour</dt><dd>${esc(lab('colors', c.color))}</dd>
    <dt>Camera</dt><dd>${esc(lab('angles', c.angle))}</dd><dt>Location</dt><dd>${esc(lab('locations', c.location))}</dd>
    <dt>Action</dt><dd>${esc(lab('actions', c.action))}</dd><dt>Duration</dt><dd>${fmtDur(c.duration_seconds)}</dd>
    <dt>Resolution</dt><dd>${c.width ? c.width + '×' + c.height : '-'}</dd><dt>Source</dt><dd>${c.source === 'ai_generated' ? 'AI-generated' : 'Uploaded by owner'}</dd>
    <dt>Added</dt><dd>${fmtDate(c.created_at)}</dd><dt>Downloads</dt><dd>${c.download_count}</dd></dl>
    <div class="actions"><button class="btn red" data-dl="${c.id}">Download MP4</button>
    <button class="btn" data-copy="${location.origin}${location.pathname}#/clip/${c.id}">Copy link</button>
    <button class="btn" data-share="${esc(c.title)}|${location.origin}${location.pathname}#/clip/${c.id}">Share</button>
    <button class="btn fav ${fav ? 'on' : ''}" data-fav="${c.id}">${fav ? '♥ Saved' : '♡ Favourite'}</button>
    <a class="btn" href="#/report?clip=${c.id}">Report</a></div>
    ${c.source === 'ai_generated' ? '<p class="note">This clip is AI-generated, not a real recording.</p>' : ''}</div></div>
    <div id="related"></div>`;
  window.__clip = c;
  try {
    const { data } = await fetchClips({ f: { model: c.model }, limit: 4, exclude: c.id });
    document.getElementById('related').innerHTML = `<section class="block"><h2>Related clips</h2>${grid(data)}</section>`;
  } catch { /* ignore */ }
}

async function favouritesPage() {
  setTitle('My favourites - Scorpio AI Studio');
  const ids = favs();
  app.innerHTML = heading('My favourites', 'Saved on this device only.') + '<div id="res"></div>';
  try { const { data } = await fetchClips({ ids, limit: 48 }); document.getElementById('res').innerHTML = ids.length ? grid(data) : empty('No favourites yet. Tap ♡ on any clip.'); }
  catch (e) { document.getElementById('res').innerHTML = empty(esc(e.message)); }
}

function generatorPage() {
  setTitle('AI Video Generator - Scorpio AI Studio');
  app.innerHTML = `${heading('AI Video Generator')}
    <div class="panel"><p><strong>Status: not connected yet.</strong> The generator is built in Phase 2 (job queue + GPU worker). Until a real GPU worker is connected, no videos can be generated, and this site will never show a fake result.</p>
    <p>When it goes live, jobs will wait in a queue and run only while the owner's free GPU session (e.g. Colab/Kaggle) is online. Free GPU time is limited, so generation will be quota-limited, not unlimited.</p>
    <p><a class="btn red" href="#/explore">Browse the real clip library</a></p></div>`;
}
const historyPage = () => { setTitle('Generation history - Scorpio AI Studio'); app.innerHTML = heading('Generation history') + '<div class="panel"><p>No AI generator is connected yet (Phase 2), so there is no history.</p></div>'; };

function legal(kind) {
  const T = {
    privacy: ['Privacy Policy', `<p>We collect as little as possible. Browsing needs no account. Favourites are stored only in your browser. When you download a clip we count it anonymously (no IP address or personal data stored by us). If you send a report, we store the details and email you give so the owner can review it.</p><p>Hosting and storage are provided by third parties (Supabase and the static host), which may process technical logs such as IP addresses under their own policies. We show no ads and use no trackers.</p><p>To delete a report or request removal of your data, use the Report page.</p>`],
    terms: ['Terms and Conditions', `<p>SCORPIO AI STUDIO is an independent fan-made creative project. It is <strong>not affiliated with, endorsed by or connected to Mahindra &amp; Mahindra Ltd.</strong> Mahindra, Scorpio and related marks belong to their owners.</p><p>Clips are uploaded by the site owner (who confirms they have the rights) or generated with AI. AI-generated clips are not real recordings and may contain visual errors. Free downloads are for personal, non-misleading use; do not present AI clips as real footage. Availability is best-effort and limited by free-tier quotas. The service is provided as is, without warranty.</p>`],
  };
  setTitle(T[kind][0] + ' - Scorpio AI Studio');
  app.innerHTML = `${heading(T[kind][0])}<div class="panel prose">${T[kind][1]}</div>`;
}

function reportPage(params) {
  setTitle('Copyright and Report - Scorpio AI Studio');
  const clip = params.get('clip') || '';
  app.innerHTML = `${heading('Copyright complaint / report a clip', 'If a clip infringes your rights, shows a wrong model, or is inappropriate, tell us. The owner reviews every report.')}
    <form class="panel form" id="rf">
      <label>Clip ID or link (optional)<input name="clip" value="${esc(clip)}" maxlength="200"></label>
      <label>Reason<select name="reason" required><option value="copyright">Copyright</option><option value="wrong_model">Wrong Scorpio model</option><option value="inappropriate">Inappropriate</option><option value="other">Other</option></select></label>
      <label>Your email (optional, for follow-up)<input name="email" type="email" maxlength="200"></label>
      <label>Details<textarea name="details" rows="5" required minlength="5" maxlength="2000"></textarea></label>
      <input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn red" type="submit">Send report</button><p id="rmsg" role="status"></p></form>`;
  document.getElementById('rf').addEventListener('submit', async e => {
    e.preventDefault(); const d = new FormData(e.target), msg = document.getElementById('rmsg');
    if (d.get('website')) return; // honeypot
    const m = String(d.get('clip') || '').match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    const { error } = await sb.from('reports').insert({ clip_id: m ? m[0] : null, reason: d.get('reason'), reporter_email: d.get('email') || null, details: d.get('details') });
    msg.textContent = error ? 'Could not send: ' + error.message : 'Thank you. Your report was sent.';
    if (!error) e.target.reset();
  });
}

function notFound() { setTitle('Page not found - Scorpio AI Studio'); app.innerHTML = `<div class="panel center"><h1>404</h1><p>This page does not exist.</p><a class="btn red" href="#/">Go home</a></div>`; }
function setTitle(t) { document.title = t; }

// ---------- admin ----------
async function logAct(action, target) { const { data: { user } } = await sb.auth.getUser(); if (user) await sb.from('admin_activity').insert({ admin_id: user.id, action, target: String(target || '').slice(0, 200) }); }

async function requireAdmin() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.hash = '#/admin/login'; return null; }
  const { data, error } = await sb.rpc('is_admin');
  if (error || !data) {
    app.innerHTML = `<div class="panel center"><h1>Not authorised</h1><p>This account is not an administrator.</p><button class="btn" id="so">Sign out</button></div>`;
    document.getElementById('so').onclick = async () => { await sb.auth.signOut(); location.hash = '#/'; };
    return null;
  }
  return session;
}
const adminNav = cur => `<nav class="subnav">${[['admin', 'Dashboard'], ['admin/videos', 'Videos'], ['admin/upload', 'Upload'], ['admin/jobs', 'AI jobs']].map(([h, l]) => `<a class="${cur === h ? 'on' : ''}" href="#/${h}">${l}</a>`).join('')}<button id="lo" class="linkbtn">Log out</button></nav>`;
function bindLogout() { const b = document.getElementById('lo'); if (b) b.onclick = async () => { await sb.auth.signOut(); location.hash = '#/admin/login'; }; }

async function adminLogin() {
  setTitle('Admin login - Scorpio AI Studio');
  app.innerHTML = `${heading('Admin login')}<form class="panel form narrow" id="lf"><label>Email<input name="email" type="email" required autocomplete="username"></label>
    <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
    <button class="btn red" type="submit">Log in</button> <button class="linkbtn" type="button" id="fp">Forgot password?</button><p id="lm" role="status"></p></form>`;
  const msg = document.getElementById('lm');
  document.getElementById('lf').addEventListener('submit', async e => {
    e.preventDefault(); const d = new FormData(e.target); msg.textContent = 'Signing in...';
    const { error } = await sb.auth.signInWithPassword({ email: d.get('email'), password: d.get('password') });
    if (error) { msg.textContent = 'Login failed: wrong email or password.'; return; }
    location.hash = '#/admin';
  });
  document.getElementById('fp').onclick = async () => {
    const email = new FormData(document.getElementById('lf')).get('email');
    if (!email) { msg.textContent = 'Type your email above first.'; return; }
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    msg.textContent = 'If that email is registered, a reset link was sent.';
  };
}
function recoveryForm() {
  app.innerHTML = `${heading('Set a new password')}<form class="panel form narrow" id="nf"><label>New password (min 10 characters)<input name="p" type="password" minlength="10" required autocomplete="new-password"></label><button class="btn red">Save password</button><p id="nm" role="status"></p></form>`;
  document.getElementById('nf').addEventListener('submit', async e => {
    e.preventDefault(); const { error } = await sb.auth.updateUser({ password: new FormData(e.target).get('p') });
    document.getElementById('nm').textContent = error ? error.message : 'Password updated.'; if (!error) setTimeout(() => { location.hash = '#/admin'; }, 800);
  });
}

async function adminDash() {
  if (!await requireAdmin()) return; setTitle('Admin dashboard');
  app.innerHTML = adminNav('admin') + heading('Dashboard') + '<div id="stats" class="stats"><p class="empty">Loading...</p></div><h2>Recent activity</h2><div id="act"></div>'; bindLogout();
  const cnt = async f => { const { count } = await f(sb.from('clips').select('id', { count: 'exact', head: true })); return count ?? 0; };
  const [total, pub, draft, up, ai, sums, rep, act] = await Promise.all([
    cnt(q => q), cnt(q => q.eq('status', 'published')), cnt(q => q.eq('status', 'draft')), cnt(q => q.eq('source', 'uploaded')), cnt(q => q.eq('source', 'ai_generated')),
    sb.from('clips').select('download_count,file_size'),
    sb.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    sb.from('admin_activity').select('*').order('created_at', { ascending: false }).limit(10),
  ]);
  const rows = sums.data || []; const dl = rows.reduce((a, r) => a + (r.download_count || 0), 0); const bytes = rows.reduce((a, r) => a + (r.file_size || 0), 0);
  const S = (l, v) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  document.getElementById('stats').innerHTML = S('Total videos', total) + S('Published', pub) + S('Unpublished', draft) + S('Uploaded', up) + S('AI-generated', ai) + S('Downloads', dl) +
    S('Clip storage used', fmtMB(bytes) + ' / 1024 MB') + S('Open reports', rep.count ?? 0) + S('Pending AI jobs', 'n/a (Phase 2)') + S('Failed AI jobs', 'n/a (Phase 2)');
  document.getElementById('act').innerHTML = (act.data || []).length ? `<ul class="log">${act.data.map(a => `<li>${fmtDate(a.created_at)} ${new Date(a.created_at).toLocaleTimeString()} - ${esc(a.action)} ${esc(a.target)}</li>`).join('')}</ul>` : empty('No activity yet.');
}

async function adminJobs() {
  if (!await requireAdmin()) return; setTitle('Admin AI jobs');
  app.innerHTML = adminNav('admin/jobs') + heading('AI jobs') + '<div class="panel"><p>No AI worker is connected yet. The job queue, status tracking and Colab worker are Phase 2. Nothing is queued and no generation results exist.</p></div>'; bindLogout();
}

// --- upload ---
async function sha256Quick(file) {
  const head = await file.slice(0, 4 * 1048576).arrayBuffer();
  const buf = await crypto.subtle.digest('SHA-256', head);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') + '-' + file.size;
}
function probeVideo(file) {
  return new Promise(resolve => {
    const v = document.createElement('video'), u = URL.createObjectURL(file); let done = false;
    const fin = r => { if (done) return; done = true; URL.revokeObjectURL(u); resolve(r); };
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = u;
    setTimeout(() => fin({}), 10000);
    v.onerror = () => fin({});
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); };
    v.onseeked = () => {
      try {
        const w = 640, h = Math.round(w * v.videoHeight / v.videoWidth), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(v, 0, 0, w, h);
        cv.toBlob(b => fin({ duration: v.duration, width: v.videoWidth, height: v.videoHeight, thumb: b }), 'image/jpeg', 0.8);
      } catch { fin({ duration: v.duration, width: v.videoWidth, height: v.videoHeight }); }
    };
  });
}
function xhrUpload(path, file, token, onProg) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(), fd = new FormData(); fd.append('cacheControl', '31536000'); fd.append('', file);
    x.open('POST', `${CONFIG.SUPABASE_URL}/storage/v1/object/clips/${path}`);
    x.setRequestHeader('Authorization', 'Bearer ' + token); x.setRequestHeader('apikey', CONFIG.SUPABASE_KEY);
    x.upload.onprogress = e => e.lengthComputable && onProg(e.loaded / e.total);
    x.onload = () => { if (x.status < 300) return res(); let m = x.responseText; try { m = JSON.parse(m).message || m; } catch { /* ignore */ } rej(new Error(`Upload failed (${x.status}): ${m}`)); };
    x.onerror = () => rej(new Error('Network error during upload')); x.onabort = () => rej(new Error('Upload cancelled'));
    x.send(fd);
  });
}

async function adminUpload() {
  const session = await requireAdmin(); if (!session) return; setTitle('Admin upload');
  app.innerHTML = adminNav('admin/upload') + heading('Upload videos', `MP4, WebM or MOV. Max ${CONFIG.MAX_MB} MB per file (free plan). You can pick several files, from Gallery or Files on Android.`) + `
    <form class="panel form" id="uf">
      <label>Videos<input type="file" name="files" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" multiple required></label>
      <div class="row"><label>Model<select name="model" required>${opts(TAX.models, '')}</select></label><label>Colour<select name="color" required>${opts(TAX.colors, '')}</select></label></div>
      <div class="row"><label>Camera angle<select name="angle">${opts(TAX.angles, '', '-')}</select></label><label>Location<select name="location">${opts(TAX.locations, '', '-')}</select></label><label>Action<select name="action">${opts(TAX.actions, '', '-')}</select></label></div>
      <label>Description<textarea name="description" rows="3" maxlength="2000"></textarea></label>
      <label class="chk"><input type="checkbox" name="publish"> Publish immediately</label>
      <label class="chk"><input type="checkbox" name="own" required> I confirm I own these videos or have permission to publish them, and they are not copied from other creators.</label>
      <div id="rows"></div><button class="btn red" type="submit" id="go">Upload</button></form>`; bindLogout();
  const form = document.getElementById('uf'), rows = document.getElementById('rows'); let items = [];
  form.files.addEventListener('change', () => {
    items = [...form.files.files].map((file, i) => ({ file, i, title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') }));
    rows.innerHTML = items.map(it => `<div class="urow" id="u${it.i}"><input class="ut" value="${esc(it.title)}" maxlength="160" aria-label="Title"><small>${esc(it.file.name)} · ${fmtMB(it.file.size)}</small><progress max="1" value="0"></progress><span class="st">Ready</span><button type="button" class="linkbtn retry" hidden>Retry</button></div>`).join('');
  });
  async function doOne(it, meta) {
    const el = document.getElementById('u' + it.i), st = el.querySelector('.st'), pr = el.querySelector('progress'), rt = el.querySelector('.retry'); rt.hidden = true;
    const fail = m => { st.textContent = '✗ ' + m; st.classList.add('bad'); rt.hidden = false; rt.onclick = () => doOne(it, meta); return false; };
    st.classList.remove('bad'); const f = it.file; const title = el.querySelector('.ut').value.trim() || it.title;
    const okType = ['video/mp4', 'video/webm', 'video/quicktime'].includes(f.type) || /\.(mp4|webm|mov)$/i.test(f.name);
    if (!okType) return fail('Unsupported file type');
    if (f.size > CONFIG.MAX_MB * 1048576) return fail(`Larger than ${CONFIG.MAX_MB} MB`);
    if (f.size < 1024) return fail('File is empty or too small');
    try {
      st.textContent = 'Checking...'; const hash = await sha256Quick(f);
      const { data: dup } = await sb.from('clips').select('id').eq('file_hash', hash).maybeSingle();
      if (dup) return fail('Duplicate: already uploaded');
      const { data: { session: s } } = await sb.auth.getSession(); if (!s) return fail('Session expired, log in again');
      st.textContent = 'Reading video...'; const meta2 = await probeVideo(f);
      const id = crypto.randomUUID(), ext = (f.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, ''), vp = `videos/${id}.${ext}`;
      let tp = null;
      if (meta2.thumb) { tp = `thumbs/${id}.jpg`; const { error } = await sb.storage.from('clips').upload(tp, meta2.thumb, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) tp = null; }
      st.textContent = 'Uploading...';
      await xhrUpload(vp, f, s.access_token, p => { pr.value = p; st.textContent = `Uploading ${Math.round(p * 100)}%`; });
      st.textContent = 'Saving...';
      const { error } = await sb.from('clips').insert({ id, title, description: meta.description, model: meta.model, color: meta.color, angle: meta.angle || null, location: meta.location || null, action: meta.action || null,
        duration_seconds: meta2.duration ? +meta2.duration.toFixed(2) : null, width: meta2.width || null, height: meta2.height || null, video_path: vp, thumb_path: tp, file_size: f.size, file_hash: hash,
        source: 'uploaded', status: meta.publish ? 'published' : 'draft', created_by: s.user.id });
      if (error) { await sb.storage.from('clips').remove([vp, ...(tp ? [tp] : [])]); return fail('Save failed: ' + error.message); }
      pr.value = 1; st.textContent = '✓ Done' + (meta.publish ? ' (published)' : ' (draft)'); it.done = true; await logAct('upload', title); return true;
    } catch (e) { return fail(e.message); }
  }
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (!items.length) return; const d = new FormData(form);
    const meta = { model: d.get('model'), color: d.get('color'), angle: d.get('angle'), location: d.get('location'), action: d.get('action'), description: d.get('description') || '', publish: !!d.get('publish') };
    const go = document.getElementById('go'); go.disabled = true;
    for (const it of items) if (!it.done) await doOne(it, meta);
    go.disabled = false;
  });
}

// --- manage videos ---
async function adminVideos() {
  if (!await requireAdmin()) return; setTitle('Admin videos');
  app.innerHTML = adminNav('admin/videos') + heading('Manage videos') + `<form class="filters" id="af"><input type="search" name="q" placeholder="Search title..."><select name="status"><option value="">All</option><option value="published">Published</option><option value="draft">Unpublished</option></select><select name="sort"><option value="new">Newest</option><option value="downloads">Most downloaded</option></select></form><div id="list"></div>
    <dialog id="dlg"><form method="dialog" id="ef" class="form"></form></dialog>`; bindLogout();
  const list = document.getElementById('list'), af = document.getElementById('af'), dlg = document.getElementById('dlg'), ef = document.getElementById('ef'); let cache = [], t;
  async function load() {
    const d = new FormData(af); let q = sb.from('clips').select('*');
    if (d.get('status')) q = q.eq('status', d.get('status'));
    const s = String(d.get('q') || '').replace(/[%,()*\\]/g, ' ').trim(); if (s) q = q.ilike('title', `%${s}%`);
    q = d.get('sort') === 'downloads' ? q.order('download_count', { ascending: false }) : q.order('created_at', { ascending: false });
    const { data, error } = await q.limit(200); if (error) { list.innerHTML = empty(esc(error.message)); return; } cache = data;
    list.innerHTML = data.length ? data.map(c => `<div class="arow" data-id="${c.id}"><a href="#/clip/${c.id}">${c.thumb_path ? `<img loading="lazy" src="${pubUrl(c.thumb_path)}" alt="">` : '<span class="nothumb">No thumb</span>'}</a>
      <div><b>${esc(c.title)}</b><small>${esc(lab('models', c.model))} · ${esc(lab('colors', c.color))} · ${esc(c.source)} · ${fmtMB(c.file_size)} · ${c.download_count} dl</small>
      <span class="pill ${c.status}">${c.status === 'published' ? 'Published' : 'Unpublished'}</span>${c.featured ? '<span class="pill feat">Featured</span>' : ''}</div>
      <div class="rbtns"><button class="btn sm" data-a="pub">${c.status === 'published' ? 'Unpublish' : 'Publish'}</button><button class="btn sm" data-a="feat">${c.featured ? 'Unfeature' : 'Feature'}</button><button class="btn sm" data-a="edit">Edit</button><button class="btn sm danger" data-a="del">Delete</button></div></div>`).join('') : empty('No videos yet. Use Upload.');
  }
  af.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 300); }); af.addEventListener('submit', e => e.preventDefault());
  list.addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return; const row = b.closest('.arow'), c = cache.find(x => x.id === row.dataset.id); if (!c) return; b.disabled = true;
    const a = b.dataset.a; let err = null;
    if (a === 'pub') { ({ error: err } = await sb.from('clips').update({ status: c.status === 'published' ? 'draft' : 'published' }).eq('id', c.id)); if (!err) await logAct(c.status === 'published' ? 'unpublish' : 'publish', c.title); }
    else if (a === 'feat') { ({ error: err } = await sb.from('clips').update({ featured: !c.featured }).eq('id', c.id)); if (!err) await logAct('feature toggle', c.title); }
    else if (a === 'del') {
      if (!confirm(`Delete "${c.title}" permanently?`)) { b.disabled = false; return; }
      const { error: se } = await sb.storage.from('clips').remove([c.video_path, ...(c.thumb_path ? [c.thumb_path] : [])]);
      if (se) err = se; else { ({ error: err } = await sb.from('clips').delete().eq('id', c.id)); if (!err) await logAct('delete', c.title); }
    } else if (a === 'edit') { b.disabled = false; return editDialog(c); }
    if (err) alert('Failed: ' + err.message); await load();
  });
  function editDialog(c) {
    ef.innerHTML = `<h2>Edit video</h2><label>Title<input name="title" value="${esc(c.title)}" required maxlength="160"></label><label>Description<textarea name="description" rows="3" maxlength="2000">${esc(c.description)}</textarea></label>
      <div class="row"><label>Model<select name="model">${opts(TAX.models, c.model)}</select></label><label>Colour<select name="color">${opts(TAX.colors, c.color)}</select></label></div>
      <label>Camera angle<select name="angle">${opts(TAX.angles, c.angle, '-')}</select></label><label>Location<select name="location">${opts(TAX.locations, c.location, '-')}</select></label><label>Action<select name="action">${opts(TAX.actions, c.action, '-')}</select></label>
      <label>Custom thumbnail (optional)<input type="file" name="thumb" accept="image/jpeg,image/png,image/webp"></label><p id="em" role="status"></p>
      <div class="rbtns"><button class="btn red" value="save" id="sv">Save</button><button class="btn" value="cancel" formnovalidate>Cancel</button></div>`;
    dlg.showModal();
    ef.onsubmit = async ev => {
      if (ev.submitter && ev.submitter.value === 'cancel') return; ev.preventDefault(); const d = new FormData(ef), em = document.getElementById('em'); em.textContent = 'Saving...';
      const patch = { title: d.get('title').trim(), description: d.get('description'), model: d.get('model'), color: d.get('color'), angle: d.get('angle') || null, location: d.get('location') || null, action: d.get('action') || null };
      const th = d.get('thumb');
      if (th && th.size) {
        if (th.size > 5 * 1048576) { em.textContent = 'Thumbnail must be under 5 MB'; return; }
        const p = `thumbs/${c.id}-${Date.now()}.${th.type === 'image/png' ? 'png' : th.type === 'image/webp' ? 'webp' : 'jpg'}`;
        const { error } = await sb.storage.from('clips').upload(p, th, { contentType: th.type, cacheControl: '31536000' }); if (error) { em.textContent = error.message; return; }
        if (c.thumb_path) await sb.storage.from('clips').remove([c.thumb_path]); patch.thumb_path = p;
      }
      const { error } = await sb.from('clips').update(patch).eq('id', c.id); if (error) { em.textContent = error.message; return; }
      await logAct('edit', patch.title); dlg.close(); load();
    };
  }
  load();
}

// ---------- router ----------
const nameOf = (kind, v) => lab(kind, v);
const routes = [
  [/^$/, () => home()],
  [/^explore$/, () => explore({}, 'Explore All Clips')],
  [/^model\/([\w-]+)$/, m => TAX.models.some(x => x[0] === m[1]) ? explore({ model: m[1] }, nameOf('models', m[1]) + ' videos') : notFound()],
  [/^color\/([\w-]+)$/, m => TAX.colors.some(x => x[0] === m[1]) ? explore({ color: m[1] }, nameOf('colors', m[1]) + ' Scorpio Collection') : notFound()],
  [/^collection\/([\w-]+)$/, m => COLLECTIONS[m[1]] ? explore({ in: { field: COLLECTIONS[m[1]].field, values: COLLECTIONS[m[1]].values } }, COLLECTIONS[m[1]].title) : notFound()],
  [/^clip\/([\w-]+)$/, m => clipPage(m[1])],
  [/^generator$/, generatorPage], [/^history$/, historyPage], [/^favourites$/, favouritesPage],
  [/^privacy$/, () => legal('privacy')], [/^terms$/, () => legal('terms')], [/^report$/, (m, p) => reportPage(p)],
  [/^admin\/login$/, adminLogin], [/^admin$/, adminDash], [/^admin\/videos$/, adminVideos], [/^admin\/upload$/, adminUpload], [/^admin\/jobs$/, adminJobs],
];
let recovery = false;
async function route() {
  const raw = location.hash.replace(/^#\/?/, ''), [path, qs] = raw.split('?'), params = new URLSearchParams(qs || '');
  document.getElementById('menu').classList.remove('open'); window.scrollTo(0, 0);
  if (recovery) return recoveryForm();
  for (const [re, fn] of routes) { const m = path.match(re); if (m) { try { await fn(m, params); } catch (e) { console.error(e); app.innerHTML = `<div class="panel center"><h1>Something went wrong</h1><p>${esc(e.message)}</p><a class="btn" href="#/">Home</a></div>`; } return; } }
  notFound();
}
sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { recovery = true; route(); } else if (ev === 'SIGNED_OUT') recovery = false; });
window.addEventListener('hashchange', route);
document.getElementById('burger').addEventListener('click', () => document.getElementById('menu').classList.toggle('open'));

// global click actions
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-fav],[data-copy],[data-share],[data-dl]'); if (!t) return;
  if (t.dataset.fav) {
    const id = t.dataset.fav; let a = favs(); const on = a.includes(id); a = on ? a.filter(x => x !== id) : [...a, id]; setFavs(a);
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => { b.classList.toggle('on', !on); b.textContent = b.classList.contains('btn') ? (on ? '♡ Favourite' : '♥ Saved') : (on ? '♡' : '♥'); });
  } else if (t.dataset.copy) {
    try { await navigator.clipboard.writeText(t.dataset.copy); t.textContent = 'Copied ✓'; } catch { prompt('Copy this link:', t.dataset.copy); }
  } else if (t.dataset.share) {
    const [title, url] = t.dataset.share.split('|');
    if (navigator.share) { try { await navigator.share({ title, url }); } catch { /* cancelled */ } } else { try { await navigator.clipboard.writeText(url); t.textContent = 'Link copied ✓'; } catch { prompt('Copy this link:', url); } }
  } else if (t.dataset.dl) {
    const c = window.__clip; if (!c) return; const old = t.textContent; t.disabled = true; t.textContent = 'Preparing...';
    try {
      const r = await fetch(pubUrl(c.video_path)); if (!r.ok) throw new Error('HTTP ' + r.status);
      const blob = await r.blob(), a = document.createElement('a'), ext = c.video_path.split('.').pop();
      a.href = URL.createObjectURL(blob); a.download = c.title.replace(/[^\w-]+/g, '_').slice(0, 60) + '.' + ext; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      sb.rpc('record_download', { p_clip: c.id });
    } catch { window.open(pubUrl(c.video_path), '_blank'); }
    t.disabled = false; t.textContent = old;
  }
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
route();
