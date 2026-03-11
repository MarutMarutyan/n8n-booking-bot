'use strict';
const http = require('http');

const API_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID = 'uj2f8C-ic5uRw-j3ICCeN';

function apiGet(id) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname:'45.76.88.118', port:5678, path:'/api/v1/workflows/'+id, method:'GET', headers:{'X-N8N-API-KEY':API_KEY} },
      res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>resolve(JSON.parse(d))); });
    req.on('error',reject); req.end();
  });
}

// Запрос к внутреннему API мастеров
function getMasters(serviceId) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ service_id: serviceId });
    const req = http.request({
      hostname: '45.76.88.118', port: 5678,
      path: '/webhook/booking/masters?service_id=' + serviceId,
      method: 'GET',
      headers: { 'x-api-key': 'sk-booking-salon-2026-secret' }
    }, res => { let d=''; res.on('data',c=>d+=c); res.on('end',()=>{ try { resolve(JSON.parse(d)); } catch(e) { resolve({raw: d}); } }); });
    req.on('error', reject); req.end();
  });
}

async function main() {
  // 1. Текущий код I18N Ask Master
  console.log('=== Current I18N Ask Master code ===');
  const wf = await apiGet(TG_WF_ID);
  const n = wf.nodes.find(n => n.name === 'I18N Ask Master');
  console.log(n && n.parameters.jsCode);

  // 2. Запрос мастеров для первых 3 услуг
  console.log('\n=== Masters API test ===');
  for (const svcId of ['1', '2', '3']) {
    try {
      const data = await getMasters(svcId);
      console.log('service_id=' + svcId + ':', JSON.stringify(data).slice(0, 300));
    } catch(e) {
      console.log('service_id=' + svcId + ' ERROR:', e.message);
    }
  }

  // 3. Fetch Masters node URL
  const fm = wf.nodes.find(n => n.name === 'Fetch Masters');
  if (fm) {
    console.log('\n=== Fetch Masters node ===');
    console.log('url:', fm.parameters.url);
    console.log('method:', fm.parameters.method);
    console.log('sendQuery:', JSON.stringify(fm.parameters.sendQuery || fm.parameters.queryParameters));
  }
}

main().catch(e => console.error('FATAL:', e.message, e.stack));
