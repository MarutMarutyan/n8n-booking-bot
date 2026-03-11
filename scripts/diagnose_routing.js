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

function getOutputs(name, conns) {
  const res = [];
  const outs = conns[name] && conns[name].main || [];
  outs.forEach((arr, idx) => (arr||[]).forEach(c => res.push('['+idx+'] -> '+c.node)));
  return res;
}

function getInputs(name, conns) {
  const res = [];
  Object.entries(conns).forEach(([src, srcConns]) => {
    (srcConns.main || []).forEach((arr, idx) => {
      (arr||[]).forEach(c => { if (c.node === name) res.push(src + '['+idx+']'); });
    });
  });
  return res;
}

async function main() {
  const wf = await apiGet(TG_WF_ID);
  const nodes = wf.nodes;
  const conns = wf.connections;
  const find = name => nodes.find(n => n.name === name);

  // Все IF-ноды и их условия (step-related)
  console.log('=== Step-checking IF nodes ===');
  nodes.filter(n => (n.name.toLowerCase().includes('wait') || n.name.toLowerCase().includes('step')) && n.type.includes('if'))
    .forEach(n => {
      console.log('\n-- ' + n.name + ' --');
      const conds = n.parameters.conditions && n.parameters.conditions.conditions || [];
      conds.forEach(c => console.log('  cond:', c.leftValue, c.operator && c.operator.operation, c.rightValue));
      console.log('  inputs:', getInputs(n.name, conns).join(', '));
      console.log('  outputs:', getOutputs(n.name, conns).join(', '));
    });

  // Цепочка после Load State
  console.log('\n=== Routing chain from Load State ===');
  function trace(name, depth=0, visited=new Set()) {
    if (depth > 15 || visited.has(name)) return;
    visited.add(name);
    const outs = getOutputs(name, conns);
    const node = find(name);
    const type = node ? node.type.split('.').pop() : '?';
    console.log('  '.repeat(depth) + name + ' (' + type + ')');
    outs.forEach(o => {
      const [port, , target] = o.split(' ');
      trace(target, depth+1, visited);
    });
  }
  trace('Load State');

  // Конкретно: что подключено к Is /language? (если есть)
  const isLang = find('Is /language?');
  if (isLang) {
    console.log('\n=== Is /language? ===');
    console.log('  inputs:', getInputs('Is /language?', conns).join(', '));
    console.log('  outputs:', getOutputs('Is /language?', conns).join(', '));
    const conds = isLang.parameters.conditions && isLang.parameters.conditions.conditions || [];
    conds.forEach(c => console.log('  cond:', c.leftValue, c.operator && c.operator.operation, c.rightValue));
  }

  // Что подключено к Waiting Date?
  const wd = find('Waiting Date?') || find('Is Waiting Date?');
  if (wd) {
    console.log('\n=== Waiting Date? ===');
    console.log('  name:', wd.name);
    console.log('  inputs:', getInputs(wd.name, conns).join(', '));
    console.log('  outputs:', getOutputs(wd.name, conns).join(', '));
    const conds = wd.parameters.conditions && wd.parameters.conditions.conditions || [];
    conds.forEach(c => console.log('  cond:', c.leftValue, c.operator && c.operator.operation, c.rightValue));
  }

  // Поиск нод со словом "time" (waiting_time handlers)
  console.log('\n=== Time-related nodes ===');
  nodes.filter(n => n.name.toLowerCase().includes('time') || n.name.toLowerCase().includes('час'))
    .forEach(n => {
      console.log(n.name, '(' + n.type.split('.').pop() + ')');
      console.log('  inputs:', getInputs(n.name, conns).join(', '));
      console.log('  outputs:', getOutputs(n.name, conns).join(', '));
    });
}

main().catch(e => console.error('FATAL:', e.message, e.stack));
