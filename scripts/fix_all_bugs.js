/**
 * Комплексное исправление багов в booking_telegram_v5
 *
 * Исправления:
 * 1. I18N Services - язык всегда 'ru' (читает из API-ответа вместо состояния)
 * 2. Ask Confirm - кнопки захардкожены на русском
 * 3. Show Masters - только 1 ряд (теряет мастеров 3 и 4)
 * 4. Step is Selecting Service? - нет проверки callbackData (текст ломает флоу)
 * 5. Step is Selecting Master? - то же самое
 * 6. Step is Selecting Time? - нет проверки step
 * 7. Format Bookings - весь текст на русском
 * 8. I18N Ask Confirm - армянский шаблон не содержит мастера
 * 9. Reset After Language - устаревший $items()
 * 10. Fetch Masters - нет service_id в URL
 * 11. Reset State on Error - нет операции/фильтра/значений
 * 12. Добавить Get State For Bookings перед Get My Bookings (нужен для языка)
 */

const fs = require('fs');
const wf = JSON.parse(fs.readFileSync('/tmp/wf_audit.json', 'utf8'));
const tr = JSON.parse(fs.readFileSync('c:/Users/Dell/Documents/Projects/n8n-claude-agents/docs/translations.json', 'utf8'));
const q = JSON.stringify;

let fixes = 0;

// ─────────────────────────────────────────────────────────────────────────────
// УТИЛИТА: найти ноду по имени
// ─────────────────────────────────────────────────────────────────────────────
const getNode = (name) => {
  const n = wf.nodes.find(x => x.name === name);
  if (!n) throw new Error('Node not found: ' + name);
  return n;
};

