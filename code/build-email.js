const cfg = $('Config').first().json, sd = $getWorkflowStaticData('global');
const s = $('Filter Jobs').first().json.stats || {}, inp = $input.first().json, list = inp.matches || [], d = s.dropped || {};
const main = (s.sources || []).filter(x => !x.optional && x.status !== 'resting'), failed = main.filter(x => x.status === 'error');
const sick = main.length && failed.length > main.length * 0.6;
if (!list.length) { // nothing new: stay quiet, except one warning a day when most sites could not be read
  if (!sick || Date.now() - (sd.lastWarning || 0) < 86400000) return [];
  sd.lastWarning = Date.now();
}
const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const age = (p) => { const t = Date.parse(p); if (isNaN(t)) return ''; const n = Math.floor((Date.now() - t) / 86400000); return n <= 0 ? 'posted today' : 'posted ' + n + (n === 1 ? ' day ago' : ' days ago'); };
const pill = (t, bg, fg) => '<span style="background:' + bg + ';color:' + fg + ';padding:1px 7px;border-radius:8px;font-size:11px">' + t + '</span>';
const check = String(cfg.checkPayCompanies || '').toLowerCase().split(',').map(x => x.trim());
const pay = (m) => m.pay ? '<b>' + (m.isIntern ? 'Stipend/pay: ' : 'Pay: ') + esc(m.pay) + '</b>' : m.isIntern ? 'Stipend not stated' : 'Pay not stated' + (check.includes(m.company.toLowerCase()) ? ' &middot; <span style="color:#b06000">fresher pay at large service companies can be below ' + cfg.minPayLPA + ' LPA, check first</span>' : '');
const row = (m) => {
  const via = m.direct ? 'company site' : m.kind === 'jsearch' ? 'via Google Jobs' : 'via Adzuna';
  const meta = [esc(m.mode === 'Remote (India)' ? 'Remote (India)' : /other locations/.test(m.location) ? m.location : 'Hyderabad'), age(m.posted), via, m.known ? '' : 'company not on your list'].filter(Boolean).join(' &middot; ');
  const more = (m.links || []).slice(1, 6).map((u, i) => '<a href="' + esc(u) + '">' + (i + 2) + '</a>').join(', ');
  const note = m.noText ? 'Only the title could be read, so this is not scored. Open the link to check.' : m.evidence ? 'Job text says: <i>&ldquo;' + esc(m.evidence) + '&rdquo;</i>' : m.hasJD ? '' : 'Only part of the job text could be read. Open the link to check experience.';
  return '<tr><td style="padding:9px 6px;border-bottom:1px solid #eee"><b>' + esc(m.company) + '</b> ' + (m.isIntern ? pill('INTERNSHIP', '#e6f4ea', '#137333') : pill('JOB', '#e8f0fe', '#1a73e8')) + '<br><a href="' + esc(m.url) + '" style="font-size:15px">' + esc(m.title) + '</a>' + (more ? ' <span style="font-size:12px">(more openings: ' + more + ')</span>' : '') + '<br><span style="font-size:12px;color:#666">' + meta + '</span><br><span style="font-size:13px;color:#333">' + pay(m) + '</span>' + (m.reason ? '<br><span style="font-size:13px;color:#444">' + esc(m.reason) + (m.skills ? ' <i>(' + esc(m.skills) + ')</i>' : '') + '</span>' : '') + (note ? '<br><span style="font-size:12px;color:#555">' + note + '</span>' : '') + '</td><td style="padding:9px 6px;border-bottom:1px solid #eee;text-align:center;font-size:16px">' + (m.score == null ? '&ndash;' : '<b>' + m.score + '</b>') + '</td></tr>'; };
const section = (t, note, l) => l.length ? '<h3 style="margin:18px 0 2px">' + t + ' (' + l.length + ')</h3><p style="margin:0 0 4px;font-size:12px;color:#666">' + note + '</p><table style="width:100%;border-collapse:collapse">' + l.map(row).join('') + '</table>' : '';
const good = list.filter(m => m.elig === 'FRESHER_OK'), rest = list.filter(m => m.elig !== 'FRESHER_OK');
const interns = list.filter(m => m.isIntern).length, okN = main.length - failed.length;
const rej = (inp.rejected || []).slice(0, 8).map(r => esc(r.company + ' - ' + r.title)).join('; ');
const head = list.length ? good.length + ' for freshers, ' + rest.length + ' to check' : 'Most job sites could not be read today';
const html = '<div style="font-family:Arial,sans-serif;max-width:700px"><h2 style="margin-bottom:4px">' + head + '</h2><p style="color:#666;margin-top:0;font-size:13px">Hyderabad' + (cfg.includeRemoteInternships ? ' + remote internships in India' : '') + ' &middot; fresher &middot; jobs that state pay below ' + cfg.minPayLPA + ' LPA are removed &middot; only jobs not sent before &middot; number on the right = skill match out of 100</p>'
  + section('&#9989; Open to freshers', 'Internships, campus roles, or job text that accepts freshers.', good)
  + section('&#128269; Check experience before applying', 'No experience requirement was found, but it does not say freshers either.', rest)
  + '<p style="color:#888;font-size:12px;margin-top:20px">Read ' + okN + ' of ' + main.length + ' sources, ' + (s.fetched || 0) + ' listings.' + (failed.length ? ' Not readable this time (tried again next run): ' + failed.map(x => esc(x.source)).join(', ') + '.' : '') + '<br>Removed: ' + (d.location || 0) + ' other cities, ' + ((d.notTech || 0) + (d.excludedWord || 0)) + ' not software/data, ' + (d.senior || 0) + ' senior, ' + (d.experience || 0) + ' ask for experience, ' + (d.otherBatch || 0) + ' other batches, ' + (d.degree || 0) + ' need a Master or PhD, ' + (d.lowPay || 0) + ' below ' + cfg.minPayLPA + ' LPA, ' + (d.feeOrUnpaid || 0) + ' unpaid or asking for fees, ' + ((d.old || 0) + (d.expired || 0)) + ' old or closed, ' + (d.unknownNotFresher || 0) + ' unknown companies not hiring freshers, ' + (d.seen || 0) + ' already seen, ' + (inp.belowMin || 0) + ' poor skill match.' + ((d.waiting || 0) + (inp.retryLater || 0) ? ' ' + ((d.waiting || 0) + (inp.retryLater || 0)) + ' waiting for the next run.' : '') + (rej ? '<br>Rejected after reading the job text: ' + rej + '.' : '') + '</p></div>';
const date = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });
const subject = list.length ? list.length + ' new job' + (list.length === 1 ? '' : 's') + ' (' + good.length + ' for freshers, ' + interns + ' internship' + (interns === 1 ? '' : 's') + ') - ' + date : 'Job Alert Agent: most sites could not be read - ' + date;
return [{ json: { subject, html } }];
