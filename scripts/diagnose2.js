'use strict';
const http = require('http');

const API_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const TG_WF_ID = 'uj2f8C-ic5uRw-j3ICCeN';

function apiGet(wfId) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '45.76.88.118', port: 5678,
      path: '/api/v1/workflows/' + wfId, method: 'GET',
      headers: { 'X-N8N-API-KEY': API_KEY }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    });
    req.on('error', reject); req.end();
  });
}

function findOutputs(name, conns) {
  const res = [];
  const outs = conns[name] && conns[name].main || [];
  outs.forEach((arr, idx) => (arr || []).forEach(c => res.push('[' + idx + '] -> ' + c.node)));
  return res;
}

async function main() {
  const wf = await apiGet(TG_WF_ID);
  const nodes = wf.nodes;
  const conns = wf.connections;
  const find = name => nodes.find(n => n.name === name);

  // ── 1. Extract Data — что именно извлекает ──
  console.log('=== Extract Data ===');
  const ed = find('Extract Data');
  if (ed) {
    const code = ed.parameters.jsCode || '';
    console.log(code.slice(0, 1000));
  }

  // ── 2. Is /my_bookings? exact conditions ──
  console.log('\n=== Is /my_bookings? conditions ===');
  const myb = find('Is /my_bookings?');
  if (myb) console.log(JSON.stringify(myb.parameters.conditions, null, 2).slice(0, 600));

  // ── 3. Is /start? exact conditions ──
  console.log('\n=== Is /start? conditions ===');
  const ist = find('Is /start?');
  if (ist) console.log(JSON.stringify(ist.parameters.conditions, null, 2).slice(0, 600));

  // ── 4. I18N Services FULL code ──
  console.log('\n=== I18N Services FULL code ===');
  const i18nSvc = find('I18N Services');
  if (i18nSvc) console.log(i18nSvc.parameters.jsCode);

  // ── 5. What node formats masters, full code ──
  console.log('\n=== All master-related Code nodes ===');
  nodes.filter(n => n.name.toLowerCase().includes('master') && n.type.includes('code')).forEach(n => {
    console.log('\n-- ' + n.name + ' --');
    console.log(n.parameters.jsCode || JSON.stringify(n.parameters).slice(0,400));
    console.log('  outputs:', findOutputs(n.name, conns).join(', '));
  });

  // ── 6. Show Masters full params ──
  console.log('\n=== Show Masters full params ===');
  const sm = find('Show Masters');
  if (sm) console.log(JSON.stringify(sm.parameters, null, 2).slice(0, 1500));

  // ── 7. Reset on Start outputs ──
  console.log('\n=== Reset on Start outputs ===');
  console.log(findOutputs('Reset on Start', conns).join(', '));
  const ros = find('Reset on Start');
  if (ros) console.log('type:', ros.type.split('.').pop(), '\nparams:', JSON.stringify(ros.parameters).slice(0,400));

  // ── 8. Ask Language full params ──
  console.log('\n=== Ask Language full params ===');
  const al = find('Ask Language');
  if (al) console.log(JSON.stringify(al.parameters, null, 2));

  // ── 9. Welcome message / initial Telegram send ──
  console.log('\n=== Welcome / Send Welcome node ===');
  ['Send Welcome', 'Welcome', 'Welcome Message', 'I18N Welcome', 'Send Start'].forEach(name => {
    const n = find(name);
    if (n) {
      console.log('  ' + name + ':', JSON.stringify(n.parameters).slice(0, 400));
      console.log('  outputs:', findOutputs(name, conns).join(', '));
    }
  });

  // ── 10. Load State outputs ──
  console.log('\n=== Load State outputs ===');
  console.log(findOutputs('Load State', conns).join(', '));
}

main().catch(e => console.error('FATAL:', e.message, e.stack));
