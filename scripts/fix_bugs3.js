'use strict';
const fs   = require('fs');
const http = require('http');
const path = require('path');

const TR = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'translations.json'), 'utf8'));
const API_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID = 'uj2f8C-ic5uRw-j3ICCeN';

// ── Armenian strings (proper Unicode, all lowercase) ──
// "masnaget" = specialist/master (Масnаgет)
const ARM_MASNAGET   = '\u0574\u0561\u057D\u0576\u0561\u0563\u0565\u057F';           // մасnagetіn (nominative)
const ARM_MASNAGETIN = '\u0574\u0561\u057D\u0576\u0561\u0563\u0565\u057F\u056B\u0576'; // մасnagetіn (accusative)

// "Hasttavel" = confirmed (Հастатвел)
const ARM_CONFIRMED  = '\u0540\u0561\u057D\u057F\u0561\u057F\u057E\u0565\u056C';

// "Spasum hasttoutyan" = waiting for confirmation
const ARM_PENDING = '\u054D\u057A\u0561\u057D\u0578\u0582\u0574 \u0570\u0561\u057D\u057F\u0561\u057F\u0578\u0582\u0569\u0575\u0561\u0576';

// Prefix "Ewntrеq" (select) — from select_service.hy (first word)
const ARM_PREFIX = TR.select_service.hy.split(' ')[0];

function apiGet(id) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname:'45.76.88.118', port:5678, path:'/api/v1/workflows/'+id, method:'GET', headers:{'X-N8N-API-KEY':API_KEY} },
      res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error',reject); req.end();
  });
}
function apiPut(id, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request({ hostname:'45.76.88.118', port:5678, path:'/api/v1/workflows/'+id, method:'PUT',
      headers:{'Content-Type':'application/json','X-N8N-API-KEY':API_KEY,'Content-Length':Buffer.byteLength(body)} },
      res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error',reject); req.write(body); req.end();
  });
}

