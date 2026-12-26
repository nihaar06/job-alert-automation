const cfg = $('Config').first().json, sd = $getWorkflowStaticData('global');
sd.seen = sd.seen || {}; sd.fails = sd.fails || {};
const batches = $('Filter Jobs').all().map(i => i.json), now = Date.now();
const remember = (j) => { for (const k of j.keys) sd.seen[k] = now; delete sd.fails[j.url]; };
const grab = (o, k) => (o.match(new RegExp('"' + k + '"\\s*:\\s*"([^"]*)')) || [])[1] || '';
const salvage = (txt) => { const out = []; for (const m of txt.matchAll(/\{[^{}]*?"index"\s*:\s*(\d+)[^{}]*?\}/g)) { try { out.push(JSON.parse(m[0])); } catch (e) { const s = m[0].match(/"score"\s*:\s*(\d+)/); if (s) out.push({ index: Number(m[1]), score: Number(s[1]), eligibility: grab(m[0], 'eligibility'), evidence: grab(m[0], 'evidence'), reason: grab(m[0], 'reason'), skills: grab(m[0], 'skills') }); } } return out; };
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
const zeroYears = /\b0\s*(?:-|–|to)\s*[1-9]\d?\s*\+?\s*(?:years?|yrs?)/i;
// words that really show experience is needed; plain "experience with Python" is a skill, not years of work
const showsExperience = /\b[1-9]\d?\s*(?:\+|plus|-|–|to)?\s*\d*\s*\+?\s*(?:years?|yrs?)|\byears?\b.{0,40}experience|\bexperienced\b|\b(?:senior|lead|manager|proven|extensive|seasoned|expert|expertise|strong hands-on)\b|master'?s|ph\.?d|m\.?tech|mba|\b20[2-3]\d\b/i;
const scored = [], unscored = [], errors = []; let retry = 0;
$input.all().forEach((it, bi) => {
  const batch = batches[bi]; if (!batch) return;
  const txt = String(it.json.text || it.json.output || '').replace(/```json|```/g, '').trim();
  if (!txt) errors.push(String((it.json.error && (it.json.error.message || it.json.error)) || 'empty AI reply').slice(0, 120));
  let got = []; try { const m = txt.match(/\{[\s\S]*\}/); got = JSON.parse(m ? m[0] : txt).matches || []; } catch (e) { got = salvage(txt); }
  const by = new Map(got.map(x => [Number(x.index), x]));
  for (const j of batch.jobs) {
    const x = by.get(j.index);
    if (!x) { sd.fails[j.url] = (sd.fails[j.url] || 0) + 1; if (sd.fails[j.url] >= 3) unscored.push({ ...j, elig: j.fresherSignal ? 'FRESHER_OK' : 'UNCLEAR', score: null, reason: '' }); else retry++; continue; }
    let elig = String(x.eligibility || '').toUpperCase(); if (!['FRESHER_OK', 'UNCLEAR', 'EXPERIENCED'].includes(elig)) elig = 'UNCLEAR';
    const jobText = ' ' + norm(j.title + ' ' + j.jd) + ' ';
    let evidence = String(x.evidence || '').slice(0, 160);
    // only show a quote or a skill if those words really are in the job text
    const real = norm(evidence).length > 5 && jobText.includes(norm(evidence));
    const skills = String(x.skills || '').split(',').map(t => t.trim()).filter(t => t && jobText.includes(' ' + norm(t) + ' ')).join(', ');
    // the AI may reject a job only when its quote proves it
    if (elig === 'EXPERIENCED') { if (zeroYears.test(evidence)) elig = 'FRESHER_OK'; else if (!real || !showsExperience.test(evidence)) { elig = 'UNCLEAR'; evidence = ''; } }
    if (elig === 'FRESHER_OK' && !real && !j.fresherSignal) elig = 'UNCLEAR';
    if (elig === 'UNCLEAR' && j.fresherSignal) elig = 'FRESHER_OK';
    let score = Number(x.score) || 0; if (!j.hasJD) score = Math.min(score, 70); // only part of the text was readable, so no high scores
    scored.push({ ...j, elig, evidence: real && norm(evidence) !== norm(j.title) ? evidence : '', score: j.noText ? null : score, reason: j.noText ? '' : String(x.reason || ''), skills: j.noText ? '' : skills });
  }
});
const min = Number(cfg.minScore) || 60;
const rejected = scored.filter(j => j.elig === 'EXPERIENCED');
const ok = scored.filter(j => j.elig !== 'EXPERIENCED' && (cfg.showUnclear !== false || j.elig === 'FRESHER_OK'));
const low = ok.filter(j => j.score != null && j.score < min);
const rank = (j) => (j.elig === 'FRESHER_OK' ? 0 : 1);
const matches = [...ok.filter(j => j.score == null || j.score >= min), ...unscored].sort((a, b) => rank(a) - rank(b) || (b.score || 0) - (a.score || 0));
// jobs we decided against are remembered now; jobs going into the email are remembered only after it is sent
for (const j of [...rejected, ...low]) remember(j);
const keep = (Number(cfg.seenDays) || 120) * 86400000;
for (const k of Object.keys(sd.seen)) if (now - sd.seen[k] > keep) delete sd.seen[k];
const ks = Object.keys(sd.seen); if (ks.length > 12000) ks.sort((a, b) => sd.seen[a] - sd.seen[b]).slice(0, ks.length - 12000).forEach(k => delete sd.seen[k]);
for (const k of Object.keys(sd.fails)) if (sd.fails[k] > 5) delete sd.fails[k];
return [{ json: { matches, belowMin: low.length, low: low.map(j => j.company + ' - ' + j.title + ' ' + j.score), rejected: rejected.map(j => ({ company: j.company, title: j.title, evidence: j.evidence })), scoredCount: scored.length, retryLater: retry, aiErrors: [...new Set(errors)] } }];
