# booking_telegram_v5 - Инструкция по настройке

## Что делает workflow

Telegram-бот для записи клиентов в салон красоты:
- Приветствует клиента с кнопкой "Записаться"
- Собирает данные через inline-кнопки (услуга, дата, время)
- Запрашивает имя клиента
- Показывает подтверждение записи
- Отправляет данные в booking_core_v1

---

## Перед импортом

### 1. Создай Telegram бота

1. Открой [@BotFather](https://t.me/BotFather) в Telegram
2. Отправь `/newbot`
3. Следуй инструкциям:
   - Введи имя бота (например: "Салон Красоты Бот")
   - Введи username (например: `my_salon_bot`)
4. Скопируй токен бота (формат: `123456789:ABCdef...`)

### 2. Настрой Telegram credentials в n8n

1. Settings → Credentials → Add Credential
2. Выбери "Telegram API"
3. Вставь токен бота
4. Назови: `Telegram account`

### 3. Создай DataTable в n8n

1. Перейди в n8n → Data Tables (в левом меню)
2. Создай новую таблицу: `booking_state`
3. Добавь колонки:

| Колонка | Тип |
|---------|-----|
| key | String |
| step | String |
| service | String |
| date | String |
| time | String |
| name | String |

### 4. API Key (уже настроен)

API-ключ уже встроен в workflow. Бот автоматически отправляет ключ при создании записи.

**Текущий ключ:** `YOUR_API_KEY_HERE`

Если нужно изменить — см. инструкцию в [SETUP_booking_core.md](SETUP_booking_core.md).

### 5. Убедись что booking_core_v1 работает

Workflow `booking_core_v1` должен быть:
- Импортирован
- Настроен (credentials, Google Sheet, API Key)
- Опубликован (Published)

Запиши URL webhook (формат: `https://your-n8n.com/webhook/booking/create`)

---

## Импорт workflow

1. Открой n8n
2. Workflows → Import from File
3. Выбери `booking_telegram_v5.json`
4. Открой workflow и обнови:
   - **Telegram Trigger** — выбери credential `Telegram account`
   - **Все Send Message узлы** — выбери credential `Telegram account`
   - **Все DataTable узлы** — выбери таблицу `booking_state`
   - **Submit Booking** — укажи URL твоего booking_core webhook

---

## Структура workflow

```
┌─────────────────┐
│ Telegram        │
│ Trigger         │
└────────┬────────┘
         ↓
┌─────────────────┐
│ Extract Data    │ ← Извлекает chatId, text, callbackData, firstName
└────────┬────────┘
         ↓
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Is /start?      │─→─→│ Reset on Start  │─→─→│ Welcome         │ ← Сброс + приветствие
└────────┬────────┘    └─────────────────┘    └─────────────────┘
         ↓
┌─────────────────┐    ┌─────────────────┐
│ Is /book or     │─→─→│ Init State      │ ← Начало записи
│ start_booking?  │    │ + Ask Service   │
└────────┬────────┘    └─────────────────┘
         ↓
┌─────────────────┐
│ Load State      │ ← Загрузка состояния из DataTable
└────────┬────────┘
         ↓
┌─────────────────────────────────────────────────────────────┐
│                    Switch by Step                            │
├─────────────────┬─────────────────┬─────────────────────────┤
│ selecting_      │ selecting_      │ selecting_    │ entering_ │ confirming
│ service         │ date            │ time          │ name      │
│     ↓           │     ↓           │     ↓         │     ↓     │     ↓
│ Save Service    │ Save Date       │ Save Time     │ Save Name │ Confirm/
│ Ask Date        │ Ask Time        │ Ask Name      │ Show      │ Cancel
│                 │                 │               │ Summary   │
└─────────────────┴─────────────────┴───────────────┴───────────┴───────────┘
                                                                      ↓
                                                              ┌───────────────┐
                                                              │ Submit        │
                                                              │ Booking       │
                                                              └───────────────┘
```

---

## Тестирование

### 1. Проверь Telegram Trigger

1. Открой workflow
2. Нажми "Listen for Test Event"
3. Отправь любое сообщение боту в Telegram
4. Должен появиться тестовый event

### 2. Полный тест

1. Отправь `/start` — должно прийти приветствие с кнопкой
2. Нажми "Записаться" — выбор услуги
3. Выбери услугу — выбор даты
4. Выбери дату — выбор времени
5. Выбери время — запрос имени
6. Введи имя — подтверждение
7. Нажми "Подтвердить" — запись создана
8. Проверь Google Sheet — должна появиться запись
9. Отправь `/my_bookings` — должен показать список записей

---

## Настройка текстов

### Приветствие
Узел: `Welcome`
```
Добро пожаловать, {{ $json.firstName }}!

Я бот салона красоты "Мой Салон".
...
```

### Услуги
Узел: `Ask Service`

Измени кнопки если нужны другие услуги:
```json
{
  "rows": [
    {
      "row": {
        "buttons": [
          { "text": "Маникюр", "additionalFields": { "callback_data": "service_Маникюр" } },
          { "text": "Педикюр", "additionalFields": { "callback_data": "service_Педикюр" } },
          { "text": "Стрижка", "additionalFields": { "callback_data": "service_Стрижка" } }
        ]
      }
    }
  ]
}
```

### Время
Узел: `Ask Time`

Слоты времени можно изменить в `inlineKeyboard`:
```json
{
  "rows": [
    { "row": { "buttons": [
      { "text": "10:00", ... },
      { "text": "11:00", ... },
      { "text": "12:00", ... }
    ]}},
    { "row": { "buttons": [
      { "text": "14:00", ... },
      { "text": "15:00", ... },
      { "text": "16:00", ... }
    ]}}
  ]
}
```

---

## Активация

1. Убедись что все тесты прошли
2. Нажми "Publish" в правом верхнем углу
3. Бот начнёт работать автоматически

---

## Troubleshooting

| Проблема | Решение |
|----------|---------|
| "Credential not found" | Выбери credential в каждом Telegram узле |
| Бот не отвечает | Проверь что workflow опубликован |
| "At least one condition is required" | Убедись что DataTable узлы используют `update` с фильтром, а не `upsert` |
| Состояние не сохраняется | Проверь что DataTable `booking_state` существует |
| Запись не создаётся | Проверь URL webhook в узле "Submit Booking" |
| Кнопки не работают | Проверь формат callback_data в inline keyboard |

---

## Связанные workflow

- **booking_core_v1** — API-бэкенд, который сохраняет записи в Google Sheets
