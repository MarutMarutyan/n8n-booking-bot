/**
 * Тест admin flow: список записей, подтверждение, отклонение
 */
const http = require('http');
const API_KEY = 'sk-booking-salon-2026-secret';
const ADMIN_CHAT_ID = '5328313377';

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '45.76.88.118', port: 5678,
      path: '/webhook/booking' + path,
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
      }
    };
    const r = http.request(options, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(d) }); }
        catch(e) { resolve({ status: res.statusCode, body: d }); }
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

async function run() {
  console.log('═══════════════════════════════════════');
  console.log('  ТЕСТ ADMIN FLOW (booking_core)');
  console.log('═══════════════════════════════════════\n');

  // ── ТЕСТ 1: Получить все записи (admin) ──
  console.log('1️⃣  POST /list { all: true, chat_id: admin }');
  const allBookings = await req('POST', '/list', { all: true, chat_id: ADMIN_CHAT_ID });
  if (allBookings.status === 200) {
    console.log('   ✅ Статус:', allBookings.status);
    const bks = allBookings.body.bookings || [];
    console.log('   Всего записей:', bks.length);
    bks.slice(0, 5).forEach((b, i) => {
      console.log('   ' + (i+1) + '. chat=' + b.chat_id + ' | ' + b.service + ' | ' +
        b.date + ' ' + b.time + ' | ' + b.status + ' | ts=' + b.booking_ts);
    });
    if (bks.length > 5) console.log('   ... и ещё ' + (bks.length - 5));
  } else {
    console.log('   ❌ ОШИБКА:', JSON.stringify(allBookings.body).substring(0, 300));
  }

  // Берём первую pending запись
  const bookings = allBookings.body.bookings || [];
  const pending = bookings.find(b => b.status === 'pending' || b.status === 'confirmed');
  if (!pending) {
    console.log('\n   ⚠️  Нет записей для тестирования подтверждения/отклонения');
  }

  const testTs = pending ? pending.booking_ts : null;
  const testChatId = pending ? pending.chat_id : null;

  // ── ТЕСТ 2: Проверить admin webhook ──
  console.log('\n2️⃣  Тест admin workflow webhook (GET /admin/list)');
  const adminList = await req('POST', '/list', {
    all: true,
    chat_id: ADMIN_CHAT_ID,
    status: 'pending'
  });
  console.log('   Статус:', adminList.status);
  if (adminList.status === 200) {
    const pendingBks = (adminList.body.bookings || []).filter(b => b.status === 'pending');
    console.log('   Pending записей:', pendingBks.length);
  }

  // ── ТЕСТ 3: Проверить reminder endpoint (если есть) ──
  console.log('\n3️⃣  GET /services (проверка что API жив)');
  const health = await req('GET', '/services');
  console.log('   API статус:', health.status === 200 ? '✅ Жив' : '❌ ' + health.status);

  // ── ТЕСТ 4: Создать тестовую запись от тестового пользователя ──
  console.log('\n4️⃣  Создаём тестовую запись для проверки create response');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2); // послезавтра
  const dateStr = String(tomorrow.getDate()).padStart(2,'0') + '.' +
                  String(tomorrow.getMonth()+1).padStart(2,'0') + '.' + tomorrow.getFullYear();

  // Первый делаем через webhook/booking/create
  const createResp = await req('POST', '/create', {
    chat_id: '8888888888',
    service_id: 1,
    service: 'Маникюр',
    master_id: 1,
    master_name: 'Анна',
    date: dateStr,
    time: '11:00',
    name: 'Тест Админа'
  });
  console.log('   create статус:', createResp.status);
  console.log('   Ответ keys:', Object.keys(createResp.body));
  console.log('   ok:', createResp.body.ok);
  console.log('   booking_ts в ответе:', createResp.body.booking_ts);
  console.log('   booking keys:', Object.keys(createResp.body.booking || {}));

  // ── ТЕСТ 5: Список для нового пользователя ──
  console.log('\n5️⃣  Проверяем список нового пользователя (chat_id=8888888888)');
  const newList = await req('POST', '/list', { chat_id: '8888888888' });
  const newBks = newList.body.bookings || [];
  console.log('   Записей:', newBks.length);
  if (newBks.length > 0) {
    const last = newBks[newBks.length - 1];
    console.log('   Последняя: ts=' + last.booking_ts + ' | ' + last.date + ' ' + last.time + ' | ' + last.status);

    // ── ТЕСТ 6: Отмена записи ──
    console.log('\n6️⃣  Отмена через /cancel { chat_id, booking_ts=' + last.booking_ts + ' }');
    const cancelResp = await req('POST', '/cancel', {
      chat_id: '8888888888',
      booking_ts: last.booking_ts
    });
    console.log('   cancel статус:', cancelResp.status);
    console.log('   Ответ:', JSON.stringify(cancelResp.body).substring(0, 200));
  }

  console.log('\n═══════════════════════════════════════');
  console.log('  ТЕСТ ЗАВЕРШЁН');
  console.log('═══════════════════════════════════════');
}

run().catch(e => console.error('FATAL:', e.message));
