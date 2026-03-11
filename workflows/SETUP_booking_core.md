# booking_core_v1 - Инструкция по настройке

## Что делает workflow

API-бэкенд для создания записей:
- Принимает POST-запрос с данными записи от Telegram-бота
- Валидирует обязательные поля
- Сохраняет в Google Sheets
- Возвращает результат через API

---

## Перед импортом

### 1. Создай Google Sheet

Создай таблицу в Google Sheets с листом **Bookings** и колонками:

| chat_id | stage | name | service | date | time | status | created_at | updated_at |
|---------|-------|------|---------|------|------|--------|------------|------------|

### 2. Настрой Google Service Account

1. Перейди в [Google Cloud Console](https://console.cloud.google.com/)
2. Создай проект или выбери существующий
3. Включи Google Sheets API
4. Создай Service Account:
   - IAM & Admin → Service Accounts → Create
   - Скачай JSON-ключ
5. Дай доступ к таблице:
   - Открой таблицу Google Sheets
   - Поделись с email сервисного аккаунта (из JSON-ключа)

### 3. Добавь credentials в n8n

1. Settings → Credentials → Add Credential
2. Выбери "Google Sheets API"
3. Authentication: Service Account
4. Вставь содержимое JSON-ключа
5. Назови: `Google Service Account account`

### 4. API Key (безопасность)

Webhook защищён API-ключом. Ключ уже встроен в оба workflow:
- `booking_core_v1` — проверяет ключ
- `booking_telegram_v5` — отправляет ключ

**Текущий ключ:** `YOUR_API_KEY_HERE`

Если хочешь изменить ключ:
1. Открой `workflows/booking_core_v1.json`
2. Найди `"rightValue": "YOUR_API_KEY_HERE"` и замени
3. Открой `workflows/booking_telegram_v5.json`
4. Найди `"value": "YOUR_API_KEY_HERE"` и замени
5. Переимпортируй оба workflow

---

## Импорт workflow

1. Открой n8n
2. Workflows → Import from File
3. Выбери `booking_core_v1.json`
4. Открой workflow
5. В узле "Append to Google Sheets":
   - Выбери свой credential
   - Укажи ID своей таблицы
   - Выбери лист "Bookings"

---

## Структура workflow

```
┌─────────────────┐    ┌─────────────────┐
│ Manual Trigger  │──→ │ Test Data       │──→┐
└─────────────────┘    └─────────────────┘   │
                                              ↓
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Webhook POST    │──→ │ Check API Key   │──→ │ Validate        │──→ │ Build Row       │──→...
│ /booking/create │    │                 │    │ Required Fields │    │                 │
└─────────────────┘    └────────┬────────┘    └────────┬────────┘    └─────────────────┘
                                │                      │
                                ↓ (неверный ключ)     ↓ (ошибка валидации)
                         ┌─────────────────┐   ┌─────────────────┐
                         │ Response 401    │   │ Response 400    │
                         │ Unauthorized    │   │ Validation Error│
                         └─────────────────┘   └─────────────────┘
```

---

## Тестирование

### Manual Test (через n8n UI)

1. Открой workflow
2. Нажми "Test Workflow"
3. Выбери "Manual Trigger"
4. Проверь Google Sheet — должна появиться тестовая запись

### Webhook Test (через API)

После активации workflow:

```bash
curl -X POST https://your-n8n.com/webhook/booking/create \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key-here" \
  -d '{
    "chat_id": "123456789",
    "name": "Иван Петров",
    "service": "Маникюр",
    "date": "2026-01-25",
    "time": "14:00"
  }'
```

**Важно:** Замени `your-api-key-here` на значение из переменной `BOOKING_API_KEY`.

---

## API Reference

### Endpoint

```
POST /webhook/booking/create
Content-Type: application/json
X-API-Key: <your-api-key>
```

### Headers

| Header | Обязательно | Описание |
|--------|-------------|----------|
| Content-Type | Да | `application/json` |
| X-API-Key | Да | API-ключ из переменной `BOOKING_API_KEY` |

### Request Body

| Поле | Тип | Обязательно | Описание |
|------|-----|-------------|----------|
| chat_id | string | Да | Telegram ID клиента |
| service | string | Да | Название услуги |
| date | string | Да | Дата (YYYY-MM-DD) |
| time | string | Да | Время (HH:MM) |
| name | string | Нет | Имя клиента |

### Response: Success (200)

```json
{
  "ok": true,
  "message": "Booking created",
  "data": {
    "chat_id": "123456789",
    "service": "Маникюр",
    "date": "2026-01-25",
    "time": "14:00",
    "status": "pending"
  }
}
```

### Response: Validation Error (400)

```json
{
  "ok": false,
  "error": "validation_failed",
  "message": "Required fields: chat_id, service, date, time"
}
```

### Response: Unauthorized (401)

```json
{
  "ok": false,
  "error": "unauthorized",
  "message": "Invalid or missing API key. Set X-API-Key header."
}
```

---

## Активация

1. Убедись что тест прошёл успешно
2. Нажми "Publish" в правом верхнем углу
3. Workflow станет активным и будет принимать webhook-запросы

---

## Troubleshooting

| Проблема | Решение |
|----------|---------|
| "Credential not found" | Пересоздай credential с правильным именем |
| "Sheet not found" | Проверь ID таблицы и имя листа (Bookings) |
| "Permission denied" | Добавь email сервисного аккаунта в доступ к таблице |
| Webhook не работает | Проверь что workflow опубликован (Published) |
| Данные не записываются | Проверь порядок колонок в Google Sheet |

---

## Связанные workflow

- **booking_telegram_v5** — Telegram-бот, который отправляет данные в этот API
