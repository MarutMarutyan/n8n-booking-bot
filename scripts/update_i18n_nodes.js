const fs = require('fs');

const wf = JSON.parse(fs.readFileSync('/tmp/tg_v5_current.json', 'utf8'));
const tr = JSON.parse(fs.readFileSync('c:/Users/Dell/Documents/Projects/n8n-claude-agents/docs/translations.json', 'utf8'));

const q = (v) => JSON.stringify(v); // экранирование строки для вставки в JS-код

// Коды новых нод
const newCodes = {};

// ----------- I18N Services -----------
newCodes['I18N Services'] =
`const apiResponse = $('Fetch Services API').first().json;
const services = apiResponse.services || [];
const lang = ($json.language || 'ru');
const chatId = $('Extract Data').item.json.chatId;

const texts = { ru: ${q(tr.select_service.ru)}, hy: ${q(tr.select_service.hy)} };

const getName = (sv) => lang === 'hy' ? sv.name_hy : sv.name_ru;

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

// ----------- I18N Ask Date -----------
newCodes['I18N Ask Date'] =
`const state = $input.first().json;
const lang = state.language || 'ru';
const chatId = $('Extract Data').item.json.chatId;
const t = {
  ru: ${q(tr.enter_date.ru)},
  hy: ${q(tr.enter_date.hy)}
};
return [{ json: { text: t[lang] || t.ru, chatId } }];`;

// ----------- I18N Date Error -----------
newCodes['I18N Date Error'] =
`const lang = $('Merge for Date').item.json.language || 'ru';
const errorType = $('Validate Date').item.json.errorType || 'format';
const t = {
  format: {
    ru: ${q(tr.error_invalid_date.ru)},
    hy: ${q(tr.error_invalid_date.hy)}
  },
  past: {
    ru: "Эта дата уже прошла.\\n\\nВведите будущую дату.",
    hy: "Այս ամsаtivn аrtsel е.\\n\\nМuтqаgrек аpаgа аmsаtiv."
  },
  today_too_late: {
    ru: "На сегодня запись уже закрыта.\\n\\nВыберите завтрашнюю или более позднюю дату.",
    hy: "Аysоr grаncumy аrdеn pаkved е.\\n\\nYntrеq vаghvа kаm аvеli ush аmsаtiv."
  }
};
const errTexts = t[errorType] || t.format;
return [{ json: { text: errTexts[lang] || errTexts.ru } }];`;

// ----------- I18N Ask Name -----------
newCodes['I18N Ask Name'] =
`const state = $json;
const lang = state.language || 'ru';
const chatId = $('Extract Data').item.json.chatId;
const t = {
  ru: ${q(tr.enter_name.ru)},
  hy: ${q(tr.enter_name.hy)}
};
return [{ json: { text: t[lang] || t.ru, chatId } }];`;

// ----------- I18N Name Error -----------
newCodes['I18N Name Error'] =
`const lang = $('Merge for Name').item.json.language || 'ru';
const t = {
  ru: ${q(tr.error_invalid_name.ru)},
  hy: ${q(tr.error_invalid_name.hy)}
};
return [{ json: { text: t[lang] || t.ru } }];`;

// ----------- I18N Ask Confirm -----------
// confirm_booking.hy = "Ствgek hetevyal...: {service}\n{date}\n{time}\n{name}..."
newCodes['I18N Ask Confirm'] =
`const pc = $('Prepare Confirm').first().json;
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

const tplRu = "Проверьте данные записи:\\n\\nУслуга: {service}\\nМастер: {master}\\nДата: {date}\\nВремя: {time}\\nИмя: {name}\\n\\nВсё верно?";
const tplHy = ${q(tr.confirm_booking.hy.replace('{service}','__SVC__').replace('{date}','__DT__').replace('{time}','__TM__').replace('{name}','__NM__'))};

const fill = (tpl) => tpl
  .replace('{service}', service).replace('__SVC__', service)
  .replace('{master}', master)
  .replace('{date}', pc.date).replace('__DT__', pc.date)
  .replace('{time}', pc.time).replace('__TM__', pc.time)
  .replace('{name}', pc.name).replace('__NM__', pc.name);

const textRu = fill(tplRu);
const textHy = fill(tplHy) + '\\n' + ${q("Մаснагет: ")} + master;

return [{ json: {
  text: lang === 'hy' ? textHy : textRu,
  chatId: pc.chatId,
  btnConfirm: lang === 'hy' ? ${q(tr.btn_confirm.hy)} : ${q(tr.btn_confirm.ru)},
  btnCancel:  lang === 'hy' ? ${q(tr.btn_cancel.hy)}  : ${q(tr.btn_cancel.ru)}
} }];`;

// ----------- I18N Success -----------
newCodes['I18N Success'] =
`const ps = $('Prepare Submit').item.json;
const lang = ps.language || 'ru';

