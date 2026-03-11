/**
 * Реализует 3 оставшихся пункта i18n:
 * 1. admin_v2: Notify Confirmed / Notify Rejected - bilingual RU+HY
 * 2. tg_v5: No Bookings Message + Fallback Message - i18n Code nodes
 * 3. tg_v5: /language command - new Is /language? IF node
 * Plus: Send Bookings List button i18n
 */
'use strict';
const fs   = require('fs');
const http = require('http');
const { randomUUID } = require('crypto');
const path = require('path');

// Load translations from docs/translations.json
const TR = JSON.parse(fs.readFileSync(
  path.join(__dirname, '..', 'docs', 'translations.json'), 'utf8'
));

const N8N_HOST    = '45.76.88.118';
const N8N_PORT    = 5678;
const API_KEY     = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID    = 'uj2f8C-ic5uRw-j3ICCeN';
const ADMIN_WF_ID = 'IP8CZIXQeB9ow5hJ';

function apiGet(wfId) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: N8N_HOST, port: N8N_PORT,
      path: '/api/v1/workflows/' + wfId, method: 'GET',
      headers: { 'X-N8N-API-KEY': API_KEY }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(new Error('Parse: ' + d.slice(0, 200))); } });
    });
    req.on('error', reject);
    req.end();
  });
}

function apiPut(wfId, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request({
      hostname: N8N_HOST, port: N8N_PORT,
      path: '/api/v1/workflows/' + wfId, method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': API_KEY,
        'Content-Length': Buffer.byteLength(body)
      }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { reject(new Error('Parse: ' + d.slice(0, 200))); } });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function addConn(conns, src, outIdx, dst) {
  if (!conns[src]) conns[src] = { main: [] };
  while (conns[src].main.length <= outIdx) conns[src].main.push([]);
  conns[src].main[outIdx].push({ node: dst, type: 'main', index: 0 });
}

function removeConn(conns, src, outIdx, dst) {
  if (!conns[src] || !conns[src].main || !conns[src].main[outIdx]) return;
  conns[src].main[outIdx] = conns[src].main[outIdx].filter(c => c.node !== dst);
}

