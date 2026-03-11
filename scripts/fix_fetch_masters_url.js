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

  const fm = find('Fetch Masters');
  if (fm) {
    console.log('Current Fetch Masters URL:', fm.parameters.url);
    // Восстанавливаем оригинальные параметры из коммита ca7f828
    fm.parameters = {
      url: 'http://localhost:5678/webhook/booking/masters',
      sendHeaders: true,
      headerParameters: {
        parameters: [
          { name: 'x-api-key', value: 'sk-booking-salon-2026-secret' }
        ]
      },
      options: {},
      sendQuery: true,
      queryParameters: {
        parameters: [
          { name: 'service_id', value: "={{ $('Get State').first().json.service_id }}" }
        ]
      }
    };
    console.log('FIX: Fetch Masters URL restored to http://localhost:5678/webhook/booking/masters');
    console.log('     service_id sent as proper query parameter');
  } else {
    console.log('SKIP: Fetch Masters not found');
  }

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
