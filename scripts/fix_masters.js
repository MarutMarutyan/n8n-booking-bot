'use strict';
const fs   = require('fs');
const http = require('http');
const path = require('path');

const TR = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'translations.json'), 'utf8'));
const API_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID = 'uj2f8C-ic5uRw-j3ICCeN';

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
  console.log('Fetching telegram_v5...');
  const wf = await apiGet(TG_WF_ID);
  if (!wf.nodes) { console.error('Failed:', JSON.stringify(wf).slice(0,200)); process.exit(1); }
  const find = name => wf.nodes.find(n => n.name === name);

  const textRu = JSON.stringify(TR.select_master.ru);  // "Выберите мастера:"
  const textHy = JSON.stringify(TR.select_master.hy);  // "Ընтрeq մасnаgетін:"

  // ── FIX 1: I18N Ask Master ──
  // Восстанавливаем оригинальный exclusion-фильтр из коммита ca7f828:
  //   keep master UNLESS active===false или active==='FALSE' (строковое сравнение)
  //   + фильтрация по service_id (split /[,;.]/)
  // ZWS для пустых слотов (убираем "Любой")
  const iMaster = find('I18N Ask Master');
  if (iMaster) {
    iMaster.parameters.jsCode = [
      "const apiResponse = $('Fetch Masters').first().json;",
      "const masters = apiResponse.masters || [];",
      "const state = $('Get State').first().json || {};",
      "const lang = state.language || 'ru';",
      "const chatId = $('Extract Data').item.json.chatId;",
      "const svcId = String(state.service_id || '').trim();",
      "",
      "const texts = { ru: " + textRu + ", hy: " + textHy + " };",
      "const getName = (m) => lang === 'hy' ? (m.name_hy || m.name_ru) : (m.name_ru || m.name_hy);",
      "const ZWS = '\\u200B';",
      "",
      "// Exclusion-фильтр: включаем мастеров, если active не является явно false/FALSE",
      "const s = masters.filter(m => {",
      "  if (!m.id) return false;",
      "  if (m.active === false || String(m.active).trim().toUpperCase() === 'FALSE') return false;",
      "  if (!svcId) return true;",
      "  const svcs = String(m.services || '').split(/[,;.]/).map(x => x.trim()).filter(x => x);",
      "  return svcs.includes(svcId);",
      "});",
      "",
      "// 2 мастера в строке, 3 строки = до 6 мастеров. Пустые слоты — ZWS.",
      "const btn = (i) => s[i] ? getName(s[i]) : ZWS;",
      "const cb  = (i) => s[i] ? 'master_' + s[i].id : 'noop';",
      "",
      "return [{ json: {",
      "  chatId,",
      "  text: texts[lang] || texts.ru,",
      "  b00: btn(0), c00: cb(0),",
      "  b01: btn(1), c01: cb(1),",
      "  b10: btn(2), c10: cb(2),",
      "  b11: btn(3), c11: cb(3),",
      "  b20: btn(4), c20: cb(4),",
      "  b21: btn(5), c21: cb(5),",
      "  count: s.length",
      "} }];"
    ].join('\n');
    console.log('FIX 1: I18N Ask Master — original exclusion filter + correct Armenian + ZWS empty slots');
  } else {
    console.log('SKIP 1: I18N Ask Master not found');
  }

  // ── FIX 2: Show Masters ── восстанавливаем оригинальный 2-колончатый макет (3 строки) ──
  const showMasters = find('Show Masters');
  if (showMasters) {
    showMasters.parameters.inlineKeyboard = {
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
        ]}}
      ]
    };
    console.log('FIX 2: Show Masters — restored 2-column 3-row layout (b00/b01/b10/b11/b20/b21)');
  } else {
    console.log('SKIP 2: Show Masters not found');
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
    console.log('  1. I18N Ask Master: exclusion filter restored, Armenian text fixed, ZWS for empty slots');
    console.log('  2. Show Masters: 2-column 3-row layout (up to 6 masters)');
  } else {
    console.log('FAIL:', JSON.stringify(res).slice(0,300));
  }
}

main().catch(e => { console.error('FATAL:', e.message, e.stack); process.exit(1); });
