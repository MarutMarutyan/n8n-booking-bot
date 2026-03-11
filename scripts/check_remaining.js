const fs = require('fs');

const admin = JSON.parse(fs.readFileSync('/tmp/admin_v2.json', 'utf8'));
const tg = JSON.parse(fs.readFileSync('/tmp/tg_v5_fixed.json', 'utf8'));

// Admin: Notify Confirmed, Notify Rejected + Parse Reject
['Notify Confirmed','Notify Rejected','Parse Reject','Parse Confirm'].forEach(name => {
  const n = admin.nodes.find(x => x.name === name);
  if (!n) { console.log('NOT FOUND admin: ' + name); return; }
  const code = n.parameters.jsCode || '';
  console.log('=== admin_v2:' + name + ' (id:' + n.id + ') type:' + n.type.split('.').pop() + ' ===');
  if (code) console.log(code);
  else console.log(JSON.stringify(n.parameters).substring(0, 400));
  console.log();
});

// TG: No Bookings Message, Fallback Message - их connections (что перед ними)
const conns = tg.connections || {};
function findInputs(nodeName, nodes, connections) {
  const inputs = [];
  for (const [src, outs] of Object.entries(connections)) {
    for (const [pt, portArr] of Object.entries(outs)) {
      portArr.forEach((arr, idx) => {
        (arr || []).forEach(c => { if (c.node === nodeName) inputs.push(src + '[' + idx + ']'); });
      });
    }
  }
  return inputs;
}
function findOutputs(nodeName, connections) {
  const outputs = [];
  const srcConns = connections[nodeName] || {};
  for (const [pt, portArr] of Object.entries(srcConns)) {
    portArr.forEach((arr, idx) => {
      (arr || []).forEach(c => outputs.push('[' + idx + '] -> ' + c.node));
    });
  }
  return outputs;
}

['No Bookings Message','Fallback Message','Send Bookings List'].forEach(name => {
  const n = tg.nodes.find(x => x.name === name);
  if (!n) { console.log('NOT FOUND tg: ' + name); return; }
  console.log('=== tg_v5:' + name + ' (id:' + n.id + ') ===');
  console.log('  <- ' + findInputs(name, tg.nodes, conns).join(', '));
  console.log('  -> ' + findOutputs(name, conns).join(', '));
  console.log('  params:', JSON.stringify(n.parameters).substring(0, 300));
  console.log();
});

// TG: Is /language? существует?
const langNode = tg.nodes.find(x => x.name === 'Is /language?');
console.log('Is /language? exists in tg_v5:', !!langNode);

// TG: Is /start? outputs
console.log('\nIs /start? outputs:', findOutputs('Is /start?', conns));

// TG: Is /my_bookings? outputs + структура
const myB = tg.nodes.find(x => x.name === 'Is /my_bookings?');
if (myB) {
  console.log('\nIs /my_bookings? outputs:', findOutputs('Is /my_bookings?', conns));
  console.log('Is /my_bookings? conditions:', JSON.stringify(myB.parameters.conditions.conditions));
}

// TG: Is Language? - как она устроена
const isLang = tg.nodes.find(x => x.name === 'Is Language?');
if (isLang) console.log('\nIs Language? conditions:', JSON.stringify(isLang.parameters.conditions));
