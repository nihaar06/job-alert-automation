// Stops a second run while one is already going, skips the start-up run if one ran recently, and waits for the internet.
const last = Number(($input.first() && $input.first().json.startedAt) || 0);
const mins = (Date.now() - last) / 60000;
const test = $execution.mode === 'test';
const startup = $('When n8n Starts').isExecuted;
if (!test && last && mins < (startup ? 180 : 15)) return [];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 8; i++) {
  try { await this.helpers.httpRequest({ url: 'https://www.google.com/generate_204', timeout: 8000 }); return [{ json: { key: 'last', startedAt: Date.now() } }]; }
  catch (e) { await sleep(20000); }
}
return []; // still offline: the next scheduled run will try again