// ─────────────────────────────────────────────────────────────────────────────
// FIX 1: I18N Services — читать язык из Save Language, не из API-ответа
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('I18N Services');
  n.parameters.jsCode = `const apiResponse = $('Fetch Services API').first().json;
const services = apiResponse.services || [];
// Язык берём из Save Language (DataTable update output содержит language)
const lang = ($('Save Language').first().json.language || 'ru');
const chatId = $('Extract Data').item.json.chatId;

const texts = { ru: ${q(tr.select_service.ru)}, hy: ${q(tr.select_service.hy)} };

const getName = (sv) => lang === 'hy' ? (sv.name_hy || sv.name_ru) : (sv.name_ru || sv.name_hy);

const s = services;
const result = {
  chatId,
  text: texts[lang] || texts.ru,
  services,
  b00: s[0] ? getName(s[0]) : '', c00: s[0] ? 'service_' + s[0].id : 'noop',
  b01: s[1] ? getName(s[1]) : '', c01: s[1] ? 'service_' + s[1].id : 'noop',
  b10: s[2] ? getName(s[2]) : '', c10: s[2] ? 'service_' + s[2].id : 'noop',
  b11: s[3] ? getName(s[3]) : '', c11: s[3] ? 'service_' + s[3].id : 'noop'
};
return [{ json: result }];`;
  console.log('✓ FIX 1: I18N Services — язык из Save Language'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 2: Ask Confirm — кнопки из i18n переменных, не хардкод
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Ask Confirm');
  n.parameters.inlineKeyboard.rows[0].row.buttons[0].text = '={{ $json.btnConfirm }}';
  n.parameters.inlineKeyboard.rows[0].row.buttons[1].text = '={{ $json.btnCancel }}';
  console.log('✓ FIX 2: Ask Confirm — кнопки через $json.btnConfirm/btnCancel'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 3: Show Masters — добавить 2й ряд (мастера 3 и 4)
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Show Masters');
  n.parameters.inlineKeyboard.rows = [
    { row: { buttons: [
      { text: '={{ $json.b00 }}', additionalFields: { callback_data: '={{ $json.c00 }}' } },
      { text: '={{ $json.b01 }}', additionalFields: { callback_data: '={{ $json.c01 }}' } }
    ]}},
    { row: { buttons: [
      { text: '={{ $json.b10 }}', additionalFields: { callback_data: '={{ $json.c10 }}' } },
      { text: '={{ $json.b11 }}', additionalFields: { callback_data: '={{ $json.c11 }}' } }
    ]}}
  ];
  console.log('✓ FIX 3: Show Masters — добавлен 2й ряд'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 4: Step is Selecting Service? — добавить проверку callbackData
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Step is Selecting Service?');
  // Добавляем 3е условие: callbackData starts with "service_"
  n.parameters.conditions.conditions.push({
    id: 'check-service-callback',
    leftValue: "={{ $('Extract Data').item.json.callbackData }}",
    rightValue: 'service_',
    operator: { type: 'string', operation: 'startsWith' }
  });
  console.log('✓ FIX 4: Step is Selecting Service? — добавлена проверка callbackData'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 5: Step is Selecting Master? — добавить проверку callbackData
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Step is Selecting Master?');
  n.parameters.conditions.conditions.push({
    id: 'check-master-callback',
    leftValue: "={{ $('Extract Data').item.json.callbackData }}",
    rightValue: 'master_',
    operator: { type: 'string', operation: 'startsWith' }
  });
  console.log('✓ FIX 5: Step is Selecting Master? — добавлена проверка callbackData'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 6: Step is Selecting Time? — добавить проверку step
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Step is Selecting Time?');
  // Добавляем проверку step === 'selecting_time'
  n.parameters.conditions.conditions.push({
    id: 'check-time-step',
    leftValue: '={{ $json.step }}',
    rightValue: 'selecting_time',
    operator: { type: 'string', operation: 'equals' }
  });
  console.log('✓ FIX 6: Step is Selecting Time? — добавлена проверка step'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 7: Format Bookings — добавить i18n
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Format Bookings');
  n.parameters.jsCode = `const bookings = $input.first().json.bookings || [];

// Берём язык из Get State For Bookings (нода добавлена в этот путь)
let lang = 'ru';
try { lang = $('Get State For Bookings').first().json.language || 'ru'; } catch(e) {}

const labels = {
  title:    { ru: ${q(tr.my_bookings_title.ru)},  hy: ${q(tr.my_bookings_title.hy)} },
  master:   { ru: 'Мастер',                        hy: 'Մаснагет' },
  confirmed:{ ru: 'Подтверждено',                  hy: 'Հастатвел' },
  pending:  { ru: 'Ожидает подтверждения',         hy: 'Спасума хастатутюн' }
};
const t = (key) => labels[key][lang] || labels[key].ru;

let text = t('title') + '\\n\\n';
bookings.forEach((b, i) => {
  const statusEmoji = b.status === 'confirmed' ? '✅' : '⏳';
  const masterLine = b.master_name ? '   👤 ' + t('master') + ': ' + b.master_name + '\\n' : '';
  const statusText = b.status === 'confirmed' ? t('confirmed') : t('pending');
  text += (i + 1) + '. ' + b.service + '\\n';
  text += '   📅 ' + b.date + ' в ' + b.time + '\\n';
  text += masterLine;
  text += '   ' + statusEmoji + ' ' + statusText + '\\n\\n';
});

return [{ json: { text: text.trim(), lang } }];`;
  console.log('✓ FIX 7: Format Bookings — добавлен i18n'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 8: I18N Ask Confirm — добавить мастера в армянский шаблон + исправить fill
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('I18N Ask Confirm');
  n.parameters.jsCode = `const pc = $('Prepare Confirm').first().json;
const lang = pc.language || 'ru';

const serviceId = parseInt(pc.service_id) || 0;
let service = (pc.service || '').trim();
try {
  const apiData = $('Fetch Services For Confirm').first().json;
  const list = apiData.services || [];
  const found = list.find(sv => sv.id === serviceId || String(sv.id) === String(serviceId));
  if (found) service = found['name_' + lang] || found.name_ru || service;
} catch(e) {}

const master = (pc.master_name || '').trim();

const texts = {
  ru: "Проверьте данные записи:\\n\\nУслуга: " + service + "\\nМастер: " + master +
      "\\nДата: " + pc.date + "\\nВремя: " + pc.time + "\\nИмя: " + pc.name + "\\n\\nВсё верно?",
  hy: ${q("Ստուգеq հетевял маnрамасnerь.՝")} + "\\n\\n" +
      ${q("Tsаrаyutyun:")} + " " + service + "\\n" +
      ${q("Масnaget:")} + " " + master + "\\n" +
      ${q("Аmsаtiv:")} + " " + pc.date + "\\n" +
      ${q("Zham:")} + " " + pc.time + "\\n" +
      ${q("Аnun:")} + " " + pc.name + "\\n\\n" +
      ${q("Аmen inch chisht е?")}
};

return [{ json: {
  text: texts[lang] || texts.ru,
  chatId: pc.chatId,
  btnConfirm: lang === 'hy' ? ${q(tr.btn_confirm.hy)} : ${q(tr.btn_confirm.ru)},
  btnCancel:  lang === 'hy' ? ${q(tr.btn_cancel.hy)}  : ${q(tr.btn_cancel.ru)}
} }];`;
  console.log('✓ FIX 8: I18N Ask Confirm — добавлен мастер в армянский шаблон'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 9: Reset After Language — исправить устаревший $items()
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Reset After Language');
  // Fix the filter expression
  if (n.parameters.filters && n.parameters.filters.conditions) {
    n.parameters.filters.conditions.forEach(c => {
      if (c.keyValue && c.keyValue.includes('$items(')) {
        c.keyValue = "={{ 'chat_' + $('Extract Data').first().json.chatId }}";
        console.log('✓ FIX 9: Reset After Language — исправлен $items() → $(...).first()'); fixes++;
      }
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 10: Fetch Masters — добавить service_id в URL
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Fetch Masters');
  n.parameters.url = "https://booking-n8n.duckdns.org/webhook/booking/masters?service_id={{ $('Get State').first().json.service_id }}";
  console.log('✓ FIX 10: Fetch Masters — добавлен service_id в URL'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 11: Reset State on Error — добавить operation/filter/values
// ─────────────────────────────────────────────────────────────────────────────
{
  const n = getNode('Reset State on Error');
  // Set operation to update
  n.parameters.operation = 'update';
  // Set filter
  n.parameters.filters = {
    conditions: [{ keyName: 'key', keyValue: "={{ 'chat_' + $('Extract Data').first().json.chatId }}" }]
  };
  // Set values to reset
  n.parameters.columns.value = {
    step: 'idle', service: '', service_id: '', master_id: '',
    master_name: '', date: '', time: '', name: ''
  };
  n.parameters.columns.matchingColumns = ['key'];
  console.log('✓ FIX 11: Reset State on Error — добавлена операция update + фильтр + значения'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// FIX 12: Добавить ноду "Get State For Bookings" перед Get My Bookings
// (DataTable Read для получения языка пользователя в пути /my_bookings)
// ─────────────────────────────────────────────────────────────────────────────
{
  // Клонируем структуру Init State но делаем Read вместо upsert
  const existingDataTable = wf.nodes.find(n => n.type === 'n8n-nodes-base.dataTable' && n.parameters.operation === 'upsert');

  const newNode = {
    id: 'get-state-for-bookings-001',
    name: 'Get State For Bookings',
    type: 'n8n-nodes-base.dataTable',
    typeVersion: 1,
    position: [1200, 800], // позиция в UI
    parameters: {
      operation: 'get',
      dataTableId: existingDataTable ? existingDataTable.parameters.dataTableId : {
        __rl: true,
        value: 'fEbzMGi1kRkMuDpO',
        mode: 'list',
        cachedResultName: 'booking_state',
        cachedResultUrl: '/projects/bbseRZBoXfbAZFar/datatables/fEbzMGi1kRkMuDpO'
      },
      filters: {
        conditions: [{ keyName: 'key', keyValue: "={{ 'chat_' + $('Extract Data').first().json.chatId }}" }]
      },
      options: { alwaysOutputData: true }
    }
  };

  wf.nodes.push(newNode);

  // Обновляем connections:
  // Было: Is /my_bookings? → Get My Bookings
  // Стало: Is /my_bookings? → Get State For Bookings → Get My Bookings

  const conns = wf.connections;

  // Удаляем прямой connection Is /my_bookings? → Get My Bookings
  if (conns['Is /my_bookings?'] && conns['Is /my_bookings?'].main) {
    conns['Is /my_bookings?'].main.forEach((arr, idx) => {
      const filtered = (arr || []).filter(c => c.node !== 'Get My Bookings');
      if (filtered.length !== (arr || []).length) {
        // Добавляем вместо него → Get State For Bookings
        filtered.push({ node: 'Get State For Bookings', type: 'main', index: 0 });
        conns['Is /my_bookings?'].main[idx] = filtered;
        console.log('✓ FIX 12a: Удалён прямой путь Is /my_bookings? → Get My Bookings');
      }
    });
  }

  // Добавляем connection Get State For Bookings → Get My Bookings
  conns['Get State For Bookings'] = {
    main: [[{ node: 'Get My Bookings', type: 'main', index: 0 }]]
  };

  console.log('✓ FIX 12: Добавлена нода Get State For Bookings → Get My Bookings'); fixes++;
}

// ─────────────────────────────────────────────────────────────────────────────
// Сохраняем результат
// ─────────────────────────────────────────────────────────────────────────────
console.log('\n✅ Всего исправлений: ' + fixes);

const payload = {
  name: wf.name,
  nodes: wf.nodes,
  connections: wf.connections,
  settings: wf.settings,
  staticData: wf.staticData
};
fs.writeFileSync('/tmp/tg_v5_fixed.json', JSON.stringify(payload));
console.log('Payload сохранён:', fs.statSync('/tmp/tg_v5_fixed.json').size, 'bytes,', wf.nodes.length, 'нод');
