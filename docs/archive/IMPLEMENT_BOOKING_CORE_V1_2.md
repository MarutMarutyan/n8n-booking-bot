# Реализация booking_core_v1_v2

## Обзор

Добавляем 3 новых endpoint в booking_core_v1:
1. `GET /services` - список услуг
2. `GET /masters` - список мастеров
3. `POST /check-availability` - свободные слоты

## Подход

Из-за сложности программной модификации workflow JSON, рекомендуется:
1. **Вариант 1 (рекомендуется):** Добавить endpoints вручную в n8n UI, следуя инструкциям ниже
2. **Вариант 2:** Использовать Python скрипт для автоматической генерации (создается отдельно)

---

## Вариант 1: Добавление endpoints вручную в n8n UI

### Шаг 1: Открыть workflow booking_core_v1

1. Откройте n8n UI: http://45.76.88.118:5678
2. Найдите workflow "booking_core_v1"
3. Нажмите "Edit"

### Шаг 2: Добавить GET /services endpoint

#### 2.1 Webhook In node

1. Добавьте новый node "Webhook"
2. Настройки:
   - **HTTP Method:** GET
   - **Path:** `services`
   - **Response Mode:** "Response Node"
3. Переименуйте node в "GET Services Webhook"

#### 2.2 Google Sheets Read node

1. Добавьте node "Google Sheets" → "Read"
2. Настройки:
   - **Credential:** Выберите существующий Google Service Account
   - **Document ID:** `1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo`
   - **Sheet:** `Services`
   - **Range:** `A2:L100`
   - **RAW Data:** OFF
   - **Column Names:** Row 1
3. Переименуйте node в "Fetch Services from Sheets"
4. Соедините "GET Services Webhook" → "Fetch Services from Sheets"

#### 2.3 Code Node (Format Response)

1. Добавьте node "Code"
2. Вставьте код:

```javascript
// Format Services Response
const rows = $input.all();
const services = [];

for (const row of rows) {
  const json = row.json;

  // Фильтр: только активные услуги для studio_id=1
  if (json.studio_id !== '1' && json.studio_id !== 1) continue;
  if (json.active !== 'TRUE' && json.active !== true) continue;

  services.push({
    id: parseInt(json.id) || 0,
    name_ru: json.name_ru || '',
    name_hy: json.name_hy || '',
    description_ru: json.description_ru || '',
    description_hy: json.description_hy || '',
    price: parseFloat(json.price) || 0,
    duration: parseInt(json.duration) || 60,
    requires_workplace: json.requires_workplace === 'TRUE' || json.requires_workplace === true
  });
}

return [{
  json: {
    ok: true,
    services: services
  }
}];
```

3. Переименуйте node в "Format Services Response"
4. Соедините "Fetch Services from Sheets" → "Format Services Response"

#### 2.4 Respond to Webhook node

1. Добавьте node "Respond to Webhook"
2. Настройки:
   - **Response Code:** 200
   - **Response Body:** `={{ $json }}`
3. Переименуйте node в "Response Success"
4. Соедините "Format Services Response" → "Response Success"

### Шаг 3: Добавить GET /masters endpoint

Аналогично шагу 2, но:
- **Path:** `masters`
- **Sheet:** `Masters`
- **Range:** `A2:H100`

**Code Node для форматирования:**

```javascript
// Format Masters Response
const rows = $input.all();
const masters = [];

for (const row of rows) {
  const json = row.json;

  // Фильтр: только активные мастера для studio_id=1
  if (json.studio_id !== '1' && json.studio_id !== 1) continue;
  if (json.active !== 'TRUE' && json.active !== true) continue;

  masters.push({
    id: parseInt(json.id) || 0,
    name_ru: json.name_ru || json.name || '',
    name_hy: json.name_hy || json.name || '',
    specialization_ru: json.specialization_ru || '',
    specialization_hy: json.specialization_hy || ''
  });
}

return [{
  json: {
    ok: true,
    masters: masters
  }
}];
```

### Шаг 4: Добавить POST /check-availability endpoint

Это самый сложный endpoint. Он требует нескольких nodes.

#### 4.1 Webhook In

- **HTTP Method:** POST
- **Path:** `check-availability`
- **Body Parameters:** master_id, service_id, date

#### 4.2 Fetch Service Duration (Google Sheets Read)

- **Sheet:** `Services`
- **Range:** `A2:L100`
- **Filter in Code Node:**

```javascript
// Find service by service_id from request body
const serviceId = $('POST Check Availability Webhook').item.json.body.service_id;
const rows = $input.all();

const service = rows.find(row =>
  parseInt(row.json.id) === parseInt(serviceId)
);

if (!service) {
  throw new Error('Service not found');
}

return [{
  json: {
    service_id: serviceId,
    duration: parseInt(service.json.duration) || 60
  }
}];
```

#### 4.3 Fetch Master Schedule (Google Sheets Read)

- **Sheet:** `Master_Schedules`
- **Range:** `A2:J100`

#### 4.4 Fetch Existing Bookings (Google Sheets Read)

- **Sheet:** `Bookings`
- **Range:** `A2:Z1000`

