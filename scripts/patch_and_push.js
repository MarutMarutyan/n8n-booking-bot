const fs = require('fs');
const http = require('http');

// Загружаем fixed payload
const payload = JSON.parse(fs.readFileSync('/tmp/tg_v5_fixed.json', 'utf8'));

// Исправляем Get State For Bookings — использовать правильную структуру get
const gsForBookings = payload.nodes.find(n => n.name === 'Get State For Bookings');
if (gsForBookings) {
  gsForBookings.parameters = {
    operation: 'get',
    dataTableId: {
      __rl: true,
      value: 'fEbzMGi1kRkMuDpO',
      mode: 'list',
      cachedResultName: 'booking_state',
      cachedResultUrl: '/projects/bbseRZBoXfbAZFar/datatables/fEbzMGi1kRkMuDpO'
    },
    filters: {
      conditions: [{ keyName: 'key', keyValue: "={{ 'chat_' + $('Extract Data').item.json.chatId }}" }]
    },
    limit: 1
  };
  console.log('✓ Get State For Bookings — структура исправлена');
}

// Финальная проверка
const nodeCount = payload.nodes.length;
console.log('Нод в payload:', nodeCount);

// Пуш в n8n
const body = JSON.stringify(payload);
const options = {
  hostname: '45.76.88.118',
  port: 5678,
  path: '/api/v1/workflows/uj2f8C-ic5uRw-j3ICCeN',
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
    try {
      const r = JSON.parse(d);
      if (r.id) {
        console.log('✅ ПУШНУТО! Workflow:', r.name);
        console.log('   Нод в n8n:', r.nodes?.length);
        console.log('   Active:', r.active);
      } else {
        console.log('❌ Ошибка:', d.substring(0, 500));
      }
    } catch(e) {
      console.log('Parse error:', d.substring(0, 300));
    }
  });
});
req.on('error', e => console.log('Error:', e.message));
req.write(body);
req.end();
