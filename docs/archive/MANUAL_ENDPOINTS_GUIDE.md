# Создание Endpoints Вручную в n8n UI

**Время выполнения:** ~40 минут
**Цель:** Создать 3 работающих API endpoints для динамических услуг, мастеров и свободных слотов

---

## Шаг 1: Удаление неработающих nodes (5 минут)

1. Откройте workflow в браузере:
   ```
   https://booking-n8n.duckdns.org/workflow/NTgVO4vV6IPFOobH
   ```

2. Найдите и удалите следующие 14 nodes (кликните на node → Delete):
   - **GET Services group (4 nodes):**
     - GET Services Webhook
     - Fetch Services
     - Format Services
     - Respond Services

   - **GET Masters group (4 nodes):**
     - GET Masters Webhook
     - Fetch Masters
     - Format Masters
     - Respond Masters

   - **POST Check Availability group (6 nodes):**
     - POST Check Availability
     - Fetch Service Duration
     - Fetch Master Schedule
     - Fetch Existing Bookings
     - Calculate Free Slots
     - Respond Availability

3. **Сохраните** workflow (Ctrl+S или кнопка Save)

4. Деактивируйте workflow (кнопка Active → выключить)

5. Снова активируйте (кнопка Active → включить)

---

## Шаг 2: Создание GET /services endpoint (10 минут)

### Node 1: Webhook

1. Кликните "+" → найдите **Webhook**
2. Настройки:
   - **HTTP Method:** GET
   - **Path:** services
   - **Response Mode:** When Last Node Finishes
   - **Response Code:** 200
3. **Execute Node** (для регистрации webhook)
4. Переименуйте node: `GET Services`

### Node 2: Google Sheets (Fetch Services)

1. Добавьте node **Google Sheets**
2. Подключите от `GET Services`
3. Настройки:
   - **Credential:** (выберите существующий Google Sheets credential)
   - **Operation:** Read
   - **Document:** выберите вашу таблицу или вставьте ID:
     ```
     1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo
     ```
   - **Sheet Name:** Services
   - **Range:** A2:L100
   - **Output Data:** Automatic mapping
4. Переименуйте node: `Fetch Services`

### Node 3: Code (Format Services)

1. Добавьте node **Code**
2. Подключите от `Fetch Services`
3. Вставьте код:

```javascript
// Форматировать данные услуг для API
const rows = $input.all();
const services = [];

for (const row of rows) {
  const json = row.json;

  // Фильтр: только studio_id=1 и active=TRUE
  const studioId = String(json.studio_id || '1');
  const active = json.active === 'TRUE' || json.active === true;

  if (studioId !== '1') continue;
  if (!active) continue;

  services.push({
    id: parseInt(json.id) || 0,
    name_ru: String(json.name_ru || ''),
    name_hy: String(json.name_hy || ''),
    description_ru: String(json.description_ru || ''),
    description_hy: String(json.description_hy || ''),
    price: parseFloat(json.price) || 0,
    duration: parseInt(json.duration) || 60,
    requires_workplace: json.requires_workplace === 'TRUE' || json.requires_workplace === true
  });
}

return [{ json: { ok: true, services: services } }];
```

4. Переименуйте node: `Format Services`

### Тест GET /services

1. Кликните на `GET Services` node
2. Кликните **Execute Node**
3. Если все работает, увидите список услуг
4. Теперь протестируйте через URL:
   ```bash
   curl https://booking-n8n.duckdns.org/webhook/services
   ```

**Ожидаемый результат:**
```json
{
  "ok": true,
  "services": [
    {
      "id": 1,
      "name_ru": "Маникюр",
      "name_hy": "Manikյur",
      "price": 5000,
      "duration": 60
    }
  ]
}
```

---

## Шаг 3: Создание GET /masters endpoint (10 минут)

### Node 1: Webhook

1. Добавьте **Webhook**
2. Настройки:
   - **HTTP Method:** GET
   - **Path:** masters
   - **Response Mode:** When Last Node Finishes
   - **Response Code:** 200
3. **Execute Node**
4. Переименуйте: `GET Masters`

### Node 2: Google Sheets (Fetch Masters)

1. Добавьте **Google Sheets**
2. Подключите от `GET Masters`
3. Настройки:
   - **Credential:** (тот же что и раньше)
   - **Operation:** Read
   - **Document:** (тот же ID)
   - **Sheet Name:** Masters
   - **Range:** A2:I100
   - **Output Data:** Automatic mapping