async function main() {
  // ── Fix translations.json ──
  console.log('=== Fix translations.json ===');
  const newSelectMasterHy = ARM_PREFIX + ' ' + ARM_MASNAGETIN + ':';
  console.log('  select_master.hy:', TR.select_master.hy, '->', newSelectMasterHy);
  TR.select_master.hy = newSelectMasterHy;
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'translations.json'), JSON.stringify(TR, null, 2), 'utf8');
  console.log('  translations.json saved');

  // ── Fetch workflow ──
  console.log('\nFetching telegram_v5...');
  const wf = await apiGet(TG_WF_ID);
  if (!wf.nodes) { console.error('Failed:', JSON.stringify(wf).slice(0,200)); process.exit(1); }
  const find = name => wf.nodes.find(n => n.name === name);

  // ── FIX 1: I18N Ask Master ── single column, ZWS for empty ──
  const iMaster = find('I18N Ask Master');
  if (iMaster) {
    const textRu      = JSON.stringify(TR.select_master.ru);
    const textHy      = JSON.stringify(TR.select_master.hy);

    iMaster.parameters.jsCode = [
      "const apiResponse = $('Fetch Masters').first().json;",
      "const masters = apiResponse.masters || [];",
      "const state = $('Get State').first().json || {};",
      "const lang = state.language || 'ru';",
      "const chatId = $('Extract Data').item.json.chatId;",
      "",
      "const texts = { ru: " + textRu + ", hy: " + textHy + " };",
      "const getName = (m) => lang === 'hy' ? (m.name_hy || m.name_ru) : (m.name_ru || m.name_hy);",
      "",
      "const s = masters.filter(m => {",
      "  const a = String(m.active || '').trim().toUpperCase();",
      "  return a === '' || a === 'TRUE' || a === '1';",
      "}).slice(0, 6);",
      "",
      "// Single-column, ZWS placeholder for empty rows so Telegram accepts the message",
      "const ZWS = '\\u200B';",
      "const btn = (i) => s[i] ? getName(s[i]) : ZWS;",
      "const cb  = (i) => s[i] ? 'master_' + s[i].id : 'noop';",
      "",
      "return [{ json: {",
      "  chatId,",
      "  text: texts[lang] || texts.ru,",
      "  b0: btn(0), c0: cb(0),",
      "  b1: btn(1), c1: cb(1),",
      "  b2: btn(2), c2: cb(2),",
      "  b3: btn(3), c3: cb(3),",
      "  b4: btn(4), c4: cb(4),",
      "  b5: btn(5), c5: cb(5),",
      "  count: s.length",
      "} }];"
    ].join('\n');
    console.log('\nFIX 1: I18N Ask Master — single column, ZWS, up to 6 masters');
  }

  // ── FIX 2: Show Masters ── single column 6 rows ──
  const showMasters = find('Show Masters');
  if (showMasters) {
    const mkRow = (b, c) => ({ row: { buttons: [
      { text: '={{ $json.' + b + ' }}', additionalFields: { callback_data: '={{ $json.' + c + ' }}' } }
    ]}});
    showMasters.parameters.inlineKeyboard = {
      rows: [ mkRow('b0','c0'), mkRow('b1','c1'), mkRow('b2','c2'), mkRow('b3','c3'), mkRow('b4','c4'), mkRow('b5','c5') ]
    };
    console.log('FIX 2: Show Masters — 6 single-column rows');
  }

  // ── FIX 3: Format Bookings ── Armenian labels + cancel buttons ──
  const fb = find('Format Bookings');
  if (fb) {
    const titleRu    = JSON.stringify(TR.my_bookings_title.ru);
    const titleHy    = JSON.stringify(TR.my_bookings_title.hy);
    const btnRu      = JSON.stringify(TR.btn_book_again.ru);
    const btnHy      = JSON.stringify(TR.btn_book_again.hy);
    const cancelRu   = JSON.stringify(TR.btn_cancel_booking.ru);
    const cancelHy   = JSON.stringify(TR.btn_cancel_booking.hy);
    const masterHy   = JSON.stringify(ARM_MASNAGET);
    const confirmedHy = JSON.stringify(ARM_CONFIRMED);
    const pendingHy  = JSON.stringify(ARM_PENDING);

    fb.parameters.jsCode = [
      "const bookings = $input.first().json.bookings || [];",
      "let lang = 'ru';",
      "try { lang = $('Get State For Bookings').first().json.language || 'ru'; } catch(e) {}",
      "",
      "const labels = {",
      "  title:     { ru: " + titleRu      + ", hy: " + titleHy     + " },",
      "  master:    { ru: 'Мастер',          hy: " + masterHy    + " },",
      "  confirmed: { ru: 'Подтверждено',   hy: " + confirmedHy + " },",
      "  pending:   { ru: 'Ожидает подтверждения', hy: " + pendingHy + " }",
      "};",
      "const t = (key) => labels[key][lang] || labels[key].ru;",
      "",
      "const cancelLabel  = lang === 'hy' ? " + cancelHy + " : " + cancelRu + ";",
      "const btnBookAgain = lang === 'hy' ? " + btnHy    + " : " + btnRu    + ";",
      "const ZWS = '\\u200B';",
      "",
      "let text = t('title') + '\\n\\n';",
      "const cancelBtns = {};",
      "",
      "bookings.forEach((b, i) => {",
      "  const statusEmoji = b.status === 'confirmed' ? '\\u2705' : '\\u23F3';",
      "  const masterLine  = b.master_name ? '   \\u{1F464} ' + t('master') + ': ' + b.master_name + '\\n' : '';",
      "  text += (i + 1) + '. ' + b.service + '\\n';",
      "  text += '   \\u{1F4C5} ' + b.date + ' ' + b.time + '\\n';",
      "  text += masterLine;",
      "  text += '   ' + statusEmoji + ' ' + (b.status === 'confirmed' ? t('confirmed') : t('pending')) + '\\n\\n';",
      "  if (i < 5 && b.booking_ts) {",
      "    cancelBtns['cancelBtn' + i] = cancelLabel + ' ' + b.date.slice(0,5) + ' ' + b.time;",
      "    cancelBtns['cancelCb'  + i] = 'cancel_' + b.booking_ts;",
      "  }",
      "});",
      "for (let i = bookings.length; i < 5; i++) {",
      "  cancelBtns['cancelBtn' + i] = ZWS;",
      "  cancelBtns['cancelCb'  + i] = 'noop';",
      "}",
      "",
      "return [{ json: { text: text.trim(), btnBookAgain, ...cancelBtns } }];"
    ].join('\n');
    console.log('FIX 3: Format Bookings — Armenian labels + cancel buttons');
  }

  // ── FIX 4: Send Bookings List ── cancel rows + book again ──
  const sbl = find('Send Bookings List');
  if (sbl) {
    const mkCancelRow = (i) => ({ row: { buttons: [
      { text: '={{ $json.cancelBtn' + i + ' }}', additionalFields: { callback_data: '={{ $json.cancelCb' + i + ' }}' } }
    ]}});
    sbl.parameters.inlineKeyboard = {
      rows: [
        mkCancelRow(0), mkCancelRow(1), mkCancelRow(2), mkCancelRow(3), mkCancelRow(4),
        { row: { buttons: [{ text: '={{ $json.btnBookAgain }}', additionalFields: { callback_data: 'start_booking' } }] } }
      ]
    };
    console.log('FIX 4: Send Bookings List — 5 cancel rows + 1 book again');
  }

  // ── Push ──
  console.log('\nPushing telegram_v5...');
  const res = await apiPut(TG_WF_ID, {
    name: wf.name, nodes: wf.nodes, connections: wf.connections,
    settings: wf.settings, staticData: wf.staticData
  });
  if (res.id) {
    console.log('OK updated, nodes:', res.nodes && res.nodes.length);
    console.log('\nDone:');
    console.log('  1. I18N Ask Master: single column, ZWS, up to 6 masters');
    console.log('  2. Show Masters: 6 single-column rows (buttons show, no empty-text crash)');
    console.log('  3. Format Bookings: Armenian master label (' + ARM_MASNAGET + ') + cancel buttons');
    console.log('  4. Send Bookings List: per-booking cancel + book again');
    console.log('  5. translations.json: select_master.hy -> ' + TR.select_master.hy);
  } else {
    console.log('FAIL:', JSON.stringify(res).slice(0,300));
  }
}

main().catch(e => { console.error('FATAL:', e.message, e.stack); process.exit(1); });
