# Инструкция: Обновление бота до v6 с мультиязычностью

## Обзор изменений

1. **Новое поле в DataTable**: `language` (ru/hy)
2. **Новый шаг диалога**: выбор языка при `/start`
3. **Все тексты**: через функцию `getText(key, lang)`

---

## Шаг 1: Обновить DataTable booking_state

Добавить новую колонку:
- **Имя**: `language`
- **Тип**: string
- **По умолчанию**: `ru`

---

## Шаг 2: Добавить ноды для выбора языка

### 2.1 Изменить ноду "Is /start?"

После `/start` теперь показываем выбор языка вместо приветствия.

**Новая нода после "Is /start?" → True:**

```
Тип: Telegram (Send Message)
Имя: "Ask Language"

chatId: {{ $('Extract Data').item.json.chatId }}
text: "Ընdelays lezu / Выберите язык:"
replyMarkup: inlineKeyboard
inlineKeyboard:
  - row:
    - text: "Հայdelays"
      callback_data: "lang_hy"
    - text: "Русский"
      callback_data: "lang_ru"
```

### 2.2 Добавить обработчик выбора языка

**Новая нода: "Is Language?"**
```
Тип: If
Условие: {{ $json.callbackData }} starts with "lang_"
```

**При True → "Save Language":**
```
Тип: DataTable (Update)
Таблица: booking_state
Фильтр: key = "chat_{{ chatId }}"
Значения:
  - language: {{ $json.callbackData.replace('lang_', '') }}
  - step: "selecting_service"
```

**Затем → "Welcome Message":**
```
Тип: Code
Код:
const lang = $json.callbackData.replace('lang_', '');
const name = $('Extract Data').item.json.firstName;

const texts = {
  welcome: {
    ru: `Добро пожаловать, ${name}!\n\nЯ бот салона красоты.\n\nУ нас вы можете записаться на:\n• Маникюр\n• Педикюр\n• Стрижка`,
    hy: `Bari galust, ${name}!\n\nEs gexeckutyan saloni botn em.\n\nDuq karogh eq grvvel:\n• Manikյur\n• Pedikյur\n• Sanrvatsum`
  },
  btn_book: { ru: "Записаться", hy: "Grvvel" }
};

return {
  text: texts.welcome[lang],
  btnText: texts.btn_book[lang],
  lang: lang
};
```

**Затем → "Send Welcome":**
```
Тип: Telegram (Send Message)
chatId: {{ $('Extract Data').item.json.chatId }}
text: {{ $json.text }}
replyMarkup: inlineKeyboard
  - row:
    - text: {{ $json.btnText }}
      callback_data: "start_booking"
```

---

## Шаг 3: Обновить все текстовые ноды

### Паттерн обновления

**Было (v5):**
```
text: "Выберите услугу:"
```

**Стало (v6):**
```
Добавить Code node перед Telegram node:

const lang = $('Get State').item.json.language || 'ru';
const texts = {
  select_service: { ru: "Выберите услугу:", hy: "Yntreq tsarayutyun:" },
  manicure: { ru: "Маникюр", hy: "Manikյur" },
  pedicure: { ru: "Педикюр", hy: "Pedikյur" },
  haircut: { ru: "Стрижка", hy: "Sanrvatsum" }
};

return {
  text: texts.select_service[lang],
  btn1: texts.manicure[lang],
  btn2: texts.pedicure[lang],
  btn3: texts.haircut[lang]
};
```

**Telegram node:**
```
text: {{ $json.text }}
buttons:
  - text: {{ $json.btn1 }}, callback_data: service_manicure
  - text: {{ $json.btn2 }}, callback_data: service_pedicure
  - text: {{ $json.btn3 }}, callback_data: service_haircut
```

---

## Шаг 4: Список нод для обновления

| Нода | Ключ перевода |
|------|---------------|
| Welcome | welcome |
| Show Services | select_service, service_* |
| Ask Date | enter_date, you_selected |
| Date Error | error_invalid_date |
| Ask Time | select_time |
| Time Error | error_invalid_time |
| Ask Name | enter_name |
| Name Error | error_invalid_name |
| Ask Confirm | confirm_booking, btn_confirm, btn_cancel |
| Success | booking_success, btn_book_again |
| Cancelled | booking_cancelled, btn_book_again |
| Booking Error | booking_error, btn_try_again |
| Wrong Input | wrong_input |
| My Bookings | my_bookings_title, my_bookings_empty |

---

## Шаг 5: Добавить команду /language

Для смены языка в любой момент:

**Нода: "Is /language?"**
```
Тип: If
Условие: {{ $json.text }} equals "/language"
```

**При True → "Ask Language"** (та же нода что при /start)

---

## Структура диалога v6

```
/start
  ↓
[Выбор языка: Հայdelays / Русский]
  ↓
[Приветствие на выбранном языке]
  ↓
[Записаться]
  ↓
[Выбор услуги]
  ↓
[Выбор мастера] ← НОВОЕ (следующий этап)
  ↓
[Ввод даты]
  ↓
[Ввод времени]
  ↓
[Ввод имени]
  ↓
[Подтверждение]
  ↓
[Успех / Отмена]
```

---

## Файлы переводов

- `docs/translations.json` — JSON со всеми переводами
- `docs/i18n-code-node.js` — готовый Code node с функцией getText()

---

## Проверка

После обновления протестировать:

1. `/start` → появляется выбор языка
2. Выбрать "Հայdelays" → все тексты на армянском
3. `/language` → можно сменить язык
4. Пройти полный цикл записи на обоих языках