4. Переименуйте: `Fetch Masters`

### Node 3: Code (Format Masters)

1. Добавьте **Code**
2. Подключите от `Fetch Masters`
3. Вставьте код:

```javascript
// Форматировать данные мастеров для API
const rows = $input.all();
const masters = [];

for (const row of rows) {
  const json = row.json;

  // Фильтр: только studio_id=1 и active=TRUE
  const studioId = String(json.studio_id || '1');
  const active = json.active === 'TRUE' || json.active === true;

  if (studioId !== '1') continue;
  if (!active) continue;

  masters.push({
    id: parseInt(json.id) || 0,
    name: String(json.name || ''),
    specialization_ru: String(json.specialization_ru || ''),
    specialization_hy: String(json.specialization_hy || '')
  });
}

return [{ json: { ok: true, masters: masters } }];
```

4. Переименуйте: `Format Masters`

### Тест GET /masters

```bash
curl https://booking-n8n.duckdns.org/webhook/masters
```

**Ожидаемый результат:**
```json
{
  "ok": true,
  "masters": [
    {
      "id": 1,
      "name": "Анна",
      "specialization_ru": "Мастер маникюра"
    }
  ]
}
```

---

## Шаг 4: Создание POST /check-availability endpoint (15 минут)

### Node 1: Webhook

1. Добавьте **Webhook**
2. Настройки:
   - **HTTP Method:** POST
   - **Path:** check-availability
   - **Response Mode:** When Last Node Finishes
   - **Response Code:** 200
3. **Execute Node**
4. Переименуйте: `POST Check Availability`

### Node 2: Google Sheets (Fetch Service Duration)

1. Добавьте **Google Sheets**
2. Подключите от `POST Check Availability`
3. Настройки:
   - **Operation:** Read
   - **Document:** (тот же ID)
   - **Sheet Name:** Services
   - **Range:** A2:L100
4. Переименуйте: `Fetch Service Duration`

### Node 3: Google Sheets (Fetch Master Schedule)

1. Добавьте **Google Sheets** (второй параллельный)
2. **НЕ соединяйте** с предыдущим - соедините с `POST Check Availability`
3. Настройки:
   - **Operation:** Read
   - **Document:** (тот же ID)
   - **Sheet Name:** Master_Schedules
   - **Range:** A2:J100
4. Переименуйте: `Fetch Master Schedule`

### Node 4: Google Sheets (Fetch Existing Bookings)

1. Добавьте **Google Sheets** (третий параллельный)
2. Соедините с `POST Check Availability`
3. Настройки:
   - **Operation:** Read
   - **Document:** (тот же ID)
   - **Sheet Name:** Bookings
   - **Range:** A2:Z1000
4. Переименуйте: `Fetch Existing Bookings`

### Node 5: Code (Calculate Free Slots)

1. Добавьте **Code**
2. Подключите ВСЕ ТРИ предыдущих Google Sheets nodes к этому Code node
3. Вставьте код:

