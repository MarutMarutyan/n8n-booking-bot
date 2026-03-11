/**
 * Тест клиентского пути через API booking_core
 * Симулирует: получение услуг → мастеров → слотов → создание записи → список → отмена
 */
const http = require('http');

const BASE = 'http://45.76.88.118:5678/webhook/booking';
const API_KEY = 'sk-booking-salon-2026-secret';

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '45.76.88.118',
      port: 5678,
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
  const TEST_CHAT_ID = '9999999999'; // тестовый chat_id

  console.log('═══════════════════════════════════════');
  console.log('  ТЕСТ КЛИЕНТСКОГО ПУТИ (booking_core)');
  console.log('═══════════════════════════════════════\n');

  // ── ТЕСТ 1: Получить услуги ──
  console.log('1️⃣  GET /services');
  const svcs = await req('GET', '/services');
  if (svcs.status === 200 && svcs.body.services) {
    console.log('   ✅ Статус:', svcs.status);
    console.log('   Услуг:', svcs.body.services.length);
    svcs.body.services.forEach(s => {
      console.log('   - [' + s.id + '] ' + s.name_ru + ' / ' + (s.name_hy || '—'));
    });
  } else {
    console.log('   ❌ ОШИБКА:', JSON.stringify(svcs.body).substring(0, 200));
  }
  const serviceId = svcs.body.services?.[0]?.id;
  console.log('   → Выбрана услуга id=' + serviceId);

  // ── ТЕСТ 2: Получить мастеров ──
  console.log('\n2️⃣  GET /masters?service_id=' + serviceId);
  const masters = await req('GET', '/masters?service_id=' + serviceId);
  if (masters.status === 200 && masters.body.masters) {
    console.log('   ✅ Статус:', masters.status);
    console.log('   Мастеров:', masters.body.masters.length);
    masters.body.masters.forEach(m => {
      console.log('   - [' + m.id + '] ' + m.name_ru + ' / ' + (m.name_hy || '—'));
    });
  } else {
    console.log('   ❌ ОШИБКА:', JSON.stringify(masters.body).substring(0, 200));
  }
  const masterId = masters.body.masters?.[0]?.id;
  console.log('   → Выбран мастер id=' + masterId);

  // ── ТЕСТ 3: Проверить доступность ──
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = String(tomorrow.getDate()).padStart(2,'0') + '.' +
                  String(tomorrow.getMonth()+1).padStart(2,'0') + '.' +
                  tomorrow.getFullYear();
  console.log('\n3️⃣  POST /check-availability { master_id=' + masterId + ', date=' + dateStr + ' }');
  const avail = await req('POST', '/check-availability', { master_id: masterId, date: dateStr });
  if (avail.status === 200) {
    console.log('   ✅ Статус:', avail.status);
    const slots = avail.body.available_slots || avail.body.slots || [];
    console.log('   Слотов:', slots.length);
    if (slots.length > 0) console.log('   Первые 3:', slots.slice(0,3).join(', '));
    else console.log('   ⚠️  Слотов нет на', dateStr);
  } else {
    console.log('   ❌ ОШИБКА:', JSON.stringify(avail.body).substring(0, 300));
  }
  const timeSlot = (avail.body.available_slots || avail.body.slots || [])[0] || '10:00';

  // ── ТЕСТ 4: Создать запись ──
  console.log('\n4️⃣  POST /create');
  const booking = await req('POST', '/create', {
    chat_id: TEST_CHAT_ID,
    service_id: serviceId,
    service: svcs.body.services?.[0]?.name_ru || 'Тест',
    master_id: masterId,
    master_name: masters.body.masters?.[0]?.name_ru || 'Тест',
    date: dateStr,
    time: timeSlot,
    name: 'Тест Тестов',
    language: 'ru'
  });
  if (booking.status === 200) {
    console.log('   ✅ Запись создана!');
    console.log('   booking_ts:', booking.body.booking_ts);
    console.log('   Ответ:', JSON.stringify(booking.body).substring(0, 200));
  } else {
    console.log('   ❌ ОШИБКА (статус ' + booking.status + '):', JSON.stringify(booking.body).substring(0, 300));
  }
  const bookingTs = booking.body.booking_ts;

  // ── ТЕСТ 5: Получить список записей ──
  console.log('\n5️⃣  POST /list { chat_id=' + TEST_CHAT_ID + ' }');
  const list = await req('POST', '/list', { chat_id: TEST_CHAT_ID });
  if (list.status === 200) {
    console.log('   ✅ Статус:', list.status);
    const bks = list.body.bookings || [];
    console.log('   Записей:', bks.length);
    bks.forEach(b => console.log('   - ts=' + b.booking_ts + ' | ' + b.service + ' | ' + b.date + ' ' + b.time + ' | ' + b.status));
  } else {
    console.log('   ❌ ОШИБКА:', JSON.stringify(list.body).substring(0, 300));
  }

  // ── ТЕСТ 6: Отменить запись ──
  if (bookingTs) {
    console.log('\n6️⃣  POST /cancel { chat_id, booking_ts=' + bookingTs + ' }');
    const cancel = await req('POST', '/cancel', { chat_id: TEST_CHAT_ID, booking_ts: bookingTs });
    if (cancel.status === 200) {
      console.log('   ✅ Отмена прошла');
      console.log('   Ответ:', JSON.stringify(cancel.body).substring(0, 200));
    } else {
      console.log('   ❌ ОШИБКА (статус ' + cancel.status + '):', JSON.stringify(cancel.body).substring(0, 300));
    }
  }

  console.log('\n═══════════════════════════════════════');
  console.log('  ТЕСТ ЗАВЕРШЁН');
  console.log('═══════════════════════════════════════');
}

run().catch(e => console.error('FATAL:', e.message));
