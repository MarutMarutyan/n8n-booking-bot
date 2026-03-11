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
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    });
    req.on('error', reject);
    req.end();
  });
}

function findInputs(name, conns) {
  const res = [];
  for (const [src, outs] of Object.entries(conns)) {
    if (!outs.main) continue;
    outs.main.forEach((arr, idx) => {
      (arr || []).forEach(c => { if (c.node === name) res.push(src + '[' + idx + ']'); });
    });
  }
  return res;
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

  console.log('\n=== ROUTING CHAIN (Is /start? outward) ===');
  // Show full IF chain from Is /start?
  const chain = [
    'Is /start?', 'Is /my_bookings?', 'Is /language?',
    'Waiting Date?', 'Waiting Time?', 'Waiting Name?',
    'Step is Selecting Service?', 'Step is Selecting Master?',
    'Step is Selecting Time?', 'Is Language?'
  ];
  chain.forEach(name => {
    const n = find(name);
    if (!n) { console.log('  [MISSING] ' + name); return; }
    const ins = findInputs(name, conns);
    const outs = findOutputs(name, conns);
    console.log('\n  ' + name + ' (id:' + n.id.slice(0,8) + ')');
    console.log('    <- ' + (ins.join(', ') || 'none'));
    outs.forEach(o => console.log('    ' + o));
  });

  console.log('\n\n=== ASK LANGUAGE node ===');
  const askLang = find('Ask Language');
  if (askLang) {
    console.log('  type:', askLang.type);
    const p = askLang.parameters;
    console.log('  text:', JSON.stringify(p.text || p.message || '').slice(0, 200));
    // Check for replyMarkup / inline keyboard
    const markup = JSON.stringify(p).slice(0, 600);
    console.log('  params snippet:', markup);
  }

  console.log('\n\n=== SERVICES: I18N Services + Show Services ===');
  ['I18N Services', 'Show Services', 'Fetch Services', 'Format Services'].forEach(name => {
    const n = find(name);
    if (!n) { console.log('  [MISSING] ' + name); return; }
    console.log('\n  ' + name + ' type:' + n.type.split('.').pop());
    const code = n.parameters.jsCode || '';
    if (code) console.log('  code:', code.slice(0, 500));
    else console.log('  params:', JSON.stringify(n.parameters).slice(0, 400));
  });

  console.log('\n\n=== MASTERS: Show Masters node ===');
  ['Show Masters', 'Format Masters', 'I18N Masters', 'fmt-masters-001'].forEach(name => {
    const n = find(name);
    if (!n) { console.log('  [MISSING] ' + name); return; }
    console.log('\n  ' + name + ' type:' + n.type.split('.').pop());
    const code = n.parameters.jsCode || '';
    if (code) console.log('  code:', code.slice(0, 600));
    else console.log('  params:', JSON.stringify(n.parameters).slice(0, 400));
  });

  console.log('\n\n=== FALLBACK / NO BOOKINGS new nodes ===');
  ['I18N No Bookings', 'I18N Fallback', 'No Bookings Message', 'Fallback Message'].forEach(name => {
    const n = find(name);
    if (!n) { console.log('  [MISSING] ' + name); return; }
    const ins = findInputs(name, conns);
    const outs = findOutputs(name, conns);
    console.log('\n  ' + name);
    console.log('    <- ' + ins.join(', '));
    console.log('    -> ' + outs.join(', '));
    const p = n.parameters;
    console.log('    text/code:', JSON.stringify(p.text || p.jsCode || '').slice(0, 300));
  });

  console.log('\n\n=== Is /book? or similar command nodes ===');
  nodes.filter(n => n.name.startsWith('Is /') || n.name.includes('book') || n.name.includes('Book'))
    .forEach(n => {
      const outs = findOutputs(n.name, conns);
      console.log('  ' + n.name + ': ' + outs.slice(0,4).join(' | '));
    });
}

main().catch(e => console.error('FATAL:', e.message, e.stack));
