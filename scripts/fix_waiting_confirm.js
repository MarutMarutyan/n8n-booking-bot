const fs = require('fs');
const path = require('path');

// Fetch current workflow from server, then patch
const tmpFile = path.join(process.env.TEMP, 'demo_tg_live.json');
const wf = JSON.parse(fs.readFileSync(tmpFile, 'utf8'));

const n = wf.nodes.find(nd => nd.name === 'Step is Waiting Confirm?');

// Remove any previous my_bookings/cancel_ patches to avoid duplication
n.parameters.conditions.conditions = n.parameters.conditions.conditions.filter(
  c => !['check-not-my-bookings', 'check-not-cancel'].includes(c.id)
);

// Add /my_bookings exclusion
n.parameters.conditions.conditions.push({
  id: 'check-not-my-bookings',
  leftValue: "={{ $('Extract Data').item.json.text }}",
  rightValue: '/my_bookings',
  operator: { type: 'string', operation: 'notEquals' }
});

// Add cancel_ exclusion (cancel from bookings list)
n.parameters.conditions.conditions.push({
  id: 'check-not-cancel',
  leftValue: "={{ $('Extract Data').item.json.callbackData }}",
  rightValue: 'cancel_',
  operator: { type: 'string', operation: 'notStartsWith' }
});

console.log('Conditions now:', n.parameters.conditions.conditions.length);
n.parameters.conditions.conditions.forEach((c, i) => console.log(i, c.id, c.operator.operation, c.rightValue));

const body = {
  name: wf.name,
  nodes: wf.nodes,
  connections: wf.connections,
  settings: wf.settings || {},
  staticData: wf.staticData || null
};
fs.writeFileSync(path.join(process.env.TEMP, 'demo_tg_live_put.json'), JSON.stringify(body));
console.log('PUT body saved.');
