# Ошибки и их решения

## n8n Code Node

### 1. fetch() не работает в Code Node
**Ошибка:** HTTP запросы через `fetch()` падают молча, код идёт в catch
**Решение:** Использовать `this.helpers.httpRequest()`:
```javascript
const response = await this.helpers.httpRequest({
  method: 'GET',
  url: 'http://example.com/api',
  headers: { 'X-API-Key': 'secret' }
});
```

### 2. Invalid or unexpected token (newline в строке)
**Ошибка:** `SyntaxError: Invalid or unexpected token` при использовании `\n` в строках
**Решение:** Использовать `String.fromCharCode(10)` или конкатенацию строк:
```javascript
// Плохо:
const text = 'Line1\nLine2';

// Хорошо:
const NL = String.fromCharCode(10);
const text = 'Line1' + NL + 'Line2';
```

### 3. Python экранирует $ при записи в JSON
**Ошибка:** `$json.field` превращается в `\.field` или `\$json.field`
**Решение:** Использовать heredoc в bash или построчную конкатенацию:
```python
code_parts = []
code_parts.append("const data = $('NodeName').first().json;")
new_code = "\n".join(code_parts)
```

## n8n Telegram Node

### 4. Bad request в Telegram - пустые кнопки
**Ошибка:** `Bad request - please check your parameters` при отправке inline keyboard
**Решение:** Не отправлять пустые кнопки. Проверять что text и callback_data не пустые.

### 5. Answer Callback Query без queryId
**Ошибка:** `=={{ }}` двойной equals в expression
**Решение:** Использовать `={{ }}` (один equals)

## n8n DataTable Node

### 6. Неправильный тип ноды
**Ошибка:** `Unrecognized node type: n8n-nodes-base.n8nDataTable`
**Решение:** Правильный тип: `n8n-nodes-base.dataTable`, версия 1.1

## n8n API

### 7. Workflow деактивируется после PUT
**Ошибка:** После обновления workflow через API он становится inactive
**Решение:** После PUT вызывать POST /activate:
```bash
curl -X POST ".../workflows/{id}/activate"
```

### 8. read-only поле active
**Ошибка:** `request/body/active is read-only`
**Решение:** Убрать поле `active` из тела PUT запроса

## n8n Expression

### 9. typeValidation strict для чисел
**Ошибка:** Проверка не проходит когда chat_id число, а ожидается строка
**Решение:** Использовать `typeValidation: "loose"` и `String()`:
```javascript
leftValue: "={{ String($json.body?.chat_id ?? '') }}"
```

## Общие проблемы

### 10. Кодировка в JSON файлах
**Ошибка:** Русский текст превращается в `\u0000` или мусор
**Решение:** Всегда использовать `encoding='utf-8'` при чтении/записи:
```python
with open('file.json', 'r', encoding='utf-8') as f:
    data = json.load(f)
```

### 11. Часовой пояс (Ереван UTC+4)
**Ошибка:** Напоминания срабатывают не в то время
**Решение:** Добавить смещение +4 часа:
```javascript
const now = new Date();
now.setHours(now.getHours() + 4); // UTC+4 для Еревана
```

## Workflow-специфичные

### 12. Map Master возвращает "Master 1" вместо имени
**Причина:** Нет доступа к данным из Fetch Masters (другая ветка)
**Решение:** Делать HTTP запрос прямо в Map Master:
```javascript
const response = await this.helpers.httpRequest({
  method: 'GET',
  url: 'http://45.76.88.118:5678/webhook/masters/list',
  headers: { 'X-API-Key': 'sk-booking-salon-2026-secret' }
});
const masters = response.masters || [];
const master = masters.find(m => String(m.id) === masterId);
```

### 13. Step проверка не срабатывает для callback
**Причина:** Проверяется только step, но не callback_data
**Решение:** Добавить проверку callback_data с OR combinator:
```
conditions:
  - step === 'selecting_master'
  - callbackData.startsWith('master_')
combinator: and
```