```javascript
// Расчет свободных слотов с учетом графика и существующих записей
const webhook = $('POST Check Availability').first().json.body;
const masterId = webhook.master_id;
const serviceId = webhook.service_id;
const requestedDate = webhook.date; // "2026-02-10"

// Получить длительность услуги
const services = $('Fetch Service Duration').all();
let serviceDuration = 60; // default
for (const item of services) {
  if (parseInt(item.json.id) === serviceId) {
    serviceDuration = parseInt(item.json.duration) || 60;
    break;
  }
}

// Получить график мастера на этот день недели
const schedules = $('Fetch Master Schedule').all();
const dayOfWeek = new Date(requestedDate + 'T00:00:00+04:00').getDay(); // Yerevan timezone

let schedule = null;
for (const item of schedules) {
  if (parseInt(item.json.master_id) === masterId &&
      parseInt(item.json.day_of_week) === dayOfWeek &&
      (item.json.active === 'TRUE' || item.json.active === true)) {
    schedule = {
      start: item.json.start_time,
      end: item.json.end_time,
      breakStart: item.json.break_start,
      breakEnd: item.json.break_end
    };
    break;
  }
}

if (!schedule) {
  return [{ json: { ok: true, available_slots: [] } }];
}

// Получить существующие записи на эту дату
const bookings = $('Fetch Existing Bookings').all();
const existingBookings = [];
for (const item of bookings) {
  if (item.json.date === requestedDate &&
      parseInt(item.json.master_id) === masterId &&
      item.json.status !== 'cancelled') {
    existingBookings.push({
      time: item.json.time,
      duration: parseInt(item.json.duration) || 60
    });
  }
}

// Генерация слотов с шагом 30 минут
function parseTime(timeStr) {
  const [h, m] = timeStr.split(':');
  return parseInt(h) * 60 + parseInt(m);
}

function formatTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function isSlotAvailable(slotStart, slotEnd, schedule, existingBookings) {
  const breakStart = schedule.breakStart ? parseTime(schedule.breakStart) : null;
  const breakEnd = schedule.breakEnd ? parseTime(schedule.breakEnd) : null;

  // Проверка на перерыв
  if (breakStart && breakEnd) {
    if (slotStart < breakEnd && slotEnd > breakStart) {
      return false;
    }
  }

  // Проверка на существующие записи
  for (const booking of existingBookings) {
    const bookingStart = parseTime(booking.time);
    const bookingEnd = bookingStart + booking.duration;

    if (slotStart < bookingEnd && slotEnd > bookingStart) {
      return false;
    }
  }

  return true;
}

const startMinutes = parseTime(schedule.start);
const endMinutes = parseTime(schedule.end);
const availableSlots = [];

for (let slotStart = startMinutes; slotStart + serviceDuration <= endMinutes; slotStart += 30) {
  const slotEnd = slotStart + serviceDuration;

  if (isSlotAvailable(slotStart, slotEnd, schedule, existingBookings)) {
    availableSlots.push(formatTime(slotStart));
  }
}

return [{ json: { ok: true, available_slots: availableSlots } }];
```

4. Переименуйте: `Calculate Free Slots`

### Тест POST /check-availability

```bash
curl -X POST https://booking-n8n.duckdns.org/webhook/check-availability \
  -H "Content-Type: application/json" \
  -d '{"master_id": 1, "service_id": 1, "date": "2026-02-10"}'
```

**Ожидаемый результат:**
```json
{
  "ok": true,
  "available_slots": ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00"]
}
```

---

## Шаг 5: Финальная проверка (5 минут)

1. **Сохраните workflow** (Ctrl+S)

2. **Деактивируйте и активируйте** workflow

3. Протестируйте все 3 endpoints:

```bash
# Test 1: GET /services
curl https://booking-n8n.duckdns.org/webhook/services

# Test 2: GET /masters
curl https://booking-n8n.duckdns.org/webhook/masters

# Test 3: POST /check-availability
curl -X POST https://booking-n8n.duckdns.org/webhook/check-availability \
  -H "Content-Type: application/json" \
  -d '{"master_id": 1, "service_id": 1, "date": "2026-02-10"}'
```

4. Все 3 должны вернуть `"ok": true` с данными

---

## Troubleshooting

### Проблема: "No Respond to Webhook node found"

**Причина:** Response Mode установлен неправильно

**Решение:**
1. Откройте webhook node
2. Убедитесь что **Response Mode = "When Last Node Finishes"**
3. Сохраните и активируйте заново

### Проблема: "Credential not found"

**Причина:** Google Sheets credential не выбран

**Решение:**
1. Откройте Google Sheets node
2. Кликните на поле Credential
3. Выберите существующий credential из списка
4. Если нет в списке, найдите любой другой Google Sheets node в workflow и скопируйте его credential

### Проблема: Пустой массив услуг/мастеров

**Причина:** Данные не загружены в Google Sheets или фильтры неправильные

**Решение:**
1. Откройте Google Sheets таблицу
2. Проверьте что листы Services и Masters существуют
3. Проверьте что есть строки с данными
4. Проверьте что столбец `active` = TRUE
5. Проверьте что столбец `studio_id` = 1

---

## Что дальше?

После успешного создания всех endpoints:

1. ✅ **v1.1 Endpoints готовы!**

2. Следующий шаг: **Создание booking_telegram_v5_v2**
   - Заменить hardcoded услуги на динамические (GET /services)
   - Добавить календарь с кнопками дат
   - Заменить ввод времени на выбор свободных слотов (POST /check-availability)

3. Потом: **Добавить защиту от двойных записей**
   - Обновить POST /booking/create endpoint
   - Добавить проверку конфликтов перед записью в Google Sheets

---

## Время выполнения

- Удаление старых nodes: ~5 минут
- GET /services: ~10 минут
- GET /masters: ~10 минут
- POST /check-availability: ~15 минут
- Тестирование: ~5 минут

**Итого: ~45 минут**

Удачи! 🚀
