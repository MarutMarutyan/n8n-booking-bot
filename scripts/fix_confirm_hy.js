'use strict';
const http = require('http');

const API_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID = 'uj2f8C-ic5uRw-j3ICCeN';

// ── Correct Armenian Unicode strings ──
// Header: "Ստուgеq հетевял мanрамасnerь.՝" → proper Armenian
const ARM_HEADER  = '\u054D\u057F\u0578\u0582\u0563\u0565\u0584 \u0570\u0565\u057F\u0587\u0575\u0561\u056C \u0574\u0561\u0576\u057C\u0561\u0574\u0561\u057D\u0576\u0565\u0580\u056C\u0568\u0020\u055D';
// Ծаrrаyutyun = service
const ARM_SERVICE = '\u053E\u0561\u057C\u0561\u0575\u0578\u0582\u0569\u0575\u0578\u0582\u0576';
// Мasnagetіn = master/specialist
const ARM_MASTER  = '\u0544\u0561\u057D\u0576\u0561\u0563\u0565\u057F';
// Amsatif = date
const ARM_DATE    = '\u0531\u0574\u057D\u0561\u0569\u056B\u057E';
// Zham = time/hour
const ARM_TIME    = '\u053A\u0561\u0574';
// Anun = name
const ARM_NAME    = '\u0531\u0576\u0578\u0582\u0576';
// "Аmen inch chisht e?" = All correct?
const ARM_Q       = '\u0531\u0574\u0565\u0576 \u056B\u0576\u0579 \u0573\u056B\u0577\u057F \u0567\u0562\u0582';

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
  console.log('=== Armenian strings to be used ===');
  console.log('Header :', ARM_HEADER);
  console.log('Service:', ARM_SERVICE);
  console.log('Master :', ARM_MASTER);
  console.log('Date   :', ARM_DATE);
  console.log('Time   :', ARM_TIME);
  console.log('Name   :', ARM_NAME);
  console.log('Question:', ARM_Q);

  console.log('\nFetching telegram_v5...');
  const wf = await apiGet(TG_WF_ID);
  if (!wf.nodes) { console.error('Failed:', JSON.stringify(wf).slice(0,200)); process.exit(1); }
  const find = name => wf.nodes.find(n => n.name === name);

  const iac = find('I18N Ask Confirm');
  if (!iac) { console.log('SKIP: I18N Ask Confirm not found'); process.exit(1); }

  iac.parameters.jsCode = `const pc = $('Prepare Confirm').first().json;
const lang = pc.language || 'ru';

const serviceId = parseInt(pc.service_id) || 0;
let service = (pc.service || '').trim();
try {
  const apiData = $('Fetch Services For Confirm').first().json;
  const list = apiData.services || [];
  const found = list.find(sv => sv.id === serviceId || String(sv.id) === String(serviceId));
  if (found) service = found['name_' + lang] || found.name_ru || service;
} catch(e) {}

const master = (pc.master_name || '').trim();

const hy = ${JSON.stringify(ARM_HEADER)} + "\\n\\n" +
           ${JSON.stringify(ARM_SERVICE)} + ": " + service + "\\n" +
           ${JSON.stringify(ARM_MASTER)}  + ": " + master  + "\\n" +
           ${JSON.stringify(ARM_DATE)}    + ": " + pc.date + "\\n" +
           ${JSON.stringify(ARM_TIME)}    + ": " + pc.time + "\\n" +
           ${JSON.stringify(ARM_NAME)}    + ": " + pc.name + "\\n\\n" +
           ${JSON.stringify(ARM_Q)};

const texts = {
  ru: "Проверьте данные записи:\\n\\nУслуга: " + service + "\\nМастер: " + master +
      "\\nДата: " + pc.date + "\\nВремя: " + pc.time + "\\nИмя: " + pc.name + "\\n\\nВсё верно?",
  hy: hy
};

return [{ json: {
  text: texts[lang] || texts.ru,
  chatId: pc.chatId,
  btnConfirm: lang === 'hy' ? "Հաստատել" : "Подтвердить",
  btnCancel:  lang === 'hy' ? "Չեղարկել"  : "Отмена"
} }];`;

  console.log('\nFIX: I18N Ask Confirm — all Armenian labels replaced with proper Unicode');
  console.log('\nPushing telegram_v5...');
  const res = await apiPut(TG_WF_ID, {
    name: wf.name, nodes: wf.nodes, connections: wf.connections,
    settings: wf.settings, staticData: wf.staticData
  });
  if (res.id) {
    console.log('OK updated, nodes:', res.nodes && res.nodes.length);
  } else {
    console.log('FAIL:', JSON.stringify(res).slice(0,300));
  }
}

main().catch(e => { console.error('FATAL:', e.message, e.stack); process.exit(1); });
