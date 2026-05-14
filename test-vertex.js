require('dotenv').config();
const https = require('https');
const { execSync } = require('child_process');

const GCLOUD = 'C:/Users/danie/AppData/Local/Google/Cloud SDK/google-cloud-sdk/bin/gcloud.cmd';

let token;
try {
  token = execSync(`"${GCLOUD}" auth application-default print-access-token`).toString().trim();
  console.log('[auth] Token obtained\n');
} catch (e) {
  console.error('[auth] Failed:', e.message);
  process.exit(1);
}

// Try the Generative Language API (AI Studio endpoint) with OAuth token
// This bypasses the API key quota and uses the billing account directly
function testGenLang(model) {
  return new Promise(resolve => {
    const body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'hi' }] }] });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/${model}:generateContent`,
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
        const ok = res.statusCode === 200 ? '✅ WORKS' : `❌ ${res.statusCode}`;
        console.log(`${ok} | generativelanguage API + OAuth | model: ${model}`);
        if (res.statusCode === 200) {
          console.log('   Response:', JSON.parse(d).candidates?.[0]?.content?.parts?.[0]?.text?.slice(0, 60));
        } else {
          console.log('  ', JSON.parse(d).error?.message?.slice(0, 140));
        }
        resolve();
      });
    });
    req.on('error', e => { console.log(`❌ NET | ${model} | ${e.message}`); resolve(); });
    req.write(body);
    req.end();
  });
}

(async () => {
  await testGenLang('gemini-2.0-flash');
  await testGenLang('gemini-1.5-flash');
  await testGenLang('gemini-flash-latest');
})();
