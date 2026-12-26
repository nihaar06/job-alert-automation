// Read every non-Workday company site, then the job boards (Adzuna, Google Jobs through JSearch).
const T0 = Date.now(), sleep = (ms) => new Promise(r => setTimeout(r, ms));
const cfg = $('Config').first().json, sd = $getWorkflowStaticData('global'), e = encodeURIComponent;
sd.agg = sd.agg || {};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const str = (v) => (v == null ? '' : typeof v === 'object' ? (v.name || v.display_name || v.city || '') : String(v));
const decode = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const clean = (s) => decode(decode(s)).replace(/<[/](p|li|div|h[1-6])>|<br *[/]?>/gi, '. ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const errMsg = (x) => String((x && x.message) || x).slice(0, 90);
const call = async (o, tries = 3) => {
  for (let i = 1; ; i++) {
    try { return await this.helpers.httpRequest({ timeout: 25000, ...o, headers: { 'User-Agent': UA, Accept: 'application/json', ...(o.headers || {}) } }); }
    catch (err) { const m = errMsg(err); if (i >= tries || !/429|50[0-9]|timeout|ECONN|socket|EAI_AGAIN/i.test(m)) throw err; await sleep(i * 4000); }
  }
};
const http = async (o, tries) => { let r = await call({ json: true, ...o }, tries); if (typeof r === 'string') { try { r = JSON.parse(r); } catch (x) { throw new Error('site sent a web page instead of job data'); } } return r; };
const text = async (url) => { const r = await call({ url, json: false, headers: { Accept: 'text/html,*/*' } }); return typeof r === 'string' ? r : JSON.stringify(r); };
const sec = (n) => { n = Number(n); return n ? new Date(n < 1e12 ? n * 1000 : n).toISOString() : ''; };
const yes = (v) => v === true || v === 1 || v === '1' || v === 'true';

const A = {
  async amazon() { const out = [];
    for (let p = 0; p < 10; p++) {
      const j = await http({ url: 'https://www.amazon.jobs/en/search.json?normalized_city_name%5B%5D=Hyderabad&result_limit=100&sort=recent&offset=' + p * 100 });
      const l = j.jobs || [];
      for (const x of l) out.push({ title: x.title, url: 'https://www.amazon.jobs' + x.job_path, location: 'Hyderabad', hydConfirmed: true, campus: yes(x.university_job) || yes(x.is_intern), desc: clean(x.basic_qualifications) + '. ' + clean(x.description), full: true, posted: x.posted_date });
      if (l.length < 100) break;
    } return out; },
  async eightfold(c) { const [base, dom] = c.endpoint.split('|').map(x => x.trim()); const errs = [];
    const styles = [
      { u: (p) => base + '/api/pcsx/search?domain=' + e(dom) + '&query=&location=Hyderabad&sort_by=timestamp&start=' + p * 10, d: (id) => base + '/api/pcsx/position_details?position_id=' + id + '&domain=' + e(dom) + '&hl=en' },
      { u: (p) => base + '/api/apply/v2/jobs?domain=' + e(dom) + '&location=Hyderabad&num=10&sort_by=timestamp&start=' + p * 10, d: (id) => base + '/api/apply/v2/jobs/' + id + '?domain=' + e(dom) }];
    for (const s of styles) { try { const out = [];
      for (let p = 0; p < 25; p++) { const j = await http({ url: s.u(p), headers: { Referer: base + '/careers' } }); const l = j.positions || (j.data && j.data.positions) || [];
        for (const x of l) { const pu = x.positionUrl || x.canonicalPositionUrl || '/careers/job/' + x.id; out.push({ title: x.name, url: /^http/.test(pu) ? pu : base + pu, location: Array.isArray(x.locations) ? x.locations.map(str).join(' / ') : str(x.location), posted: sec(x.postedTs || x.t_create), detailUrl: s.d(x.id) }); }
        if (l.length < 10) break; }
      if (out.length || s === styles[1]) return out; errs.push('0 jobs'); } catch (err) { errs.push(errMsg(err)); } }
    if (errs[0] === '0 jobs') return []; throw new Error(errs[0]); },
  async oracle(c) { const [host, site] = c.endpoint.split('|').map(x => x.trim()), out = [];
    for (let p = 0; p < 10; p++) { const j = await http({ url: host + '/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber=' + site + ',keyword=Hyderabad,limit=25,offset=' + p * 25 + ',sortBy=POSTING_DATES_DESC' });
      const l = ((j.items || [])[0] || {}).requisitionList || [];
      for (const x of l) out.push({ title: x.Title, url: host + '/hcmUI/CandidateExperience/en/sites/' + site + '/job/' + x.Id, location: [x.PrimaryLocation, ...(x.secondaryLocations || []).map(s => s.Name)].join(' / '), posted: x.PostedDate, desc: clean(x.ShortDescriptionStr),
        detailUrl: host + '/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22' + x.Id + '%22,siteNumber=' + site });
      if (l.length < 25) break; } return out; },
  async successfactors(c) { const base = c.endpoint.replace(/[/]+$/, ''), out = [], seen = new Set();
    for (let p = 0; p < 10; p++) { const h = await text(base + '/search/?q=&locationsearch=Hyderabad&sortColumn=referencedate&sortDirection=desc&startrow=' + p * 25); let n = 0;
      for (const r of h.split(/<tr[^>]*data-row/i).slice(1)) { n++; const a = r.match(/<a[^>]*href="([^"]+)"[^>]*jobTitle-link[^>]*>([^<]+)</i) || r.match(/<a[^>]*jobTitle-link[^>]*href="([^"]+)"[^>]*>([^<]+)</i); if (!a || seen.has(a[1])) continue; seen.add(a[1]);
        const u = decode(a[1]), d = r.match(/jobDate[^>]*>\s*([^<]+)</i); out.push({ title: clean(a[2]), url: /^http/.test(u) ? u : base + u, location: 'Hyderabad', hydConfirmed: true, posted: d ? clean(d[1]) : '', detailUrl: /^http/.test(u) ? u : base + u }); }
      if (n < 25) break; }
    if (!out.length) throw new Error('no jobs found on the page'); return out; },
  async greenhouse(c) { const j = await http({ url: 'https://boards-api.greenhouse.io/v1/boards/' + e(c.endpoint) + '/jobs?content=true' });
    return (j.jobs || []).map(x => ({ title: x.title, url: x.absolute_url, location: str(x.location) + ' / ' + (x.offices || []).map(o => o.name).join(' / '), desc: clean(x.content), full: true, posted: x.first_published || x.updated_at })); },
  async lever(c) { const j = await http({ url: 'https://api.lever.co/v0/postings/' + e(c.endpoint) + '?mode=json' });
    return (Array.isArray(j) ? j : []).map(x => { const k = x.categories || {}; return { title: x.text, url: x.hostedUrl, location: [k.location, ...(k.allLocations || [])].join(' / '), desc: [x.descriptionPlain, ...(x.lists || []).map(l => l.text + ': ' + clean(l.content)), x.additionalPlain].join('. '), full: true, posted: sec(x.createdAt) }; }); },
  async ashby(c) { const j = await http({ url: 'https://api.ashbyhq.com/posting-api/job-board/' + e(c.endpoint) + '?includeCompensation=true' });
    return (j.jobs || []).map(x => ({ title: x.title, url: x.jobUrl, location: [x.location, ...(x.secondaryLocations || []).map(l => l.location)].join(' / ') + (x.isRemote ? ' Remote' : ''), desc: x.descriptionPlain || clean(x.descriptionHtml), full: true, posted: x.publishedAt })); },
  async smartrecruiters(c) { const out = [], id = c.endpoint;
    for (let p = 0; p < 5; p++) { const j = await http({ url: 'https://api.smartrecruiters.com/v1/companies/' + e(id) + '/postings?country=in&city=Hyderabad&limit=100&offset=' + p * 100 }); const l = j.content || [];
      for (const x of l) out.push({ title: x.name, url: 'https://jobs.smartrecruiters.com/' + id + '/' + x.id, location: 'Hyderabad', hydConfirmed: true, desc: [x.experienceLevel && x.experienceLevel.label, x.typeOfEmployment && x.typeOfEmployment.label].filter(Boolean).join(' '), posted: x.releasedDate, detailUrl: 'https://api.smartrecruiters.com/v1/companies/' + e(id) + '/postings/' + x.id });
      if (l.length < 100) break; } return out; },
};

const jobs = [], stats = [];
const list = $('Company List').first().json.companies.filter(c => c.enabled && A[c.ats]);
const runOne = async (c) => {
  if (Date.now() - T0 > 200000) { stats.push({ source: c.company, kind: c.ats, status: 'error', count: 0, error: 'ran out of time' }); return; }
  try { let n = 0;
    for (const o of await A[c.ats](c)) if (o.title && o.url) { n++; jobs.push({ company: c.company, tier: c.tier, kind: c.ats, direct: true, title: clean(o.title).slice(0, 160), url: String(o.url), location: clean(o.location).slice(0, 200), desc: String(o.desc || '').slice(0, 7000), full: !!o.full, posted: String(o.posted || '').slice(0, 30), hydConfirmed: !!o.hydConfirmed, campus: !!o.campus, detailUrl: o.detailUrl || '' }); }
    stats.push({ source: c.company, kind: c.ats, status: 'ok', count: n });
  } catch (err) { stats.push({ source: c.company, kind: c.ats, status: 'error', count: 0, error: errMsg(err) }); }
};
let at = 0; await Promise.all([1, 2, 3, 4, 5].map(async () => { while (at < list.length) await runOne(list[at++]); }));

// Job boards have small free limits: each search runs at most once every aggregatorMinHours, one after another; a failed search is retried next run.
const gapMs = (Number(cfg.aggregatorMinHours) || 12) * 3600000 - 1800000, boards = [];
if (cfg.adzunaAppId && cfg.adzunaAppKey) {
  const base = (pg) => 'https://api.adzuna.com/v1/api/jobs/in/search/' + pg + '?app_id=' + e(cfg.adzunaAppId) + '&app_key=' + e(cfg.adzunaAppKey) + '&results_per_page=50&sort_by=date&max_days_old=14&where=Hyderabad&category=it-jobs';
  const no = '&what_exclude=' + e('senior lead manager principal director architect');
  boards.push(['Adzuna internships', 'adzuna', base(1) + '&what_or=' + e('intern internship trainee apprentice')], ['Adzuna freshers', 'adzuna', base(1) + '&what_or=' + e('fresher freshers graduate entry-level junior') + no], ['Adzuna tech jobs', 'adzuna', base(1) + '&what_or=' + e('software engineer developer data scientist machine learning') + no], ['Adzuna tech jobs 2', 'adzuna', base(2) + '&what_or=' + e('software engineer developer data scientist machine learning') + no]);
}
const jsBase = String(cfg.jsearchEndpoint || 'https://jsearch.p.rapidapi.com/search').trim().split('?')[0];
if (cfg.jsearchKey) for (const q of String(cfg.jsearchQueries).split(';').map(x => x.trim()).filter(Boolean))
  boards.push(['Google Jobs: ' + q.slice(0, 26), 'jsearch', jsBase + '?query=' + e(q) + '&page=1&num_pages=1&country=in&date_posted=week' + (/intern/i.test(q) ? '&employment_types=INTERN' : '&job_requirements=no_experience')]);
let ran = 0;
for (const [name, kind, url] of boards) {
  if (Date.now() - (sd.agg[name] || 0) < gapMs) continue;
  try { let l;
    if (kind === 'adzuna') { const j = await http({ url }, 2); l = (j.results || []).map(x => ({ company: str(x.company), title: x.title, url: x.redirect_url, location: str(x.location), desc: clean(x.description), posted: x.created, payMax: String(x.salary_is_predicted) === '0' && x.salary_max > 50000 ? x.salary_max / 100000 : null, payMin: String(x.salary_is_predicted) === '0' && x.salary_min > 50000 ? x.salary_min / 100000 : null })); }
    else { const j = await http({ url, headers: { 'X-RapidAPI-Key': cfg.jsearchKey, 'X-RapidAPI-Host': jsBase.split('/')[2] } }, 1); const d = j.data, raw = Array.isArray(d) ? d : (d && (d.jobs || d.results)) || j.jobs || [];
      l = raw.map(x => { const yr = /YEAR/i.test(x.job_salary_period || ''); return { company: x.employer_name, title: x.job_title, url: x.job_apply_link || x.job_google_link, location: [x.job_city, x.job_state, x.job_location, x.job_is_remote ? 'Remote India' : ''].filter(Boolean).join(', '), desc: clean([((x.job_highlights || {}).Qualifications || []).join('. '), x.job_description].join('. ')), full: true, posted: x.job_posted_at_datetime_utc, payMax: yr && x.job_max_salary > 50000 ? x.job_max_salary / 100000 : null, payMin: yr && x.job_min_salary > 50000 ? x.job_min_salary / 100000 : null }; }); }
    let n = 0; for (const o of l) if (o.title && o.url) { n++; jobs.push({ ...o, company: clean(o.company), tier: '', kind, direct: false, title: clean(o.title).slice(0, 160), url: String(o.url), location: clean(o.location).slice(0, 160), desc: String(o.desc || '').slice(0, 6000), full: !!o.full, posted: String(o.posted || '').slice(0, 30) }); }
    stats.push({ source: name, kind, status: 'ok', count: n }); sd.agg[name] = Date.now(); ran++;
  } catch (err) { stats.push({ source: name, kind, status: 'error', count: 0, error: errMsg(err) }); }
  await sleep(3000);
}
return [{ json: { jobs, stats, boardsRan: ran } }];
