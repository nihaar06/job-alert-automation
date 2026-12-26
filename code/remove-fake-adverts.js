// Job-board adverts only: drop backdoor/fee offers and anonymous adverts that just give a phone number,
// plus every other advert from the same poster. Also removes the same advert returned by two searches.
const d = $input.first().json, n = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const known = new Set(); for (const c of $('Company List').first().json.companies) for (const a of [c.company, ...String(c.aliases || '').split(';')]) if (n(a).length > 1) known.add(n(a));
const isKnown = (c) => { const s = ' ' + n(c) + ' '; for (const k of known) if (s.startsWith(' ' + k + ' ')) return true; return false; };
const scam = /back[- ]?door|proxy (?:interview|support)|fake experience|experience certificate provided|registration fees?|training fees?|course fees?|processing fees?|(?:security|refundable) deposit|pay after (?:placement|offer|joining)|need to pay|(?:job|placement) guarantee|100% (?:job|placement)|nothing comes for free/i;
const phone = /(?:[6-9](?:[^a-z0-9]{0,3}[0-9]){9})(?![0-9])/i;
// remember bad posters, so they stay blocked even when a later advert looks clean
const sd = $getWorkflowStaticData('global'); sd.fakePosters = sd.fakePosters || {};
for (const j of d.jobs) if (!j.direct && n(j.company) && !isKnown(j.company)) { const t = j.title + ' ' + j.desc; if (scam.test(t) || phone.test(t)) sd.fakePosters[n(j.company)] = Date.now(); }
const urls = new Set(), jobs = []; let fake = 0; const names = new Set();
for (const j of d.jobs) {
  if (urls.has(j.url)) continue; urls.add(j.url);
  if (!j.direct && !isKnown(j.company) && (!n(j.company) || sd.fakePosters[n(j.company)])) { fake++; names.add(j.company || 'no name'); continue; }
  if (j.payMin && j.payMax && Math.abs(j.payMin - j.payMax) < 0.05) j.payMin = null;
  jobs.push(j);
}
d.stats.push({ source: 'Fake adverts removed', kind: 'info', status: 'resting', count: fake, error: [...names].join(', ') });
return [{ json: { ...d, jobs } }];
