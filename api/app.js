// CINEMAX API — Node, zero dependencies.
// Local: node server.js  |  Vercel: this file runs as a serverless function at /api/app
// State: in-memory, persisted to data.json locally when the filesystem is writable.
// On Vercel serverless the filesystem is ephemeral: state resets on cold start.
// For production persistence connect Vercel Blob / a real database (see README).
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA_FILE = process.env.CINEMAX_DATA || path.join(__dirname, '..', 'data.json');
const ROLES = ['user', 'editor', 'admin', 'superadmin'];
const rank = r => ROLES.indexOf(r);

function seed() {
  const cats = [
    { id: 'c1', nameAr: 'أكشن', nameEn: 'Action', order: 1 },
    { id: 'c2', nameAr: 'دراما', nameEn: 'Drama', order: 2 },
    { id: 'c3', nameAr: 'كوميدي', nameEn: 'Comedy', order: 3 },
    { id: 'c4', nameAr: 'خيال علمي', nameEn: 'Sci-Fi', order: 4 },
    { id: 'c5', nameAr: 'عائلي', nameEn: 'Family', order: 5 }
  ];
  const M = (id, t, te, y, cat, dur, rate, hue, desc) => ({
    id, type: 'movie', titleAr: t, titleEn: te, year: y, categoryId: cat, duration: dur,
    rating: rate, hue, posterUrl: '', descAr: desc, descEn: '', watchUrl: '',
    status: 'published', sample: true, createdAt: Date.now()
  });
  const S = (id, t, te, y, cat, rate, hue, desc, seasons) => ({
    id, type: 'series', titleAr: t, titleEn: te, year: y, categoryId: cat, duration: 0,
    rating: rate, hue, posterUrl: '', descAr: desc, descEn: '', watchUrl: '',
    status: 'published', sample: true, seasons, createdAt: Date.now()
  });
  const eps = (n, mins) => Array.from({ length: n }, (_, i) => ({
    id: 'e' + Math.random().toString(36).slice(2, 9), number: i + 1,
    titleAr: 'الحلقة ' + (i + 1), titleEn: 'Episode ' + (i + 1),
    duration: mins, watchUrl: '', sample: true
  }));
  const titles = [
    M('m1', 'مطاردة الليل', 'Night Chase', 2024, 'c1', 118, 8.1, 210, 'محتوى تجريبي: سائق هارب يعبر المدينة في ليلة واحدة.'),
    M('m2', 'قلب المدينة', 'City Heart', 2023, 'c2', 132, 8.6, 350, 'محتوى تجريبي: قصة عائلة في حي قديم على مدى ثلاثين سنة.'),
    M('m3', 'ضحكة على السريع', 'Quick Laugh', 2025, 'c3', 96, 7.4, 45, 'محتوى تجريبي: موظف بسيط يتحول لنجم سوشيال ميديا بالصدفة.'),
    M('m4', 'ما وراء النجوم', 'Beyond the Stars', 2024, 'c4', 141, 8.9, 265, 'محتوى تجريبي: طاقم سفينة يبحث عن كوكب جديد للبشرية.'),
    M('m5', 'جزيرة الكنز الصغيرة', 'Little Treasure Island', 2022, 'c5', 88, 7.8, 160, 'محتوى تجريبي: أطفال يبحثون عن كنز جدهم في جزيرة مهجورة.'),
    M('m6', 'الظل الأخير', 'The Last Shadow', 2025, 'c1', 124, 7.9, 0, 'محتوى تجريبي: محقق متقاعد يعود لقضية أخيرة.'),
    S('s1', 'حكايات الحارة', 'Alley Tales', 2023, 'c2', 9.0, 25, 'محتوى تجريبي: حكايات يومية من حارة مصرية.', [
      { id: 'ss1', number: 1, titleAr: 'الموسم الأول', episodes: eps(6, 42) },
      { id: 'ss2', number: 2, titleAr: 'الموسم الثاني', episodes: eps(6, 44) }
    ]),
    S('s2', 'مهمة سرية', 'Secret Mission', 2024, 'c1', 8.3, 190, 'محتوى تجريبي: فريق عمليات ينفذ مهام مستحيلة.', [
      { id: 'ss3', number: 1, titleAr: 'الموسم الأول', episodes: eps(8, 50) }
    ]),
    S('s3', 'بيت الضحك', 'House of Laughs', 2025, 'c3', 7.6, 55, 'محتوى تجريبي: عائلة كبيرة تحت سقف واحد.', [
      { id: 'ss4', number: 1, titleAr: 'الموسم الأول', episodes: eps(10, 25) }
    ])
  ];
  return {
    users: [], sessions: {}, categories: cats, titles,
    homeRows: [
      { id: 'r1', titleAr: 'الأعلى تقييمًا', titleEn: 'Top Rated', kind: 'top', order: 1 },
      { id: 'r2', titleAr: 'أفلام', titleEn: 'Movies', kind: 'movie', order: 2 },
      { id: 'r3', titleAr: 'مسلسلات', titleEn: 'Series', kind: 'series', order: 3 },
      { id: 'r4', titleAr: 'أحدث الإضافات', titleEn: 'Recently Added', kind: 'recent', order: 4 }
    ],
    activity: []
  };
}