const tplRu = "Запись создана!\\n\\nУслуга: {service}\\nДата: {date}\\nВремя: {time}\\nИмя: {name}\\n\\nМы свяжемся с вами для подтверждения.";
const tplHy = ${q(tr.booking_success.hy)};

const fill = (tpl) => tpl
  .replace('{service}', ps.service)
  .replace('{date}', ps.date)
  .replace('{time}', ps.time)
  .replace('{name}', ps.name);

const btn = { ru: ${q(tr.btn_book_again.ru)}, hy: ${q(tr.btn_book_again.hy)} };
return [{ json: { text: fill(lang === 'hy' ? tplHy : tplRu), btnBook: btn[lang] || btn.ru } }];`;

// ----------- I18N Booking Error -----------
newCodes['I18N Booking Error'] =
`const lang = $('Prepare Submit').item.json.language || 'ru';
const t = {
  ru: ${q(tr.booking_error.ru)},
  hy: ${q(tr.booking_error.hy)}
};
const btn = { ru: ${q(tr.btn_try_again.ru)}, hy: ${q(tr.btn_try_again.hy)} };
return [{ json: { text: t[lang] || t.ru, btnRetry: btn[lang] || btn.ru } }];`;

// ----------- I18N Cancelled -----------
newCodes['I18N Cancelled'] =
`const lang = $('Merge Cancel').item.json.language || 'ru';
const t = {
  ru: "Запись отменена.",
  hy: ${q(tr.booking_cancelled.hy)}
};
const btn = { ru: ${q(tr.btn_book_again.ru)}, hy: ${q(tr.btn_book_again.hy)} };
return [{ json: { text: t[lang] || t.ru, btnBook: btn[lang] || btn.ru } }];`;

// ----------- I18N Ask Master -----------
newCodes['I18N Ask Master'] =
`const apiResponse = $('Fetch Masters').first().json;
const masters = apiResponse.masters || [];
const state = $('Get State').first().json || {};
const lang = state.language || 'ru';
const chatId = $('Extract Data').item.json.chatId;

const texts = { ru: ${q(tr.select_master.ru)}, hy: ${q(tr.select_master.hy)} };
const anyMaster = { ru: 'Любой', hy: 'Ցankakacatz' };

const getName = (m) => lang === 'hy' ? (m.name_hy || m.name_ru) : (m.name_ru || m.name_hy);
const s = masters.filter(m => m.active !== false && m.active !== 'FALSE').slice(0, 4);

return [{ json: {
  chatId,
  text: texts[lang] || texts.ru,
  b00: s[0] ? getName(s[0]) : anyMaster[lang], c00: s[0] ? 'master_' + s[0].id : 'master_any',
  b01: s[1] ? getName(s[1]) : anyMaster[lang], c01: s[1] ? 'master_' + s[1].id : 'master_any',
  b10: s[2] ? getName(s[2]) : '',              c10: s[2] ? 'master_' + s[2].id : 'noop',
  b11: s[3] ? getName(s[3]) : '',              c11: s[3] ? 'master_' + s[3].id : 'noop',
  hasRow2: s.length > 2
} }];`;

// ----------- I18N Ask Date Again -----------
newCodes['I18N Ask Date Again'] =
`const chatId = $('Format Time Slots').first().json.chatId;
const lang = $('Load State').first().json.language || 'ru';
const t = {
  ru: ${q(tr.enter_date.ru)},
  hy: ${q(tr.enter_date.hy)}
};
return [{ json: { chatId, text: t[lang] || t.ru } }];`;

// ============ Применяем изменения ============
let updated = 0;
for (const node of wf.nodes) {
  if (newCodes[node.name]) {
    node.parameters.jsCode = newCodes[node.name];
    updated++;
    console.log('✓ Обновлена:', node.name);
  }
}

// Также обновляем Fallback Message (wrong_input)
const fallback = wf.nodes.find(n => n.name === 'Fallback Message');
if (fallback) {
  console.log('\nFallback Message type:', fallback.type);
  console.log('params:', JSON.stringify(fallback.parameters).substring(0, 200));
}

console.log('\nВсего обновлено нод:', updated);

// Сохраняем payload
const payload = {
  name: wf.name,
  nodes: wf.nodes,
  connections: wf.connections,
  settings: wf.settings,
  staticData: wf.staticData
};
fs.writeFileSync('/tmp/tg_v5_updated.json', JSON.stringify(payload));
console.log('Payload готов:', fs.statSync('/tmp/tg_v5_updated.json').size, 'bytes');