// Recursive button text updater
function updateButtonText(obj, search, replace) {
  if (!obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.reduce((f, item) => updateButtonText(item, search, replace) || f, false);
  let found = false;
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'text' && typeof v === 'string' && v.includes(search)) {
      obj[k] = replace; found = true;
    } else if (typeof v === 'object') {
      if (updateButtonText(v, search, replace)) found = true;
    }
  }
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. admin_v2 fixes
// ─────────────────────────────────────────────────────────────────────────────
function fixAdminV2(wf) {
  console.log('\n=== admin_v2: Notify Confirmed / Rejected ===');

  const SEPARATOR = '\n\n\u2015\u2015\u2015\u2015\u2015\n\n';

  const nc1 = wf.nodes.find(n => n.name === 'Notify Confirmed');
  if (nc1) {
    nc1.parameters.text = TR.notify_confirmed.ru + SEPARATOR + TR.notify_confirmed.hy;
    console.log('  ok Notify Confirmed - RU+HY');
  } else {
    console.log('  FAIL: Notify Confirmed not found');
  }

  const nr1 = wf.nodes.find(n => n.name === 'Notify Rejected');
  if (nr1) {
    nr1.parameters.text = TR.notify_rejected.ru + SEPARATOR + TR.notify_rejected.hy;
    console.log('  ok Notify Rejected - RU+HY');
  } else {
    console.log('  FAIL: Notify Rejected not found');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2 & 3. telegram_v5 fixes
// ─────────────────────────────────────────────────────────────────────────────
function fixTelegramV5(wf) {
  console.log('\n=== telegram_v5 ===');
  const nodes = wf.nodes;
  const conns = wf.connections;

  const find = name => nodes.find(n => n.name === name);

  const noBookingsMsg  = find('No Bookings Message');
  const fallbackMsg    = find('Fallback Message');
  const sendBookings   = find('Send Bookings List');
  const formatBookings = find('Format Bookings');
  const isMyBookings   = find('Is /my_bookings?');
  const waitingDate    = find('Waiting Date?');
  const askLanguage    = find('Ask Language');
  const hasBookings    = find('Has Bookings?');
  const waitingName    = find('Waiting Name?');

  // Check required nodes exist
  const required = { noBookingsMsg, fallbackMsg, isMyBookings, waitingDate, askLanguage, hasBookings, waitingName };
  for (const [k, v] of Object.entries(required)) {
    if (!v) console.log('  WARN: not found -', k);
  }

  // ── 2a. I18N No Bookings Code node ──
  if (noBookingsMsg && hasBookings) {
    // Build code string using JSON.stringify to safely embed Unicode strings
    const textRu  = JSON.stringify(TR.my_bookings_empty.ru);
    const textHy  = JSON.stringify(TR.my_bookings_empty.hy);
    const btnRu   = JSON.stringify(TR.btn_book_again.ru);
    const btnHy   = JSON.stringify(TR.btn_book_again.hy);

    const jsCode = [
      "const lang = (() => { try { return $('Get State For Bookings').first().json.language || 'ru'; } catch(e) { return 'ru'; } })();",
      'const texts = { ru: ' + textRu + ', hy: ' + textHy + ' };',
      'const btns  = { ru: ' + btnRu  + ', hy: ' + btnHy  + ' };',
      "return [{ json: { text: texts[lang] || texts.ru, btnBookAgain: btns[lang] || btns.ru } }];"
    ].join('\n');

    nodes.push({
      id: randomUUID(),
      name: 'I18N No Bookings',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [noBookingsMsg.position[0] - 220, noBookingsMsg.position[1]],
      parameters: { jsCode }
    });

    removeConn(conns, 'Has Bookings?', 1, 'No Bookings Message');
    addConn(conns, 'Has Bookings?', 1, 'I18N No Bookings');
    addConn(conns, 'I18N No Bookings', 0, 'No Bookings Message');
    noBookingsMsg.parameters.text = '={{ $json.text }}';
    console.log('  ok I18N No Bookings node added');
  }

  // ── 2b. I18N Fallback Code node ──
  if (fallbackMsg && waitingName) {
    const textRu = JSON.stringify(TR.wrong_input.ru);
    const textHy = JSON.stringify(TR.wrong_input.hy);

    const jsCode = [
      "const lang = (() => { try { return $('Load State').first().json.language || 'ru'; } catch(e) { return 'ru'; } })();",
      'const texts = { ru: ' + textRu + ', hy: ' + textHy + ' };',
      "return [{ json: { text: texts[lang] || texts.ru } }];"
    ].join('\n');

    nodes.push({
      id: randomUUID(),
      name: 'I18N Fallback',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [fallbackMsg.position[0] - 220, fallbackMsg.position[1]],
      parameters: { jsCode }
    });

    removeConn(conns, 'Waiting Name?', 1, 'Fallback Message');
    addConn(conns, 'Waiting Name?', 1, 'I18N Fallback');
    addConn(conns, 'I18N Fallback', 0, 'Fallback Message');
    fallbackMsg.parameters.text = '={{ $json.text }}';
    console.log('  ok I18N Fallback node added');
  }

  // ── 2c. Send Bookings List button + Format Bookings btnBookAgain ──
  if (formatBookings && formatBookings.parameters && formatBookings.parameters.jsCode) {
    const code = formatBookings.parameters.jsCode;
    if (!code.includes('btnBookAgain')) {
      const btnRu = JSON.stringify(TR.btn_book_again.ru);
      const btnHy = JSON.stringify(TR.btn_book_again.hy);
      const extra = '\nconst _btns = { ru: ' + btnRu + ', hy: ' + btnHy + ' };\n';
      // Insert btnBookAgain into returned json
      const patched = code.replace(
        /return\s*\[\s*\{\s*json\s*:\s*\{/,
        extra + 'return [{ json: { btnBookAgain: _btns[lang] || _btns.ru, '
      );
      if (patched !== code) {
        formatBookings.parameters.jsCode = patched;
        console.log('  ok Format Bookings: added btnBookAgain output');
      } else {
        console.log('  WARN: Format Bookings return pattern not matched');
      }
    } else {
      console.log('  - Format Bookings: btnBookAgain already present');
    }
  }

  if (sendBookings) {
    const ok = updateButtonText(sendBookings.parameters, TR.btn_book_again.ru, '={{ $json.btnBookAgain }}');
    console.log(ok
      ? '  ok Send Bookings List: button -> $json.btnBookAgain'
      : '  WARN: Send Bookings List button text not found');
  }

  // ── 3. Is /language? node ──
  if (isMyBookings && waitingDate && askLanguage) {
    const refConds = isMyBookings.parameters.conditions;
    const ver = (refConds && refConds.options && refConds.options.version) ? refConds.options.version : 2;

    nodes.push({
      id: randomUUID(),
      name: 'Is /language?',
      type: 'n8n-nodes-base.if',
      typeVersion: ver >= 2 ? 2.2 : 1,
      position: [
        isMyBookings.position[0] + 240,
        isMyBookings.position[1] + 140
      ],
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: ver },
          conditions: [{
            id: randomUUID(),
            leftValue: '={{ $json.body.message.text }}',
            rightValue: '/language',
            operator: { type: 'string', operation: 'equals', singleValue: true }
          }],
          combinator: 'and'
        },
        looseTypeValidation: true
      }
    });

    removeConn(conns, 'Is /my_bookings?', 1, 'Waiting Date?');
    addConn(conns, 'Is /my_bookings?', 1, 'Is /language?');
    addConn(conns, 'Is /language?', 0, 'Ask Language');
    addConn(conns, 'Is /language?', 1, 'Waiting Date?');

    console.log('  ok Is /language? added: TRUE->Ask Language, FALSE->Waiting Date?');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
async function main() {
  console.log('Fetching workflows...');
  const [adminWf, tgWf] = await Promise.all([apiGet(ADMIN_WF_ID), apiGet(TG_WF_ID)]);

  if (!adminWf.nodes) { console.error('admin_v2 load failed:', JSON.stringify(adminWf).slice(0, 200)); process.exit(1); }
  if (!tgWf.nodes)    { console.error('telegram_v5 load failed:', JSON.stringify(tgWf).slice(0, 200)); process.exit(1); }

  console.log('admin_v2 nodes:', adminWf.nodes.length);
  console.log('telegram_v5 nodes:', tgWf.nodes.length);

  fixAdminV2(adminWf);
  fixTelegramV5(tgWf);

  console.log('\nPushing admin_v2...');
  const adminRes = await apiPut(ADMIN_WF_ID, {
    name: adminWf.name, nodes: adminWf.nodes,
    connections: adminWf.connections, settings: adminWf.settings, staticData: adminWf.staticData
  });
  if (adminRes.id) console.log('OK admin_v2 updated, nodes:', adminRes.nodes && adminRes.nodes.length);
  else console.log('FAIL admin_v2:', JSON.stringify(adminRes).slice(0, 300));

  console.log('\nPushing telegram_v5...');
  const tgRes = await apiPut(TG_WF_ID, {
    name: tgWf.name, nodes: tgWf.nodes,
    connections: tgWf.connections, settings: tgWf.settings, staticData: tgWf.staticData
  });
  if (tgRes.id) console.log('OK telegram_v5 updated, nodes:', tgRes.nodes && tgRes.nodes.length);
  else console.log('FAIL telegram_v5:', JSON.stringify(tgRes).slice(0, 300));

  if (adminRes.id && tgRes.id) {
    console.log('\n=== ALL DONE ===');
    console.log('1. admin_v2 Notify Confirmed/Rejected - bilingual RU+HY');
    console.log('2. tg_v5 No Bookings Message - i18n via I18N No Bookings Code node');
    console.log('3. tg_v5 Fallback Message - i18n via I18N Fallback Code node');
    console.log('4. tg_v5 Send Bookings List button - i18n');
    console.log('5. tg_v5 /language command - Is /language? IF node added');
  }
}

main().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
