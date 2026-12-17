// Logic tests: node test.js
'use strict';
process.env.CINEMAX_DATA = require('path').join(__dirname, 'test-data.json');
const fs = require('fs');
try { fs.unlinkSync(process.env.CINEMAX_DATA); } catch (e) {}
const app = require('./api/app.js');
app._reset();
const call = (action, body) => app.handle(Object.assign({ action }, body || {}));
let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log('✓', name); } else { fail++; console.log('✗', name); } }
function throws(name, fn, code) {
  try { fn(); ok(name, false); } catch (e) { ok(name, e.code === code); }
}

// Seed: sample content labelled, no watch links
let boot = call('bootstrap');
ok('seed titles exist', boot.titles.length >= 9);
ok('all seed labelled sample', boot.titles.every(t => t.sample === true));
ok('no watch links in seed', boot.titles.every(t => !t.watchUrl &&
  (t.seasons || []).every(s => s.episodes.every(e => !e.watchUrl))));
ok('series have seasons/episodes', boot.titles.some(t => t.type === 'series' && t.seasons[0].episodes.length > 0));
ok('home rows + categories', boot.homeRows.length === 4 && boot.categories.length === 5);

// First registered = Super Admin, second = user
const admin = call('register', { username: 'kareem', password: 'secret1' });
ok('first user is superadmin', admin.me.role === 'superadmin');
const user = call('register', { username: 'viewer', password: 'secret2' });
ok('second user is user', user.me.role === 'user');
throws('duplicate username rejected', () => call('register', { username: 'kareem', password: 'secret9' }), 409);
throws('wrong password rejected', () => call('login', { username: 'kareem', password: 'wrong-pass' }), 401);
const login = call('login', { username: 'kareem', password: 'secret1' });
ok('login works', !!login.token);

// Role denial (server-enforced)
throws('user cannot create title', () => call('saveTitle', { token: user.token, title: { titleAr: 'x' } }), 403);
throws('user cannot list users', () => call('listUsers', { token: user.token }), 403);
throws('anon cannot watchlist', () => call('toggleWatchlist', { titleId: 'm1' }), 401);
throws('user cannot set role', () => call('setRole', { token: user.token, userId: user.me.id, role: 'admin' }), 403);

// CRUD by superadmin + editor promotion
const created = call('saveTitle', { token: admin.token, title: { titleAr: 'فيلم اختبار', titleEn: 'Test Film', type: 'movie', categoryId: 'c1', year: 2026, duration: 100, rating: 9.1, status: 'published' } }).title;
ok('admin creates title', !!created.id && !created.sample);
const series = call('saveTitle', { token: admin.token, title: { titleAr: 'مسلسل اختبار', type: 'series', categoryId: 'c2', status: 'draft' } }).title;
ok('draft hidden from public', !call('bootstrap').titles.some(t => t.id === series.id));
ok('draft visible to staff', call('bootstrap', { token: admin.token }).titles.some(t => t.id === series.id));
const withSeason = call('saveSeason', { token: admin.token, titleId: series.id, titleAr: 'الموسم الأول' }).title;
const withEp = call('saveEpisode', { token: admin.token, titleId: series.id, seasonId: withSeason.seasons[0].id, episode: { titleAr: 'الحلقة الأولى', duration: 45 } }).title;
ok('season + episode CRUD', withEp.seasons[0].episodes.length === 1);
call('setRole', { token: admin.token, userId: user.me.id, role: 'editor' });
const edited = call('saveTitle', { token: user.token, title: { id: created.id, titleAr: 'فيلم اختبار ٢', type: 'movie', categoryId: 'c1', status: 'published' } }).title;
ok('editor can edit title', edited.titleAr === 'فيلم اختبار ٢');
throws('editor cannot delete title', () => call('deleteTitle', { token: user.token, titleId: created.id }), 403);
throws('superadmin cannot demote self', () => call('setRole', { token: admin.token, userId: admin.me.id, role: 'user' }), 400);

// Search / filters
ok('search by Arabic title', call('search', { q: 'مطاردة' }).results.length === 1);
ok('filter by type', call('search', { type: 'series' }).results.every(t => t.type === 'series'));
ok('filter by category', call('search', { categoryId: 'c3' }).results.every(t => t.categoryId === 'c3'));
ok('sort by rating', (() => { const r = call('search', { sort: 'rating' }).results; return r[0].rating >= r[1].rating; })());

// Watchlist / history / ratings
let mine = call('toggleWatchlist', { token: user.token, titleId: 'm1' });
ok('watchlist add', mine.watchlist.includes('m1'));
mine = call('toggleWatchlist', { token: user.token, titleId: 'm1' });
ok('watchlist remove', !mine.watchlist.includes('m1'));
mine = call('markWatched', { token: user.token, titleId: 's1', episodeId: 'x' });
ok('history recorded', mine.history[0].titleId === 's1');
mine = call('rate', { token: user.token, titleId: 'm2', stars: 5 });
ok('rating saved', mine.ratings.m2 === 5);

// Categories / home rows / stats / activity
call('saveCategory', { token: admin.token, category: { nameAr: 'رعب', nameEn: 'Horror' } });
ok('category created', call('bootstrap').categories.some(c => c.nameEn === 'Horror'));
const rows = call('saveHomeRows', { token: admin.token, rows: [{ titleAr: 'الأفضل', kind: 'top' }, { titleAr: 'أفلام', kind: 'movie' }] }).homeRows;
ok('home rows reordered', rows.length === 2 && rows[0].order === 1);
const st = call('stats', { token: admin.token });
ok('stats counts', st.users === 2 && st.movies >= 6 && st.episodes > 0);
ok('activity logged', call('activity', { token: admin.token }).activity.length > 0);
call('deleteTitle', { token: admin.token, titleId: created.id });
ok('admin deletes title', !call('bootstrap', { token: admin.token }).titles.some(t => t.id === created.id));

try { fs.unlinkSync(process.env.CINEMAX_DATA); } catch (e) {}
console.log(fail === 0 ? 'LOGIC OK ' + pass + '/' + pass : 'FAILED ' + fail);
process.exit(fail ? 1 : 0);
