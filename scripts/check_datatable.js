const fs = require('fs');
const wf = JSON.parse(fs.readFileSync('/tmp/wf_audit.json', 'utf8'));

// Проверяем DataTable ноды
const dtNodes = wf.nodes.filter(n => n.type === 'n8n-nodes-base.dataTable');
console.log('DataTable ноды (' + dtNodes.length + '):');
dtNodes.forEach(n => {
  const op = n.parameters ? n.parameters.operation : 'NONE';
  console.log('  ' + n.name + ': op=' + op);
});

// Найдём Get State и Load State
['Get State', 'Load State'].forEach(name => {
  const n = wf.nodes.find(x => x.name === name);
  if (n) {
    console.log('\n' + name + ':');
    console.log(JSON.stringify(n.parameters).substring(0, 400));
  }
});
