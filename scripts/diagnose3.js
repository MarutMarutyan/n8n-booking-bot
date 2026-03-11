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

async function main() {
  const wf = await apiGet(TG_WF_ID);
  const find = name => wf.nodes.find(n => n.name === name);

  // Format Bookings full code
  console.log('=== Format Bookings ===');
  const fb = find('Format Bookings');
  if (fb) console.log(fb.parameters.jsCode);

  // Send Bookings List full params
  console.log('\n=== Send Bookings List full params ===');
  const sbl = find('Send Bookings List');
  if (sbl) console.log(JSON.stringify(sbl.parameters, null, 2));

  // I18N Ask Master current code
  console.log('\n=== I18N Ask Master current code ===');
  const iam = find('I18N Ask Master');
  if (iam) console.log(iam.parameters.jsCode);

  // Show Masters current params
  console.log('\n=== Show Masters current params ===');
  const sm = find('Show Masters');
  if (sm) console.log(JSON.stringify(sm.parameters, null, 2));
}

main().catch(e => console.error('FATAL:', e.message));
