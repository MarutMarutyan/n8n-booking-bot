'use strict';
const fs   = require('fs');
const http = require('http');
const path = require('path');

const TR     = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'translations.json'), 'utf8'));
const API_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID = 'uj2f8C-ic5uRw-j3ICCeN';

function apiGet(id) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '45.76.88.118', port: 5678,
      path: '/api/v1/workflows/' + id, method: 'GET',
      headers: { 'X-N8N-API-KEY': API_KEY }
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error', reject); req.end();
  });
}
function apiPut(id, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request({
      hostname: '45.76.88.118', port: 5678,
      path: '/api/v1/workflows/' + id, method: 'PUT',
      headers: { 'Content-Type':'application/json','X-N8N-API-KEY':API_KEY,'Content-Length':Buffer.byteLength(body) }
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error', reject); req.write(body); req.end();
  });
}

async function main() {
  console.log('Fetching telegram_v5...');
  const wf = await apiGet(TG_WF_ID);
  if (!wf.nodes) { console.error('Failed:', JSON.stringify(wf).slice(0,200)); process.exit(1); }
  console.log('Nodes:', wf.nodes.length);

  const find = name => wf.nodes.find(n => n.name === name);

  // ── FIX 1: Is /my_bookings? — правильные ссылки на Extract Data ──
  const myb = find('Is /my_bookings?');
  if (myb) {
    myb.parameters.conditions = {
      options: { version: 2, leftValue: '', caseSensitive: true, typeValidation: 'loose' },
      conditions: [
        {
          id: 'c-my-bookings-text',
          leftValue: "={{ $('Extract Data').item.json.text }}",
          rightValue: '/my_bookings',
          operator: { type: 'string', operation: 'equals', singleValue: true }
        },
        {
          id: 'c-my-bookings-callback',
          leftValue: "={{ $('Extract Data').item.json.callbackData }}",
          rightValue: 'my_bookings',
          operator: { type: 'string', operation: 'equals', singleValue: true }
        }
      ],
      combinator: 'or'
    };
    myb.parameters.looseTypeValidation = true;
    console.log('FIX 1: Is /my_bookings? — conditions fixed (Extract Data references)');
  } else {
    console.log('SKIP 1: Is /my_bookings? not found');
  }

  // ── FIX 2: Is /language? — правильная ссылка на Extract Data ──
  const isLang = find('Is /language?');
  if (isLang) {
    isLang.parameters.conditions = {
      options: { version: 2, leftValue: '', caseSensitive: true, typeValidation: 'loose' },
      conditions: [
        {
          id: 'c-language-text',
          leftValue: "={{ $('Extract Data').item.json.text }}",
          rightValue: '/language',
          operator: { type: 'string', operation: 'equals', singleValue: true }
        },
        {
          id: 'c-language-callback',
          leftValue: "={{ $('Extract Data').item.json.callbackData }}",
          rightValue: 'language',
          operator: { type: 'string', operation: 'equals', singleValue: true }
        }
      ],
      combinator: 'or'
    };
    isLang.parameters.looseTypeValidation = true;
    console.log('FIX 2: Is /language? — conditions fixed');
  } else {
    console.log('SKIP 2: Is /language? not found');
  }

  // ── FIX 3: Ask Language — исправить битый текст ──
  const askLang = find('Ask Language');
  if (askLang) {
    askLang.parameters.text = TR.select_language.text;
    console.log('FIX 3: Ask Language text =', TR.select_language.text);
  } else {
    console.log('SKIP 3: Ask Language not found');
  }

  // ── FIX 4: I18N Ask Master — пустые слоты НЕ показывают "Любой" ──
  const iMaster = find('I18N Ask Master');
  if (iMaster) {
    const textRu = JSON.stringify(TR.select_master.ru);
    const textHy = JSON.stringify(TR.select_master.hy);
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
      "// Фильтруем активных мастеров (поддержка 'TRUE', 'TRUE ', true, undefined)",
      "const s = masters.filter(m => {",
      "  const a = String(m.active || '').trim().toUpperCase();",
      "  return a === '' || a === 'TRUE' || a === '1';",
      "}).slice(0, 4);",
      "",
      "// Пустые слоты — пустая строка + 'noop' (не 'Любой'!)",
      "const btn = (i) => s[i] ? getName(s[i]) : '';",
      "const cb  = (i) => s[i] ? 'master_' + s[i].id : 'noop';",
      "",
      "return [{ json: {",
      "  chatId,",
      "  text: texts[lang] || texts.ru,",
      "  b00: btn(0), c00: cb(0),",
      "  b01: btn(1), c01: cb(1),",
      "  b10: btn(2), c10: cb(2),",
      "  b11: btn(3), c11: cb(3),",
      "  count: s.length",
      "} }];"
    ].join('\n');
    console.log('FIX 4: I18N Ask Master — empty slots fixed (no Любой/ցанкацац)');
  } else {
    console.log('SKIP 4: I18N Ask Master not found');
  }

  // ── FIX 5: I18N Services — добавить b20/b21, b30/b31 для 8 услуг ──
  const i18nSvc = find('I18N Services');
  if (i18nSvc) {
    const textRu = JSON.stringify(TR.select_service.ru);
    const textHy = JSON.stringify(TR.select_service.hy);
    i18nSvc.parameters.jsCode = [
      "const apiResponse = $('Fetch Services API').first().json;",
      "const services = apiResponse.services || [];",
      "const lang = ($('Save Language').first().json.language || 'ru');",
      "const chatId = $('Extract Data').item.json.chatId;",
      "",
      "const texts = { ru: " + textRu + ", hy: " + textHy + " };",
      "const getName = (sv) => lang === 'hy' ? (sv.name_hy || sv.name_ru) : (sv.name_ru || sv.name_hy);",
      "",
      "const s = services;",
      "// Zero-width space for empty button slots (Telegram requires non-empty text)",
      "const ZWS = '\\u200B';",
      "const btn = (i) => s[i] ? getName(s[i]) : ZWS;",
      "const cb  = (i) => s[i] ? 'service_' + s[i].id : 'noop';",
      "",
      "return [{ json: {",
      "  chatId,",
      "  text: texts[lang] || texts.ru,",
      "  services,",
      "  b00: btn(0), c00: cb(0),",
      "  b01: btn(1), c01: cb(1),",
      "  b10: btn(2), c10: cb(2),",
      "  b11: btn(3), c11: cb(3),",
      "  b20: btn(4), c20: cb(4),",
      "  b21: btn(5), c21: cb(5),",
      "  b30: btn(6), c30: cb(6),",
      "  b31: btn(7), c31: cb(7),",
      "  count: s.length",
      "} }];"
    ].join('\n');
    console.log('FIX 5: I18N Services — now supports up to 8 services');
  } else {
    console.log('SKIP 5: I18N Services not found');
  }

  // ── FIX 5b: Show Services — добавить 2 дополнительные строки (row3, row4) ──
  const showSvc = find('Show Services');
  if (showSvc) {
    const mkRow = (bKey, cKey) => ({
      row: {
        buttons: [
          { text: '={{ $json.' + bKey.split(',')[0] + ' }}', additionalFields: { callback_data: '={{ $json.' + cKey.split(',')[0] + ' }}' } },
          { text: '={{ $json.' + bKey.split(',')[1] + ' }}', additionalFields: { callback_data: '={{ $json.' + cKey.split(',')[1] + ' }}' } }
        ]
      }
    });
    // Rebuild inlineKeyboard rows
    showSvc.parameters.inlineKeyboard = {
      rows: [
        { row: { buttons: [
          { text: '={{ $json.b00 }}', additionalFields: { callback_data: '={{ $json.c00 }}' } },
          { text: '={{ $json.b01 }}', additionalFields: { callback_data: '={{ $json.c01 }}' } }
        ]}},
        { row: { buttons: [
          { text: '={{ $json.b10 }}', additionalFields: { callback_data: '={{ $json.c10 }}' } },
          { text: '={{ $json.b11 }}', additionalFields: { callback_data: '={{ $json.c11 }}' } }
        ]}},
        { row: { buttons: [
          { text: '={{ $json.b20 }}', additionalFields: { callback_data: '={{ $json.c20 }}' } },
          { text: '={{ $json.b21 }}', additionalFields: { callback_data: '={{ $json.c21 }}' } }
        ]}},
        { row: { buttons: [
          { text: '={{ $json.b30 }}', additionalFields: { callback_data: '={{ $json.c30 }}' } },
          { text: '={{ $json.b31 }}', additionalFields: { callback_data: '={{ $json.c31 }}' } }
        ]}}
      ]
    };
    console.log('FIX 5b: Show Services — 4 rows (8 services max)');
  } else {
    console.log('SKIP 5b: Show Services not found');
  }

  // ── Push ──
  console.log('\nPushing telegram_v5...');
  const res = await apiPut(TG_WF_ID, {
    name: wf.name, nodes: wf.nodes, connections: wf.connections,
    settings: wf.settings, staticData: wf.staticData
  });
  if (res.id) {
    console.log('OK telegram_v5 updated, nodes:', res.nodes && res.nodes.length);
    console.log('\nFixed:');
    console.log('  1. Is /my_bookings? — правильные refs на Extract Data');
    console.log('  2. Is /language? — правильные refs на Extract Data');
    console.log('  3. Ask Language — текст исправлен (без битых символов)');
    console.log('  4. I18N Ask Master — пустые слоты больше не показывают Любой');
    console.log('  5. I18N Services + Show Services — до 8 услуг');
  } else {
    console.log('FAIL:', JSON.stringify(res).slice(0,300));
  }
}

main().catch(e => { console.error('FATAL:', e.message, e.stack); process.exit(1); });