#### 4.5 Calculate Free Slots (Code Node)

Вставьте полный код расчета слотов:

```javascript
// Calculate Free Slots
const requestBody = $('POST Check Availability Webhook').item.json.body;
const masterId = parseInt(requestBody.master_id);
const serviceId = parseInt(requestBody.service_id);
const requestDate = requestBody.date; // YYYY-MM-DD format

// Get service duration
const serviceDuration = $('Get Service Duration').item.json.duration;

// Get date object
const dateObj = new Date(requestDate + 'T00:00:00');
const dayOfWeek = (dateObj.getDay() + 6) % 7; // Convert to Monday=0

// Get master schedule for this day
const scheduleRows = $('Fetch Master Schedule').all();
const scheduleForDay = scheduleRows.find(row =>
  parseInt(row.json.master_id) === masterId &&
  parseInt(row.json.day_of_week) === dayOfWeek &&
  (row.json.active === 'TRUE' || row.json.active === true)
);

if (!scheduleForDay) {
  return [{
    json: {
      ok: false,
      message: 'Мастер не работает в этот день',
      slots: []
    }
  }];
}

const workStart = scheduleForDay.json.start_time;
const workEnd = scheduleForDay.json.end_time;
const breakStart = scheduleForDay.json.break_start;
const breakEnd = scheduleForDay.json.break_end;

// Get existing bookings
const bookingsRows = $('Fetch Existing Bookings').all();
const existingBookings = bookingsRows
  .filter(row =>
    parseInt(row.json.master_id) === masterId &&
    row.json.date === requestDate &&
    (row.json.status === 'pending' || row.json.status === 'confirmed')
  )
  .map(row => ({
    time: row.json.time,
    duration: parseInt(row.json.duration) || 60
  }));

// Helper functions
function parseTime(timeStr) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function formatTime(minutes) {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

function timesOverlap(start1, end1, start2, end2) {
  return (start1 >= start2 && start1 < end2) ||
         (end1 > start2 && end1 <= end2) ||
         (start1 <= start2 && end1 >= end2);
}

// Generate slots
const workStartMin = parseTime(workStart);
const workEndMin = parseTime(workEnd);
const breakStartMin = breakStart ? parseTime(breakStart) : null;
const breakEndMin = breakEnd ? parseTime(breakEnd) : null;

const slots = [];
const SLOT_STEP = 30; // 30-minute intervals

for (let time = workStartMin; time + serviceDuration <= workEndMin; time += SLOT_STEP) {
  const slotEnd = time + serviceDuration;

  // Check break
  if (breakStartMin !== null && breakEndMin !== null) {
    if (timesOverlap(time, slotEnd, breakStartMin, breakEndMin)) {
      continue;
    }
  }

  // Check existing bookings
  let hasConflict = false;
  for (const booking of existingBookings) {
    const bookingStart = parseTime(booking.time);
    const bookingEnd = bookingStart + booking.duration;

    if (timesOverlap(time, slotEnd, bookingStart, bookingEnd)) {
      hasConflict = true;
      break;
    }
  }

  if (!hasConflict) {
    slots.push(formatTime(time));
  }
}

return [{
  json: {
    ok: true,
    date: requestDate,
    master_id: masterId,
    service_id: serviceId,
    slots: slots
  }
}];
```

#### 4.6 Respond to Webhook

- **Response Code:** 200
- **Response Body:** `={{ $json }}`

---

## Вариант 2: Использование Python скрипта

Создается отдельный файл `create_booking_core_v1_v2.py` который программно модифицирует workflow JSON.

**Преимущества:**
- Автоматизировано
- Воспроизводимо

**Недостатки:**
- Сложнее отладка
- Требует знания структуры n8n nodes

---

## Тестирование новых endpoints

### Тест GET /services

```bash
curl -X GET "http://45.76.88.118:5678/webhook/services" \
  -H "X-API-Key: sk-booking-salon-2026-secret"
```

**Ожидаемый ответ:**
```json
{
  "ok": true,
  "services": [
    {
      "id": 1,
      "name_ru": "Маникюр",
      "name_hy": "Manikյur",
      "price": 5000,
      "duration": 60,
      ...
    }
  ]
}
```

### Тест GET /masters

```bash
curl -X GET "http://45.76.88.118:5678/webhook/masters" \
  -H "X-API-Key: sk-booking-salon-2026-secret"
```

### Тест POST /check-availability

```bash
curl -X POST "http://45.76.88.118:5678/webhook/check-availability" \
  -H "X-API-Key: sk-booking-salon-2026-secret" \
  -H "Content-Type: application/json" \
  -d '{
    "master_id": 1,
    "service_id": 1,
    "date": "2026-02-10"
  }'
```

**Ожидаемый ответ:**
```json
{
  "ok": true,
  "date": "2026-02-10",
  "master_id": 1,
  "service_id": 1,
  "slots": ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "14:00", ...]
}
```

---

## Что дальше

После добавления этих endpoints переходим к:
1. Добавлению защиты от двойных записей в POST /booking/create
2. Созданию booking_telegram_v5_v2 с динамическими кнопками
