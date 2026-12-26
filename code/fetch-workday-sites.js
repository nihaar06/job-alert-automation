// Workday sites allow only a few requests at a time. Ask slowly, let sites take turns between runs, and stop when they keep refusing.
const T0 = Date.now(), sleep = (ms) => new Promise(r => setTimeout(r, ms)), left = () => 260000 - (Date.now() - T0);
const input = $input.first().json, jobs = input.jobs || [], stats = input.stats || [];
const sd = $getWorkflowStaticData('global'); sd.wd = sd.wd || {};
const day = 86400000, now = Date.now();
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const wdDate = (s) => { s = String(s || ''); let d = null; if (/today/i.test(s)) d = 0; else if (/yesterday/i.test(s)) d = 1; else { const m = s.match(/([0-9]+)([+]?) *day/i); if (m) d = Number(m[1]) + (m[2] ? 1 : 0); } return d == null ? '' : new Date(now - d * day).toISOString(); };
const companies = $('Company List').first().json.companies.filter(c => c.enabled);
const list = companies.filter(c => /^workday/.test(c.ats));
const st = (c) => (sd.wd[c.company] = sd.wd[c.company] || { ok: 0, fails: 0, skip: 0 });
for (const c of list) if (st(c).skip >= now) stats.push({ source: c.company, kind: 'workday', status: 'resting', count: 0 });
const queue = list.filter(c => st(c).skip < now).sort((a, b) => (/try/.test(a.ats) - /try/.test(b.ats)) || ((st(a).at || 0) - (st(b).at || 0))).map(c => ({ c, tries: 0, page: 0, out: [], seen: new Set() }));
const finish = (q, status, error) => { const s = st(q.c);
  if (status === 'ok') { s.ok = now; s.fails = 0; s.skip = 0; } else if (q.tries) { s.fails++; if (/try/.test(q.c.ats) && s.fails >= 3) { s.skip = now + 3 * day; s.fails = 0; } }
  jobs.push(...q.out); stats.push({ source: q.c.company, kind: 'workday', status: q.out.length && status !== 'ok' ? 'partial' : status, count: q.out.length, error, optional: /try/.test(q.c.ats) }); };
let row = 0, pauses = 0, sample = ''; const log = [];
while (queue.length && left() > 60000) {
  const q = queue.shift(), [h, site] = q.c.endpoint.split('/'), host = h + '.myworkdayjobs.com', api = 'https://' + host + '/wday/cxs/' + h.split('.')[0] + '/' + site;
  st(q.c).at = Date.now(); let r;
  try { r = await this.helpers.httpRequest({ method: 'POST', url: api + '/jobs', timeout: 20000, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, headers: { 'User-Agent': UA, Accept: 'application/json' }, body: { appliedFacets: {}, limit: 20, offset: q.page * 20, searchText: 'Hyderabad' } }); } catch (e) { r = { statusCode: 0, body: {} }; }
  const j = r.body || {}, posts = j.jobPostings, noData = r.statusCode === 200 && !Array.isArray(posts);
  if (noData && !sample) sample = String(typeof j === 'string' ? j : JSON.stringify(j)).replace(/<(script|style)[^]*?<.(script|style)>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/ +/g, ' ').slice(0, 300);
  log.push(Math.round((Date.now() - T0) / 1000) + 's ' + q.c.company + ' p' + q.page + ' ' + r.statusCode + (noData ? ' no job data' : r.statusCode === 200 ? ' total=' + j.total + ' got=' + posts.length : ''));
  if (noData || r.statusCode === 429 || r.statusCode === 0 || r.statusCode >= 500) {
    q.tries++; row++;
    if (q.page > 0 && q.tries < 3) queue.unshift(q); else finish(q, 'error', r.statusCode === 429 ? 'too many requests' : noData ? 'site sent no job data' : 'no answer');
    if (row >= 5) { if (pauses++ >= 2) break; row = 0; await sleep(35000); } else await sleep(4000);
    continue;
  }
  row = 0;
  if (r.statusCode !== 200) { q.tries++; finish(q, 'error', 'HTTP ' + r.statusCode); await sleep(2500); continue; }
  for (const x of posts) { const path = x.externalPath || ''; if (!x.title || !path || q.seen.has(path)) continue; q.seen.add(path);
    const loc = String(x.locationsText || ''), multi = /[0-9]+ *location/i.test(loc), sure = /hyderabad/i.test(loc + path);
    q.out.push({ company: q.c.company.replace(' Campus', ''), tier: q.c.tier, kind: 'workday', direct: true, title: String(x.title).slice(0, 160), url: 'https://' + host + '/en-US/' + site + path, location: multi ? (sure ? 'Hyderabad + other locations' : 'Several locations') : (loc || (sure ? 'Hyderabad' : '')), desc: '', posted: wdDate(x.postedOn), hydConfirmed: sure, checkLoc: !sure && multi, campus: / Campus$/.test(q.c.company), detailUrl: api + path }); }
  q.page++; q.tries = 0;
  if (posts.length === 20 && q.page < 5) queue.unshift(q); else finish(q, 'ok');
  await sleep(2500);
}
for (const q of queue) { q.tries = 0; finish(q, 'error', 'its turn comes next run'); }

// second try for sites on the Eightfold system (Microsoft, NVIDIA, Micron ...) that failed a few minutes ago
for (const s of stats.filter(x => x.kind === 'eightfold' && x.status === 'error')) {
  const c = companies.find(x => x.company === s.source); if (!c || left() < 15000) continue;
  const [base, dom] = c.endpoint.split('|').map(x => x.trim()); let n = 0;
  try { for (let p = 0; p < 25 && left() > 10000; p++) {
    let d = await this.helpers.httpRequest({ url: base + '/api/pcsx/search?domain=' + encodeURIComponent(dom) + '&query=&location=Hyderabad&sort_by=timestamp&start=' + p * 10, timeout: 20000, json: true, headers: { 'User-Agent': UA, Accept: 'application/json', Referer: base + '/careers' } });
    if (typeof d === 'string') d = JSON.parse(d); const l = (d.data && d.data.positions) || [];
    for (const x of l) { n++; jobs.push({ company: c.company, tier: c.tier, kind: 'eightfold', direct: true, title: String(x.name || '').slice(0, 160), url: base + (x.positionUrl || '/careers/job/' + x.id), location: (x.locations || []).join(' / '), desc: '', posted: x.postedTs ? new Date(x.postedTs * 1000).toISOString() : '', detailUrl: base + '/api/pcsx/position_details?position_id=' + x.id + '&domain=' + encodeURIComponent(dom) + '&hl=en' }); }
    if (l.length < 10) break; await sleep(4000);
  } s.status = 'ok'; s.error = undefined; } catch (e) { if (n) s.status = 'partial'; }
  s.count = n;
}
stats.push({ source: 'Workday log', kind: 'info', status: 'resting', count: 0, error: log.join(' | ') + (sample ? ' || sample: ' + sample : '') });
return [{ json: { ...input, jobs, stats } }];
