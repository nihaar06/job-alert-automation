// Runs only after the email was accepted, so a failed email never hides a job.
const sd = $getWorkflowStaticData('global'); sd.seen = sd.seen || {};
const now = Date.now(); let n = 0;
if ($('Parse AI Output').isExecuted) for (const j of $('Parse AI Output').first().json.matches || []) { n++; for (const k of j.keys) sd.seen[k] = now; sd.seen[(j.direct ? 'site|' : 'board|') + j.titleKey] = now; for (const u of j.links || []) if (sd.hold) delete sd.hold[u]; }
return [{ json: { remembered: n } }];
