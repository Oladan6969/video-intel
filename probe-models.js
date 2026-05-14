const { execSync } = require('child_process');
const https = require('https');

const GCLOUD = 'C:/Users/danie/AppData/Local/Google/Cloud SDK/google-cloud-sdk/bin/gcloud.cmd';
const PROJECT = 'project-baaea925-67ed-47fe-b41';

const token = execSync(`"${GCLOUD}" auth application-default print-access-token`).toString().trim();
console.log('[auth] token ready\n');

const models = [
  'gemini-2.5-flash-preview-05-20',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-exp',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash-001',
];

function test(model) {
  return new Promise(resolve => {
    const body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'hi' }] }] });
    const path = `/v1/projects/${PROJECT}/locations/us-central1/publishers/google/models/${model}:generateContent`;
    const req = https.request({
      hostname: 'us-central1-aiplatform.googleapis.com',
      path,
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        const status = res.statusCode === 200 ? '✅ WORKS' : `❌ ${res.statusCode}`;
        console.log(`${status}  ${model}`);
        resolve();
      });
    });
    req.on('error', e => { console.log(`❌ NET  ${model}  ${e.message}`); resolve(); });
    req.write(body);
    req.end();
  });
}

(async () => {
  for (const m of models) await test(m);
  console.log('\ndone');
})();