let DB = null;
function load() {
  if (DB) return DB;
  try { DB = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch (e) { DB = seed(); save(); }
  return DB;
}
function save() {
  try { fs.writeFileSync(DATA_FILE, JSON.stringify(DB)); } catch (e) { /* ephemeral FS */ }
}
const uid = p => p + crypto.randomBytes(6).toString('hex');
function hashPw(pw, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function checkPw(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(calc, Buffer.from(hash, 'hex'));
}
function log(db, user, action, detail) {
  db.activity.unshift({ id: uid('a'), user: user ? user.username : '-', action, detail: detail || '', at: Date.now() });
  db.activity = db.activity.slice(0, 200);
}
function publicUser(u) { return { id: u.id, username: u.username, role: u.role }; }
function authUser(db, token) {
  const uidS = token && db.sessions[token];
  return db.users.find(u => u.id === uidS) || null;
}
function requireRole(user, min) {
  if (!user) throw httpErr(401, 'سجّل دخول الأول');
  if (rank(user.role) < rank(min)) throw httpErr(403, 'مش مسموح لصلاحيتك');
}
function httpErr(code, msg) { const e = new Error(msg); e.code = code; return e; }
function cleanTitle(t) { return t; } // titles carry no secrets; watchUrl is admin-supplied licensed link
function myData(u) {
  return { watchlist: u.watchlist || [], history: u.history || [], ratings: u.ratings || {} };
}

const actions = {
  bootstrap(db, b, user) {
    return {
      categories: db.categories.slice().sort((a, b) => a.order - b.order),
      homeRows: db.homeRows.slice().sort((a, b) => a.order - b.order),
      titles: db.titles.filter(t => t.status === 'published' || (user && rank(user.role) >= rank('editor'))).map(cleanTitle),
      me: user ? Object.assign(publicUser(user), myData(user)) : null,
      hasUsers: db.users.length > 0
    };
  },
  register(db, b) {
    const username = String(b.username || '').trim().toLowerCase();
    const pw = String(b.password || '');
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) throw httpErr(400, 'اسم مستخدم غير صالح');
    if (pw.length < 6) throw httpErr(400, 'الباسورد 6 حروف على الأقل');
    if (db.users.some(u => u.username === username)) throw httpErr(409, 'اسم المستخدم موجود');
    const first = db.users.length === 0;
    const u = {
      id: uid('u'), username, pw: hashPw(pw),
      role: first ? 'superadmin' : 'user',
      watchlist: [], history: [], ratings: {}, createdAt: Date.now()
    };
    db.users.push(u);
    const token = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = u.id;
    log(db, u, 'register', u.role);
    return { token, me: Object.assign(publicUser(u), myData(u)) };
  },
  login(db, b) {
    const u = db.users.find(x => x.username === String(b.username || '').trim().toLowerCase());
    if (!u || !checkPw(String(b.password || ''), u.pw)) throw httpErr(401, 'بيانات الدخول غلط');
    const token = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = u.id;
    log(db, u, 'login', '');
    return { token, me: Object.assign(publicUser(u), myData(u)) };
  },
  logout(db, b, user, token) { delete db.sessions[token]; return { ok: true }; },
  search(db, b, user) {
    const q = String(b.q || '').trim().toLowerCase();
    let list = db.titles.filter(t => t.status === 'published' || (user && rank(user.role) >= rank('editor')));
    if (b.type) list = list.filter(t => t.type === b.type);
    if (b.categoryId) list = list.filter(t => t.categoryId === b.categoryId);
    if (b.year) list = list.filter(t => t.year === +b.year);
    if (q) list = list.filter(t =>
      (t.titleAr + ' ' + t.titleEn).toLowerCase().includes(q));
    if (b.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
    else if (b.sort === 'year') list.sort((a, b) => b.year - a.year);
    else list.sort((a, b) => b.createdAt - a.createdAt);
    return { results: list.map(cleanTitle) };
  },
  toggleWatchlist(db, b, user) {
    requireRole(user, 'user');
    if (!db.titles.some(t => t.id === b.titleId)) throw httpErr(404, 'العنوان مش موجود');
    user.watchlist = user.watchlist || [];
    const i = user.watchlist.indexOf(b.titleId);
    if (i >= 0) user.watchlist.splice(i, 1); else user.watchlist.unshift(b.titleId);
    return myData(user);
  },
  markWatched(db, b, user) {
    requireRole(user, 'user');
    if (!db.titles.some(t => t.id === b.titleId)) throw httpErr(404, 'العنوان مش موجود');
    user.history = (user.history || []).filter(h => h.titleId !== b.titleId);
    user.history.unshift({ titleId: b.titleId, episodeId: b.episodeId || null, at: Date.now(), progress: +b.progress || 0 });
    user.history = user.history.slice(0, 100);
    return myData(user);
  },
  rate(db, b, user) {
    requireRole(user, 'user');
    const stars = Math.max(1, Math.min(5, +b.stars || 0));
    if (!db.titles.some(t => t.id === b.titleId)) throw httpErr(404, 'العنوان مش موجود');
    user.ratings = user.ratings || {};
    user.ratings[b.titleId] = stars;
    return myData(user);
  },
  // ---- admin / editor ----
  saveTitle(db, b, user) {
    requireRole(user, 'editor');
    const t = b.title || {};
    if (!t.titleAr && !t.titleEn) throw httpErr(400, 'العنوان مطلوب');
    const fields = {
      type: t.type === 'series' ? 'series' : 'movie',
      titleAr: String(t.titleAr || ''), titleEn: String(t.titleEn || ''),
      year: +t.year || new Date().getFullYear(), categoryId: String(t.categoryId || ''),
      duration: +t.duration || 0, rating: Math.max(0, Math.min(10, +t.rating || 0)),
      hue: +t.hue || 220, posterUrl: String(t.posterUrl || ''),
      descAr: String(t.descAr || ''), descEn: String(t.descEn || ''),
      watchUrl: String(t.watchUrl || ''), // licensed link added by admin only
      status: t.status === 'draft' ? 'draft' : 'published'
    };
    if (t.id) {
      const ex = db.titles.find(x => x.id === t.id);
      if (!ex) throw httpErr(404, 'العنوان مش موجود');
      Object.assign(ex, fields); delete ex.sample;
      log(db, user, 'update-title', ex.titleAr || ex.titleEn);
      return { title: cleanTitle(ex) };
    }
    const nt = Object.assign({ id: uid('t'), seasons: fields.type === 'series' ? [] : undefined, createdAt: Date.now() }, fields);
    db.titles.unshift(nt);
    log(db, user, 'create-title', nt.titleAr || nt.titleEn);
    return { title: cleanTitle(nt) };
  },
  deleteTitle(db, b, user) {
    requireRole(user, 'admin');
    const i = db.titles.findIndex(t => t.id === b.titleId);
    if (i < 0) throw httpErr(404, 'العنوان مش موجود');
    log(db, user, 'delete-title', db.titles[i].titleAr);
    db.titles.splice(i, 1);
    return { ok: true };
  },
  saveSeason(db, b, user) {
    requireRole(user, 'editor');
    const t = db.titles.find(x => x.id === b.titleId && x.type === 'series');
    if (!t) throw httpErr(404, 'المسلسل مش موجود');
    t.seasons = t.seasons || [];
    if (b.seasonId) {
      const s = t.seasons.find(x => x.id === b.seasonId);
      if (!s) throw httpErr(404, 'الموسم مش موجود');
      s.titleAr = String(b.titleAr || s.titleAr);
    } else {
      t.seasons.push({ id: uid('ss'), number: t.seasons.length + 1, titleAr: String(b.titleAr || 'موسم جديد'), episodes: [] });
    }
    log(db, user, 'save-season', t.titleAr);
    return { title: cleanTitle(t) };
  },
  saveEpisode(db, b, user) {
    requireRole(user, 'editor');
    const t = db.titles.find(x => x.id === b.titleId && x.type === 'series');
    if (!t) throw httpErr(404, 'المسلسل مش موجود');
    const s = (t.seasons || []).find(x => x.id === b.seasonId);
    if (!s) throw httpErr(404, 'الموسم مش موجود');
    const ep = b.episode || {};
    if (ep.id) {
      const ex = s.episodes.find(x => x.id === ep.id);
      if (!ex) throw httpErr(404, 'الحلقة مش موجودة');
      Object.assign(ex, {
        titleAr: String(ep.titleAr || ex.titleAr), titleEn: String(ep.titleEn || ''),
        duration: +ep.duration || ex.duration, watchUrl: String(ep.watchUrl || '')
      });
      delete ex.sample;
    } else {
      s.episodes.push({
        id: uid('e'), number: s.episodes.length + 1,
        titleAr: String(ep.titleAr || 'حلقة جديدة'), titleEn: String(ep.titleEn || ''),
        duration: +ep.duration || 0, watchUrl: String(ep.watchUrl || '')
      });
    }
    log(db, user, 'save-episode', t.titleAr);
    return { title: cleanTitle(t) };
  },
  deleteEpisode(db, b, user) {
    requireRole(user, 'admin');
    const t = db.titles.find(x => x.id === b.titleId && x.type === 'series');
    const s = t && (t.seasons || []).find(x => x.id === b.seasonId);
    if (!s) throw httpErr(404, 'مش موجود');
    s.episodes = s.episodes.filter(x => x.id !== b.episodeId);
    s.episodes.forEach((x, i) => x.number = i + 1);
    return { title: cleanTitle(t) };
  },
  saveCategory(db, b, user) {
    requireRole(user, 'admin');
    const c = b.category || {};
    if (c.id) {
      const ex = db.categories.find(x => x.id === c.id);
      if (!ex) throw httpErr(404, 'التصنيف مش موجود');
      Object.assign(ex, { nameAr: String(c.nameAr || ex.nameAr), nameEn: String(c.nameEn || ''), order: +c.order || ex.order });
      return { categories: db.categories };
    }
    db.categories.push({ id: uid('c'), nameAr: String(c.nameAr || 'تصنيف'), nameEn: String(c.nameEn || ''), order: db.categories.length + 1 });
    log(db, user, 'create-category', c.nameAr);
    return { categories: db.categories };
  },
  deleteCategory(db, b, user) {
    requireRole(user, 'admin');
    db.categories = db.categories.filter(x => x.id !== b.categoryId);
    return { categories: db.categories };
  },
  saveHomeRows(db, b, user) {
    requireRole(user, 'admin');
    if (!Array.isArray(b.rows)) throw httpErr(400, 'rows مطلوبة');
    db.homeRows = b.rows.map((r, i) => ({
      id: r.id || uid('r'), titleAr: String(r.titleAr || ''), titleEn: String(r.titleEn || ''),
      kind: ['top', 'movie', 'series', 'recent', 'category'].includes(r.kind) ? r.kind : 'recent',
      categoryId: r.categoryId || '', order: i + 1
    }));
    log(db, user, 'home-rows', db.homeRows.length + ' rows');
    return { homeRows: db.homeRows };
  },
  listUsers(db, b, user) {
    requireRole(user, 'admin');
    return { users: db.users.map(u => Object.assign(publicUser(u), { createdAt: u.createdAt })) };
  },
  setRole(db, b, user) {
    requireRole(user, 'superadmin');
    const target = db.users.find(u => u.id === b.userId);
    if (!target) throw httpErr(404, 'المستخدم مش موجود');
    if (!ROLES.includes(b.role)) throw httpErr(400, 'صلاحية غير صالحة');
    if (target.id === user.id && b.role !== 'superadmin') throw httpErr(400, 'مش هتنزّل صلاحيتك بنفسك');
    target.role = b.role;
    log(db, user, 'set-role', target.username + ' → ' + b.role);
    return { users: db.users.map(publicUser) };
  },
  activity(db, b, user) {
    requireRole(user, 'admin');
    return { activity: db.activity };
  },
  stats(db, b, user) {
    requireRole(user, 'editor');
    return {
      users: db.users.length,
      movies: db.titles.filter(t => t.type === 'movie').length,
      series: db.titles.filter(t => t.type === 'series').length,
      episodes: db.titles.reduce((n, t) => n + (t.seasons || []).reduce((m, s) => m + s.episodes.length, 0), 0),
      drafts: db.titles.filter(t => t.status === 'draft').length
    };
  }
};

function handle(body) {
  const db = load();
  const user = authUser(db, body.token);
  const fn = actions[body.action];
  if (!fn) throw httpErr(400, 'أكشن غير معروف');
  const out = fn(db, body, user, body.token);
  save();
  return out;
}

module.exports = (req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
  };
  if (req.method !== 'POST') return send(405, { error: 'POST only' });
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 2e6) req.destroy(); });
  req.on('end', () => {
    try { send(200, { ok: true, data: handle(JSON.parse(raw || '{}')) }); }
    catch (e) { send(e.code || 500, { ok: false, error: e.message || 'خطأ' }); }
  });
};
module.exports.handle = handle;
module.exports._reset = () => { DB = seed(); return DB; };
