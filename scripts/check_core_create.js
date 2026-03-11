const fs = require('fs');
const wf = JSON.parse(fs.readFileSync('/tmp/booking_core.json', 'utf8'));
const conns = wf.connections || {};

// Ищем путь create: Webhook In -> ... -> Append -> Response Success
function findInputs(nodeName) {
  const inputs = [];
  for (const [src, outs] of Object.entries(conns)) {
    for (const [pt, arr] of Object.entries(outs)) {
      arr.forEach((a, idx) => {
        (a || []).forEach(c => { if (c.node === nodeName) inputs.push(src + '[' + idx + ']'); });
      });
    }
  }
  return inputs;
}

// Найти весь путь от Append до начала
console.log('Path to Append:');
let current = 'Append to Google Sheets';
for (let i = 0; i < 10; i++) {
  const inputs = findInputs(current);
  console.log('  <- ' + inputs.join(', '));
  if (inputs.length === 0) break;
  current = inputs[0].replace(/\[\d+\]/, '');
  const node = wf.nodes.find(n => n.name === current);
  if (node) {
    const code = node.parameters ? node.parameters.jsCode || '' : '';
    console.log('  [' + node.type.split('.').pop() + '] ' + node.name);
    if (code) console.log('    CODE:', code.substring(0, 400));
    else console.log('    PARAMS:', JSON.stringify(node.parameters || {}).substring(0, 300));
  }
  if (current === 'Webhook In') break;
}

// Response Success
const rs = wf.nodes.find(n => n.name === 'Response Success');
console.log('\nResponse Success inputs:');
findInputs('Response Success').forEach(i => {
  const name = i.replace(/\[\d+\]/, '');
  const node = wf.nodes.find(n => n.name === name);
  console.log('  <- ' + i + ' (type: ' + (node ? node.type.split('.').pop() : '?') + ')');
});

// Outputs of Append to Google Sheets
console.log('\nAppend to Sheets outputs:');
const appendConns = conns['Append to Google Sheets'] || {};
Object.entries(appendConns).forEach(([pt, arr]) => {
  arr.forEach((a, idx) => {
    (a || []).forEach(c => console.log('  [' + idx + '] -> ' + c.node));
  });
});
