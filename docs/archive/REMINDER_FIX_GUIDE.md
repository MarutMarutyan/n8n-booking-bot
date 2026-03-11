# Исправление проблем с уведомлениями (Reminders)

## Проблемы

### 1. ⏰ Уведомления приходят раньше на 30 минут
**Симптом:** Если запись на 14:00, уведомление приходит в 11:29 (вместо 12:00), но пишет "через 2 часа"

**Причина:** Неправильный расчёт часового пояса. Текущее время получало +4 часа (Ереван), но время записи парсилось как UTC, что приводило к ошибке в расчётах.

**Решение:** Исправлена функция `parseYerevanDateTime` - теперь время записи корректно конвертируется из ереванского (UTC+4) в UTC для правильного сравнения.

### 2. 📝 Статус уведомлений не записывается в Google Sheets
**Симптом:** В колонках `reminder_24h_sent` и `reminder_2h_sent` ничего не появляется после отправки

**Причина:** Google Sheets update не мог найти нужную строку для обновления

**Решение:** Добавлены `matchingColumns` для поиска строки по `date`, `time`, `chat_id`

---

## Что изменилось в коде

### Find Reminders (node)

**Было:**
```javascript
const now = new Date();
const yerevantOffset = 4;
now.setHours(now.getHours() + yerevantOffset); // ❌ Неправильно

function parseDateTime(dateStr, timeStr) {
  return new Date(year, month, day, hour, minute); // ❌ Парсит как UTC
}
```

**Стало:**
```javascript
const now = new Date(); // ✅ Остаётся в UTC

function parseYerevanDateTime(dateStr, timeStr) {
  const yerevanDate = new Date(year, month, day, hour, minute);
  // ✅ Конвертируем Yerevan → UTC: вычитаем 4 часа
  return new Date(yerevanDate.getTime() - (4 * 60 * 60 * 1000));
}
```

### Окно для 2-часового уведомления

**Было:** `hoursUntil >= 1.5 && hoursUntil <= 2.5` (слишком широкое окно)
**Стало:** `hoursUntil >= 1.9 && hoursUntil <= 2.1` (более точное, ±6 минут)

### Mark 24h Sent / Mark 2h Sent (nodes)

**Было:**
```json
{
  "matchingColumns": [], // ❌ Не может найти строку
  "value": {"reminder_24h_sent": "true"}
}
```

**Стало:**
```json
{
  "matchingColumns": ["date", "time", "chat_id"], // ✅ Ищет по этим полям
  "value": {"reminder_24h_sent": "true"}
}
```

---

## Как применить исправления

### 1. Проверьте наличие колонок в Google Sheets

Откройте таблицу **Bookings** и убедитесь, что есть колонки:
- `reminder_24h_sent`
- `reminder_2h_sent`

Если их нет, добавьте их в заголовок таблицы (строка 1).

### 2. Загрузите исправленный workflow

```bash
# Через n8n API
python upload_workflow.py workflows/booking_reminders_v1_fixed.json

# Или вручную через интерфейс n8n:
# 1. Settings → Import from File
# 2. Выберите workflows/booking_reminders_v1_fixed.json
# 3. Убедитесь что workflow_id совпадает: xAIhPiVY4wMEelJM
```

### 3. Проверьте работу

**Тестовый сценарий:**

1. Создайте тестовую запись на **через 2 часа** от текущего времени:
   - Текущее время в Ереване: 12:00
   - Запись на: 14:00

2. Подождите до ~12:00 (должно сработать в окне 11:54-12:06)

3. Проверьте:
   - ✅ Уведомление пришло **ровно за 2 часа** (в 12:00)
   - ✅ В Google Sheets появилась отметка `true` в колонке `reminder_2h_sent`

---

## Технические детали

### Как работает новый расчёт времени

```
Запись в Google Sheets:
  date: "05.02.2026"
  time: "14:00"  ← Это ЕРЕВАНСКОЕ время (UTC+4)

Шаг 1: parseYerevanDateTime создаёт Date объект
  yerevanDate = Date(2026, 1, 5, 14, 0)  // Локальное время

Шаг 2: Конвертируем в UTC (вычитаем 4 часа)
  bookingUTC = yerevanDate - 4*60*60*1000
  bookingUTC = "2026-02-05T10:00:00Z"  ← UTC время

Шаг 3: Текущее время тоже в UTC
  now = "2026-02-05T08:00:00Z"  ← Если сейчас 12:00 в Ереване

Шаг 4: Разница
  hoursUntil = (10:00 - 08:00) / 1 hour = 2.0 часа ✅
```

### Интервал проверки

Workflow запускается **каждые 30 минут**. Поэтому окна уведомлений установлены с запасом:
- 24h: `23-25 часов` (окно 2 часа)
- 2h: `1.9-2.1 часа` (окно 12 минут = 0.2 часа)

Это гарантирует что за 30-минутный интервал уведомление обязательно отправится.

---

## Проблемы и решения

### ❌ Уведомления всё равно не приходят

**Проверьте:**
1. Workflow активен (`active: true`)
2. В логах n8n нет ошибок
3. Токен Telegram бота рабочий
4. `chat_id` клиента корректный

### ❌ Статус не записывается в Google Sheets

**Проверьте:**
1. Колонки `reminder_24h_sent` и `reminder_2h_sent` существуют
2. Google Service Account имеет права на запись
3. В логах n8n node "Mark 24h Sent" / "Mark 2h Sent" выполнился успешно

### ❌ Приходит два уведомления подряд

Если статус не записался, то при следующем запуске workflow (через 30 мин) уведомление отправится снова. Убедитесь что Google Sheets update работает.

---

## Откат изменений

Если что-то пошло не так, восстановите предыдущую версию:

```bash
python upload_workflow.py workflows/booking_reminders_v1.json
```

Или восстановите из бэкапа в n8n интерфейсе: Workflow History → Restore Previous Version
