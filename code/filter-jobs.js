// Keep only: Hyderabad (or remote India internships), tech, fresher, not already sent, and no stated pay below the minimum.
const T0 = Date.now(), sleep = (ms) => new Promise(r => setTimeout(r, ms));
const cfg = $('Config').first().json, sd = $getWorkflowStaticData('global');
const { jobs: all, stats: sources, boardsRan } = $input.first().json;
sd.seen = sd.seen || {}; sd.hold = sd.hold || {};
const now = Date.now(), day = 86400000, seenMs = (Number(cfg.seenDays) || 120) * day, gradYear = Number(cfg.gradYear) || 2027, minPay = Number(cfg.minPayLPA) || 0;
const maxY = Number.isFinite(Number(cfg.maxYearsRequired)) ? Number(cfg.maxYearsRequired) : 0;
const norm = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const decode = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const clean = (s) => decode(decode(s)).replace(/<(script|style)[\s\S]*?<[/](script|style)>/gi, ' ').replace(/<[/](p|li|div|h[1-6])>|<br *[/]?>/gi, '. ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/([.]\s*){2,}/g, '. ').trim();

// known companies
const brands = [];
const brand = (name, tier, aliases) => { for (const a of [name, ...String(aliases || '').split(/[;,]/)]) { const k = norm(a); if (k.length >= 2) brands.push({ key: k, name, tier }); } };
for (const c of $('Company List').first().json.companies) brand(c.company, c.tier, c.aliases);
for (const b of String(cfg.extraBrands || '').split(',')) { const [n, t] = b.split(':'); if (n && n.trim()) brand(n.trim(), (t || 'Other').trim(), ''); }
brands.sort((a, b) => b.key.length - a.key.length);
const brandOf = (c) => { const s = ' ' + norm(c) + ' '; return brands.find(b => b.key.length > 4 ? s.includes(' ' + b.key + ' ') : s.startsWith(' ' + b.key + ' ')) || null; };

// title rules
const hydRe = /hyderabad|secunderabad|telangana|gachibowli|hitec|madhapur|kondapur|nanakramguda|\bhyd\b/i;
const internRe = /\b(intern|interns|internship|internships|trainee|apprentice|apprenticeship|co-?op)\b/i;
const techRe = /software|developer|engineer|\bsde\b|programmer|\bdata\b|machine learning|\bml\b|\bai\b|artificial intelligence|analytics|scientist|back-?end|front-?end|full.?stack|python|\bjava\b|cloud|devops|\bsre\b|reliability|\bqa\b|sdet|\btest(er|ing)?\b|research intern|computer vision|\bnlp\b|\bllm|generative|platform|applied science|cyber|web|mobile|android|\bios\b|technology analyst|programmer analyst|associate technology|graduate|\bit\b/i;
const ex = String(cfg.excludeTitleWords || '').split(',').map(s => s.trim()).filter(Boolean);
const excludeRe = ex.length ? new RegExp('\\b(' + ex.map(esc).join('|') + ')\\b', 'i') : null;
const seniorRe = /\b(senior|sr|snr|lead|leader|principal|principle|staff|manager|mgr|director|head|vp|vice president|architect|avp|svp|expert|sme|distinguished|fellow|advisor|consultant|ii|iii|iv|l[2-9]|sde\s*-?\s*[2-9]|engineer\s*-?\s*[2-9]|mts|smts|lmts|pmts|dmts|experienced|professional)\b/i;
const capsSenior = /\b(ED|EVP|MD)\b/;
const pgTitle = /\b(ph\.?\s?d|master'?s|mba|m\.?tech)\b/i;
const remoteRe = /remote|work from home|\bwfh\b|anywhere/i;
const feeRe = /registration fees?|training fees?|course fees?|(?:security|refundable) deposit|pay after placement|job guarantee|placement guarantee|training (?:and|&|cum|with) placement|\bunpaid\b/i;

// text rules
const minYears = (txt) => { const t = String(txt || ''), ys = [];
  const pats = [/(\d{1,2}(?:\.\d)?)\s*(?:\+|plus)?\s*(?:(?:-|to|–)\s*\d{1,2}(?:\.\d)?\s*)?\+?\s*(?:years?|yrs?)(?:\(s\))?(?![a-z])[^.;]{0,80}?experience/gi, /experience[^.;]{0,40}?(?:of|:|-|minimum|min\.?|at least)\s*(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:(?:-|to|–)\s*\d{1,2}\s*)?(?:years?|yrs?)/gi, /(?:minimum|min\.?|at least)\s*(?:of\s*)?(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)/gi, /(\d{1,2})\s*\+\s*(?:years?|yrs?)\s+(?:of|in|with)\b/gi];
  for (const re of pats) for (const m of t.matchAll(re)) { const ctx = t.slice(Math.max(0, m.index - 35), m.index + m[0].length), n = Number(m[1]);
    if (/non-?internship/i.test(ctx)) { ys.push(n); continue; }
    if (/internship|\bintern\b|academic|coursework|curriculum|years? (?:of )?(?:full[- ]time )?(?:degree|education)|age\b|\b(we|our|history|legacy|founded)\b|full[- ]time education/i.test(ctx)) continue;
    if (n < 30) ys.push(n); }
  return ys.length ? Math.min(...ys) : null; };
const batchYears = (txt) => { const t = String(txt || ''), ys = new Set();
  for (const m of t.matchAll(/(?:batch(?:es)?|class of|graduat\w*|passing[- ]?out|pass[- ]?outs?|year of passing|yop)\b[^.;]{0,40}/gi)) for (const y of m[0].matchAll(/\b20[2-3]\d\b/g)) ys.add(Number(y[0]));
  for (const m of t.matchAll(/((?:\b20[2-3]\d\b\s*(?:,|and|&|\/|or|-)\s*)*\b20[2-3]\d\b)\s+(?:batch|batches|graduates|grads|pass[- ]?outs?|passing)/gi)) for (const y of m[1].matchAll(/20[2-3]\d/g)) ys.add(Number(y[0]));
  return [...ys]; };
const pgOnly = (t) => /\b(master'?s|ph\.?\s?d|m\.?\s?tech|mba|postgraduate)\b/i.test(t) && !/bachelor|b\.?\s?tech|b\.\s?e\b|\bbe\/|undergrad|\bbs\b|\bba\b|b\.?\s?sc|any graduate|any degree/i.test(t);
const deadlineOf = (txt) => { const m = String(txt || '').match(/(?:apply (?:before|by)|application (?:deadline|closes?|close date|end date)|last date(?: to apply| of application)?|closing date)\s*(?:is|:|-|–)?\s*([A-Za-z]{3,9}\.? \d{1,2}(?:st|nd|rd|th)?,? \d{4}|\d{1,2}(?:st|nd|rd|th)? [A-Za-z]{3,9},? \d{4}|\d{4}-\d{2}-\d{2})/i); if (!m) return null; const t = Date.parse(m[1].replace(/(\d)(st|nd|rd|th)/, '$1').replace(',', '')); return isNaN(t) ? null : t; };
const fresherRe = /campus (?:hir|hire|recruit|drive|placement|program|graduate)|(?:on|off)[- ]campus|new[- ]?grad|\bfreshers?\b|graduate (?:engineer )?trainee|university (?:recruit|grad|hire)|early[- ]careers?|entry[- ]level|recent(?:ly)? graduat|\b0\s*(?:-|to|–)\s*[12]\s*(?:years?|yrs?)|no (?:prior )?(?:work |professional )?experience (?:is )?(?:required|necessary|needed)|futureforce|graduate program/i;
// pay in lakhs a year, only from words that are clearly about pay
const payOf = (txt) => { const t = String(txt || '').replace(/(\d),(?=\d)/g, '$1'); let m;
  if ((m = t.match(/(\d{1,2}(?:\.\d+)?)\s*(?:(?:-|to|–)\s*(?:₹|rs\.?|inr)?\s*(\d{1,3}(?:\.\d+)?)\s*)?(?:lpa\b|l\.p\.a|(?:lakhs?|lacs?)\s*(?:per annum|p\.?\s?a\b|\/\s*(?:year|annum)|a year|per year|ctc))/i))) return { max: Number(m[2] || m[1]), text: m[0].trim() };
  if ((m = t.match(/(?:₹|\brs\.?|\binr)\s*(\d{4,6})(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr)?\s*(\d{4,6}))?\s*(?:\/-)?\s*(?:\/|per|a|p\.?)\s*(?:month|m\b)/i))) return { max: Number(m[2] || m[1]) * 12 / 100000, text: m[0].trim() };
  if ((m = t.match(/(?:₹|\brs\.?|\binr)\s*(\d{6,7})(?:\s*(?:-|to|–)\s*(?:₹|rs\.?|inr)?\s*(\d{6,7}))?/i))) return { max: Number(m[2] || m[1]) / 100000, text: m[0].trim() + ' a year' };
  return null; };
const keyText = (txt, max) => { const parts = String(txt || '').split(/(?<=[.;!?])\s+|\s[•·]\s/);
  const hit = parts.filter(p => /experience|years?|yrs|graduat|batch|degree|bachelor|master|fresher|campus|intern|qualif|eligib|pursuing|student|entry|new grad|cgpa|deadline|salary|stipend|\bctc\b|\blpa\b|₹|python|java|sql|machine learning/i.test(p));
  let o = ''; for (const p of hit) { if (o.length + p.length > max) continue; o += p.trim() + ' '; } return (o.length > 150 ? o : String(txt || '').slice(0, max)).trim(); };
const bad = (j) => { const t = j.title + '. ' + (j.desc || '');
  if (!j.isIntern) { const y = minYears(j.desc); if (y != null && y > maxY) return 'experience'; }
  const by = batchYears(t); if (by.length && !by.includes(gradYear)) return 'otherBatch';
  if (pgOnly(j.desc || '')) return 'degree';
  const dl = deadlineOf(j.desc); if (dl && dl < now - day) return 'expired';
  if (!j.direct && feeRe.test(t)) return 'feeOrUnpaid';
  const p = payOf(j.desc); if (p) { j.pay = p.text; j.payLakh = p.max; } else if (j.payMax || j.payMin) { j.payLakh = j.payMax || j.payMin; j.pay = '₹' + (j.payMin ? j.payMin.toFixed(1) + '–' : '') + (j.payMax || j.payMin).toFixed(1) + ' LPA'; }
  if (!j.isIntern && j.payLakh && j.payLakh < minPay) return 'lowPay';
  return ''; };

const dropped = { location: 0, notTech: 0, excludedWord: 0, senior: 0, old: 0, experience: 0, otherBatch: 0, degree: 0, expired: 0, lowPay: 0, feeOrUnpaid: 0, unknownNotFresher: 0, seen: 0, waiting: 0 };
const isSeen = (k, ms) => sd.seen[k] && now - sd.seen[k] < (ms || seenMs);
const directTitles = new Set(all.filter(j => j.direct).map(j => norm(j.company) + '|' + norm(j.title)));
const cand = [];
for (const j of all) {
  const b = j.direct ? null : brandOf(j.company);
  if (b) { j.company = b.name; j.tier = b.tier; } j.known = j.direct || !!b; j.tier = j.tier || 'Other';
  const t = j.title.replace(/[_/]+/g, ' ');
  j.isIntern = internRe.test(t);
  const inHyd = j.hydConfirmed || hydRe.test(j.location) || (!j.direct && hydRe.test(j.title));
  const remote = cfg.includeRemoteInternships && j.isIntern && remoteRe.test(j.location + ' ' + t) && /india/i.test(j.location);
  if (!inHyd && !remote && !j.checkLoc) { dropped.location++; continue; }
  if (!techRe.test(t)) { dropped.notTech++; continue; }
  if (excludeRe && excludeRe.test(t)) { dropped.excludedWord++; continue; }
  if (pgTitle.test(t)) { dropped.degree++; continue; }
  if (!j.isIntern && (seniorRe.test(t) || capsSenior.test(t))) { dropped.senior++; continue; }
  const pt = Date.parse(j.posted); if (!isNaN(pt) && now - pt > (Number(cfg.maxPostAgeDays) || 30) * day) { dropped.old++; continue; }
  const title = norm(j.company) + '|' + norm(j.title);
  // a company-site job is remembered by its own link; a job-board advert by company + title + its text, because boards re-post the same advert under new links
  j.keys = [j.url]; if (!j.direct) j.keys.push('ad|' + title + '|' + norm(j.desc).slice(0, 100)); j.titleKey = title;
  if (j.keys.some(k => isSeen(k)) || (j.direct ? isSeen('board|' + title, 14 * day) : (isSeen('site|' + title) || directTitles.has(title)))) { dropped.seen++; continue; }
  const why = bad(j); if (why) { dropped[why]++; continue; }
  j.mode = remote && !inHyd ? 'Remote (India)' : 'Hyderabad';
  cand.push(j);
}

// open the full job description where the list did not include it
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const detail = async (j) => {
  if (Date.now() - T0 > 235000) { j.late = true; return; }
  const html = j.kind === 'successfactors';
  for (let i = 0; i < 2 && !j.full; i++) { try {
    let r = await this.helpers.httpRequest({ url: j.detailUrl, timeout: 20000, json: !html, headers: { 'User-Agent': UA, Accept: html ? 'text/html' : 'application/json' } });
    let text = '', end = null;
    if (html) { const s = String(r), k = s.search(/class="[^"]*jobdescription/i); text = k > 0 ? '<x ' + s.slice(k, k + 30000).split(/id="(?:job-?map|similar|footer)|class="[^"]*applylink/i)[0] : ''; }
    else { if (typeof r === 'string') r = JSON.parse(r);
      if (j.kind === 'workday') { const p = r.jobPostingInfo || {}; text = p.jobDescription; end = p.endDate; if (p.canApply === false) j.closed = true; if (j.checkLoc) { if (hydRe.test([p.location, ...(p.additionalLocations || [])].join(' '))) j.location = 'Hyderabad + other locations'; else j.wrongPlace = true; } }
      else if (j.kind === 'smartrecruiters') { const s = (r.jobAd && r.jobAd.sections) || {}; text = ['qualifications', 'jobDescription', 'additionalInformation'].map(k => s[k] && s[k].text).filter(Boolean).join('. '); if (r.active === false) j.closed = true; }
      else if (j.kind === 'oracle') { const x = (r.items || [])[0] || {}; text = [x.ExternalQualificationsStr, x.ExternalDescriptionStr, x.ExternalResponsibilitiesStr].filter(Boolean).join('. '); end = x.ExternalPostedEndDate; }
      else if (j.kind === 'eightfold') { const d = r.data || r; text = d.jobDescription || d.job_description; } }
    text = clean(text); if (text.length > 120) { j.desc = (j.desc ? j.desc + '. ' : '') + text.slice(0, 9000); j.full = true; }
    if (end && Date.parse(end) < now - day) j.closed = true;
    break;
  } catch (err) { const m = String((err && err.message) || ''); if (/404|410/.test(m)) { j.closed = true; return; } await sleep(3000); } }
};
const need = cand.filter(j => !j.full && j.detailUrl), wd = need.filter(j => j.kind === 'workday'), other = need.filter(j => j.kind !== 'workday');
let p = 0;
await Promise.all([...[1, 2, 3, 4].map(async () => { while (p < other.length) await detail(other[p++]); }), (async () => { for (const j of wd) { await detail(j); await sleep(1500); } })()]);

const ready = [];
for (const j of cand) {
  if (j.wrongPlace) { dropped.location++; continue; }
  if (j.closed) { dropped.expired++; continue; }
  if (!j.full && j.detailUrl) { // could not open the description: hold it, try again next run, send it as title-only after 3 tries
    if (!j.late) sd.hold[j.url] = (sd.hold[j.url] || 0) + 1;
    if (j.late || j.checkLoc || sd.hold[j.url] < 3) { dropped.waiting++; continue; }
  }
  const why = bad(j); if (why) { dropped[why]++; continue; }
  const t = j.title.replace(/[_/]+/g, ' ') + '. ' + (j.desc || '');
  j.fresherSignal = j.isIntern || j.campus || fresherRe.test(t) || batchYears(t).includes(gradYear);
  if (!j.known && !j.fresherSignal) { dropped.unknownNotFresher++; continue; }
  j.hasJD = j.full || (j.desc || '').length > 1200; j.noText = (j.desc || '').length < 120;
  j.jd = keyText(j.desc, 1100);
  ready.push(j);
}
// one row for the same title at the same company, but every link is kept
const groups = new Map();
for (const j of ready.sort((a, b) => b.direct - a.direct)) { const k = j.titleKey + '|' + (j.direct ? norm(j.jd).slice(0, 60) : ''); const g = groups.get(k);
  if (!g) groups.set(k, { ...j, links: [j.url] }); else { g.links.push(j.url); g.keys.push(...j.keys); } }
const when = (j) => Date.parse(j.posted) || 0;
let jobs = [...groups.values()].sort((a, b) => (b.fresherSignal - a.fresherSignal) || (b.hasJD - a.hasJD) || (when(b) - when(a)));
const afterFilters = jobs.length, max = Number(cfg.maxJobsToScore) || 80;
jobs = jobs.slice(0, max).map((j, i) => ({ index: i, company: j.company, tier: j.tier, kind: j.kind, direct: j.direct, known: j.known, title: j.title, url: j.url, links: j.links, keys: j.keys, titleKey: j.titleKey, location: j.location, mode: j.mode, posted: j.posted, isIntern: j.isIntern, fresherSignal: j.fresherSignal, hasJD: j.hasJD, noText: j.noText, pay: j.pay || '', payLakh: j.payLakh || null, jd: j.jd }));
for (const k of Object.keys(sd.hold)) if (sd.hold[k] > 6) delete sd.hold[k];
const stats = { sources, fetched: all.length, afterFilters, scored: jobs.length, dropped, boardsRan };
if (!jobs.length) return [{ json: { jobs: [], stats } }];
const size = Number(cfg.scoreBatchSize) || 12, out = [];
for (let i = 0; i < jobs.length; i += size) out.push({ json: { jobs: jobs.slice(i, i + size), stats } });
return out;
