const fs = require('fs');
const http = require('http');

const wf = JSON.parse(fs.readFileSync('/tmp/booking_core.json', 'utf8'));

// Смотрим полный Build Booking Row
const bbrNode = wf.nodes.find(n => n.name === 'Build Booking Row');
if (bbrNode) {
  console.log('Build Booking Row assignments:');
  const assigns = bbrNode.parameters?.assignments?.assignments || [];
  assigns.forEach(a => console.log('  ' + a.name + ' = ' + String(a.value).substring(0, 60)));
}

// Исправляем Response Success — читать из Build Booking Row
const rsNode = wf.nodes.find(n => n.name === 'Response Success');
if (rsNode) {
  rsNode.parameters.responseBody =
    '={{ JSON.stringify({ ok: true, booking_ts: $("Build Booking Row").item.json.booking_ts, booking: { chat_id: $("Build Booking Row").item.json.chat_id, name: $("Build Booking Row").item.json.name, service: $("Build Booking Row").item.json.service, date: $("Build Booking Row").item.json.date, time: $("Build Booking Row").item.json.time, master_name: $("Build Booking Row").item.json.master_name, status: "pending" } }) }}';
  console.log('\n✓ Response Success — исправлен: теперь читает из Build Booking Row');
  console.log('  Новый responseBody:', rsNode.parameters.responseBody.substring(0, 150));
}

// Сохраняем и пушим
const payload = {
  name: wf.name,
  nodes: wf.nodes,
  connections: wf.connections,
  settings: wf.settings,
  staticData: wf.staticData
};
const body = JSON.stringify(payload);

const options = {
  hostname: '45.76.88.118', port: 5678,
  path: '/api/v1/workflows/NTgVO4vV6IPFOobH',
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'X-N8N-API-KEY': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0',
    'Content-Length': Buffer.byteLength(body)
  }
};

const req = http.request(options, res => {
  let d = '';
  res.on('data', c => d += c);
  res.on('end', () => {
    const r = JSON.parse(d);
    if (r.id) console.log('\n✅ booking_core обновлён! Нод:', r.nodes?.length);
    else console.log('❌ Ошибка:', d.substring(0, 300));
  });
});
req.on('error', e => console.log('Error:', e.message));
req.write(body);
req.end();
