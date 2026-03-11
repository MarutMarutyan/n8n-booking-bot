/**
 * Build schedule management nodes for booking_admin_v2
 * Uses full workflow update via n8n REST API to avoid partial update validation issues
 */
const fs = require('fs');
const https = require('https');
const http = require('http');

// --- Config ---
const N8N_BASE_URL = 'http://45.76.88.118:5678';
const N8N_API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const WORKFLOW_ID = 'IP8CZIXQeB9ow5hJ';

// --- Credentials ---
const ADMIN_TG = { telegramApi: { id: 'mMq3S8NuUQwrKfEf', name: 'Admin Bot Telegram' } };
const GSHEETS_CRED = { googleApi: { id: 'ypGtvl5d70V4d3k3', name: 'Google Service Account account' } };
const GSHEETS_DOC_ID = '1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo';
const DT_ID = 'fEbzMGi1kRkMuDpO';

// --- Helper: GSheets base params ---
function gsBase(sheetName, sheetValue, sheetMode) {
  return {
    authentication: 'serviceAccount',
    documentId: { __rl: true, value: GSHEETS_DOC_ID, mode: 'id' },
    sheetName: { __rl: true, value: sheetValue, mode: sheetMode || 'list', cachedResultName: sheetName }
  };
}

// --- Helper: DataTable upsert ---
function dtUpsert(stepValue) {
  return {
    operation: 'upsert',
    dataTableId: { __rl: true, value: DT_ID, mode: 'list', cachedResultName: 'booking_state' },
    filters: { conditions: [{ keyName: 'key', keyValue: "={{ 'admin_' + $('Extract Admin Data').first().json.chatId }}" }] },
    columns: {
      mappingMode: 'defineBelow',
      value: { key: "={{ 'admin_' + $('Extract Admin Data').first().json.chatId }}", step: stepValue },
      matchingColumns: ['key'],
      schema: [
        { id: 'key', displayName: 'key', defaultMatch: true, type: 'string' },
        { id: 'step', displayName: 'step', type: 'string' }
      ]
    },
    options: {}
  };
}

// --- Helper: IF node params ---
function ifParams(conditions, combinator) {
  return {
    conditions: {
      options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
      conditions: conditions,
      combinator: combinator || 'and'
    }
  };
}

// --- New nodes ---
const newNodes = [
  // 1. Is Owner Schedule? - checks callbackData == "owner_schedule"
  {
    id: 'is-owner-schedule',
    name: 'Is Owner Schedule',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [3200, 300],
    parameters: ifParams([
      { id: 'ios1', leftValue: "={{ $json.callbackData }}", rightValue: 'owner_schedule', operator: { type: 'string', operation: 'equals' } }
    ])
  },
  // 2. Is Sch Create? - checks callbackData == "create_schedule"
  {
    id: 'is-sch-create',
    name: 'Is Sch Create',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [3600, 300],
    parameters: ifParams([
      { id: 'isc1', leftValue: "={{ $json.callbackData }}", rightValue: 'create_schedule', operator: { type: 'string', operation: 'equals' } }
    ])
  },
  // 3. Set State Sch Mst - step = "sch_mst"
  {
    id: 'set-state-sch-mst',
    name: 'Set State Sch Mst',
    type: 'n8n-nodes-base.dataTable',
    typeVersion: 1.1,
    position: [3200, 500],
    parameters: dtUpsert('sch_mst')
  },
  // 4. Read Masters Sch - read Masters sheet
  {
    id: 'read-masters-sch',
    name: 'Read Masters Sch',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3200, 700],
    parameters: { ...gsBase('Masters', 626703212), operation: 'read', options: {} },
    credentials: GSHEETS_CRED
  },
  // 5. Format Masters Sch - Code
  {
    id: 'format-masters-sch',
    name: 'Format Masters Sch',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3200, 900],
    parameters: {
      jsCode: `const items = $input.all();
const nl = String.fromCharCode(10);
let text = '\u{1F4C5} \u0420\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043c\u0430\u0441\u0442\u0435\u0440\u043e\u0432' + nl + nl + '\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043c\u0430\u0441\u0442\u0435\u0440\u0430:' + nl + nl;
items.forEach((item, i) => {
  const on = String(item.json.active).toUpperCase() === 'TRUE';
  text += (i+1) + '. ' + (on ? '\u2705' : '\u26d4') + ' ' + item.json.name_ru + nl;
});
text += nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u043d\u043e\u043c\u0435\u0440 \u043c\u0430\u0441\u0442\u0435\u0440\u0430';
return [{ json: { text, chatId: $('Extract Admin Data').first().json.chatId } }];`
    }
  },
  // 6. Send Masters Sch - Telegram
  {
    id: 'send-masters-sch',
    name: 'Send Masters Sch',
    type: 'n8n-nodes-base.telegram',
    typeVersion: 1.2,
    position: [3200, 1100],
    parameters: {
      chatId: '={{ $json.chatId }}',
      text: '={{ $json.text }}',
      replyMarkup: 'inlineKeyboard',
      inlineKeyboard: {
        rows: [
          { row: { buttons: [{ text: '\u2b05\ufe0f \u0423\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435', additionalFields: { callback_data: 'back_mgmt' } }] } }
        ]
      },
      additionalFields: { appendAttribution: false },
      operation: 'sendMessage',
      resource: 'message'
    },
    credentials: ADMIN_TG
  },
  // 7. Read State Sch Create - DataTable get
  {
    id: 'read-state-sch-create',
    name: 'Read State Sch Create',
    type: 'n8n-nodes-base.dataTable',
    typeVersion: 1.1,
    position: [3600, 500],
    parameters: {
      operation: 'get',
      dataTableId: { __rl: true, value: DT_ID, mode: 'list', cachedResultName: 'booking_state' },
      filters: { conditions: [{ keyName: 'key', keyValue: "={{ 'admin_' + $('Extract Admin Data').first().json.chatId }}" }] },
      limit: 1
    }
  },
  // 8. Create Default Rows - Code - creates 7 day rows
  {
    id: 'create-default-rows',
    name: 'Create Default Rows',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3600, 700],
    parameters: {
      jsCode: `const step = $('Read State Sch Create').first().json.step || '';
const parts = step.split('||');
const masterId = parts[1] || '';
const masterName = parts[2] || '\u041c\u0430\u0441\u0442\u0435\u0440';
const chatId = $('Extract Admin Data').first().json.chatId;
const defaults = [
  { day: 0, start: '10:00', end: '19:00', active: 'TRUE' },
  { day: 1, start: '10:00', end: '19:00', active: 'TRUE' },
  { day: 2, start: '10:00', end: '19:00', active: 'TRUE' },
  { day: 3, start: '10:00', end: '19:00', active: 'TRUE' },
  { day: 4, start: '10:00', end: '19:00', active: 'TRUE' },
  { day: 5, start: '10:00', end: '17:00', active: 'TRUE' },
  { day: 6, start: '10:00', end: '17:00', active: 'FALSE' }
];
return defaults.map(d => ({ json: {
  sch_key: masterId + '_' + d.day,
  master_id: masterId,
  day_of_week: d.day,
  start_time: d.start,
  end_time: d.end,
  break_start: '',
  break_end: '',
  active: d.active,
  chatId, masterId, masterName
}}));`
    }
  },
  // 9. Append Default Sch - GSheets append to Master_Schedules
  {
    id: 'append-default-sch',
    name: 'Append Default Sch',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3600, 900],
    parameters: {
      ...gsBase('Master_Schedules', 'Master_Schedules', 'list'),
      operation: 'append',
      columns: { mappingMode: 'autoMapInputData' },
      options: {}
    },
    credentials: GSHEETS_CRED
  },
  // 10. Format Sch Created - Code - format the just-created schedule
  {
    id: 'format-sch-created',
    name: 'Format Sch Created',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3600, 1100],
    parameters: {
      jsCode: `const createRows = $('Create Default Rows').all();
const chatId = createRows[0].json.chatId;
const masterName = createRows[0].json.masterName;
const dayNames = ['\u041f\u043d', '\u0412\u0442', '\u0421\u0440', '\u0427\u0442', '\u041f\u0442', '\u0421\u0431', '\u0412\u0441'];
const nl = String.fromCharCode(10);
let text = '\u{1F4C5} \u0420\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435: ' + masterName + nl + nl;
for (let day = 0; day <= 6; day++) {
  const row = createRows.find(i => parseInt(i.json.day_of_week) === day);
  if (row) {
    const active = String(row.json.active).toUpperCase() === 'TRUE';
    text += (day+1) + '. ' + dayNames[day] + ' ' + (active ? '\u2705 ' + row.json.start_time + '-' + row.json.end_time : '\u26d4 \u0432\u044b\u0445\u043e\u0434\u043d\u043e\u0439') + nl;
  } else {
    text += (day+1) + '. ' + dayNames[day] + ' \u26d4 \u0432\u044b\u0445\u043e\u0434\u043d\u043e\u0439' + nl;
  }
}
text += nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u043d\u043e\u043c\u0435\u0440 \u2014 \u0432\u043a\u043b/\u0432\u044b\u043a\u043b' + nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 "\u00b32 11:00-20:00" \u2014 \u0438\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u0447\u0430\u0441\u044b';
return [{ json: { text, chatId } }];`
    }
  },
  // 11. Send Sch Created - Telegram
  {
    id: 'send-sch-created',
    name: 'Send Sch Created',
    type: 'n8n-nodes-base.telegram',
    typeVersion: 1.2,
    position: [3600, 1300],
    parameters: {
      chatId: '={{ $json.chatId }}',
      text: '={{ $json.text }}',
      additionalFields: { appendAttribution: false },
      operation: 'sendMessage',
      resource: 'message'
    },
    credentials: ADMIN_TG
  },
  // 12. Is Sch Mst Step - step == "sch_mst"
  {
    id: 'is-sch-mst-step',
    name: 'Is Sch Mst Step',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [3000, 2200],
    parameters: ifParams([
      { id: 'sms1', leftValue: '={{ $json.step }}', rightValue: 'sch_mst', operator: { type: 'string', operation: 'equals' } }
    ])
  },
  // 13. Is Sch Day Step - step startsWith "sch_day"
  {
    id: 'is-sch-day-step',
    name: 'Is Sch Day Step',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [3400, 2200],
    parameters: ifParams([
      { id: 'sds1', leftValue: '={{ $json.step }}', rightValue: 'sch_day', operator: { type: 'string', operation: 'startsWith' } }
    ])
  },
  // 14. Read All Masters Sch - read Masters sheet
  {
    id: 'read-all-masters-sch',
    name: 'Read All Masters Sch',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3000, 2400],
    parameters: { ...gsBase('Masters', 626703212), operation: 'read', options: {} },
    credentials: GSHEETS_CRED
  },
  // 15. Parse Master Sch - extract masterId from text number
  {
    id: 'parse-master-sch',
    name: 'Parse Master Sch',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3000, 2600],
    parameters: {
      jsCode: `const num = parseInt($('Extract Admin Data').first().json.text.trim());
const items = $input.all();
const chatId = $('Extract Admin Data').first().json.chatId;
const idx = isNaN(num) ? 0 : Math.max(0, Math.min(num - 1, items.length - 1));
const master = items[idx].json;
return [{ json: { masterId: String(master.id), masterName: master.name_ru, chatId } }];`
    }
  },
  // 16. Set State Sch Day - step = "sch_day||{masterId}||{masterName}"
  {
    id: 'set-state-sch-day',
    name: 'Set State Sch Day',
    type: 'n8n-nodes-base.dataTable',
    typeVersion: 1.1,
    position: [3000, 2800],
    parameters: {
      operation: 'upsert',
      dataTableId: { __rl: true, value: DT_ID, mode: 'list', cachedResultName: 'booking_state' },
      filters: { conditions: [{ keyName: 'key', keyValue: "={{ 'admin_' + $('Extract Admin Data').first().json.chatId }}" }] },
      columns: {
        mappingMode: 'defineBelow',
        value: {
          key: "={{ 'admin_' + $('Extract Admin Data').first().json.chatId }}",
          step: "={{ 'sch_day||' + $('Parse Master Sch').first().json.masterId + '||' + $('Parse Master Sch').first().json.masterName }}"
        },
        matchingColumns: ['key'],
        schema: [
          { id: 'key', displayName: 'key', defaultMatch: true, type: 'string' },
          { id: 'step', displayName: 'step', type: 'string' }
        ]
      },
      options: {}
    }
  },
  // 17. Read Master Schedule - read Master_Schedules sheet
  {
    id: 'read-master-schedule',
    name: 'Read Master Schedule',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3000, 3000],
    parameters: { ...gsBase('Master_Schedules', 'Master_Schedules', 'list'), operation: 'read', options: {}, alwaysOutputData: true },
    credentials: GSHEETS_CRED
  },
  // 18. Filter Master Sch - filter by masterId
  {
    id: 'filter-master-sch',
    name: 'Filter Master Sch',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3000, 3200],
    parameters: {
      jsCode: `const masterId = $('Parse Master Sch').first().json.masterId;
const filtered = $input.all().filter(i => String(i.json.master_id) === masterId);
if (filtered.length === 0) { return [{ json: { master_id: '' } }]; }
return filtered;`
    }
  },
  // 19. Has Schedule - check if filter result has data
  {
    id: 'has-schedule',
    name: 'Has Schedule',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [3000, 3400],
    parameters: ifParams([
      { id: 'hs2', leftValue: '={{ $json.master_id }}', rightValue: '', operator: { type: 'string', operation: 'notEquals' } }
    ])
  },
  // 20. Format Schedule - Code
  {
    id: 'format-schedule',
    name: 'Format Schedule',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3000, 3600],
    parameters: {
      jsCode: `const items = $input.all();
const chatId = $('Extract Admin Data').first().json.chatId;
const masterName = $('Parse Master Sch').first().json.masterName || '\u041c\u0430\u0441\u0442\u0435\u0440';
const masterId = $('Parse Master Sch').first().json.masterId;
const dayNames = ['\u041f\u043d', '\u0412\u0442', '\u0421\u0440', '\u0427\u0442', '\u041f\u0442', '\u0421\u0431', '\u0412\u0441'];
const nl = String.fromCharCode(10);
let text = '\u{1F4C5} \u0420\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435: ' + masterName + nl + nl;
for (let day = 0; day <= 6; day++) {
  const row = items.find(i => parseInt(i.json.day_of_week) === day);
  if (row) {
    const active = String(row.json.active).toUpperCase() === 'TRUE';
    text += (day+1) + '. ' + dayNames[day] + ' ' + (active ? '\u2705 ' + row.json.start_time + '-' + row.json.end_time : '\u26d4 \u0432\u044b\u0445\u043e\u0434\u043d\u043e\u0439') + nl;
  } else {
    text += (day+1) + '. ' + dayNames[day] + ' \u26d4 \u0432\u044b\u0445\u043e\u0434\u043d\u043e\u0439' + nl;
  }
}
text += nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u043d\u043e\u043c\u0435\u0440 \u2014 \u0432\u043a\u043b/\u0432\u044b\u043a\u043b' + nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 "\u00b32 11:00-20:00" \u2014 \u0438\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u0447\u0430\u0441\u044b';
return [{ json: { text, chatId, masterId, masterName } }];`
    }
  },
  // 21. Send Schedule - Telegram
  {
    id: 'send-schedule',
    name: 'Send Schedule',
    type: 'n8n-nodes-base.telegram',
    typeVersion: 1.2,
    position: [3000, 3800],
    parameters: {
      chatId: '={{ $json.chatId }}',
      text: '={{ $json.text }}',
      additionalFields: { appendAttribution: false },
      operation: 'sendMessage',
      resource: 'message'
    },
    credentials: ADMIN_TG
  },
  // 22. No Schedule Msg - Telegram with create button
  {
    id: 'no-schedule-msg',
    name: 'No Schedule Msg',
    type: 'n8n-nodes-base.telegram',
    typeVersion: 1.2,
    position: [3400, 3600],
    parameters: {
      chatId: "={{ $('Extract Admin Data').first().json.chatId }}",
      text: "\u{1F4C5} \u0420\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435 \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e.\n\u0421\u043e\u0437\u0434\u0430\u0442\u044c \u0441\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u043e\u0435?",
      replyMarkup: 'inlineKeyboard',
      inlineKeyboard: {
        rows: [
          { row: { buttons: [
            { text: '\u2795 \u0421\u043e\u0437\u0434\u0430\u0442\u044c', additionalFields: { callback_data: 'create_schedule' } },
            { text: '\u2b05\ufe0f \u041d\u0430\u0437\u0430\u0434', additionalFields: { callback_data: 'owner_schedule' } }
          ] } }
        ]
      },
      additionalFields: { appendAttribution: false },
      operation: 'sendMessage',
      resource: 'message'
    },
    credentials: ADMIN_TG
  },
  // 23. Parse Day Cmd - Code - parse "3" or "3 11:00-20:00"
  {
    id: 'parse-day-cmd',
    name: 'Parse Day Cmd',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3400, 2400],
    parameters: {
      jsCode: `const rawText = $('Extract Admin Data').first().json.text.trim();
const step = $('Read Admin State').first().json.step || '';
const parts = step.split('||');
const masterId = parts[1] || '';
const masterName = parts[2] || '\u041c\u0430\u0441\u0442\u0435\u0440';
const chatId = $('Extract Admin Data').first().json.chatId;
const tokens = rawText.split(' ');
const dayNum = parseInt(tokens[0]);
const timeRange = tokens[1] || null;
const dayIndex = dayNum - 1;
const result = { chatId, masterId, masterName, dayIndex, dayNum };
if (timeRange && timeRange.includes('-')) {
  const timeParts = timeRange.split('-');
  result.newStartTime = timeParts[0];
  result.newEndTime = timeParts[1];
  result.changeType = 'hours';
} else {
  result.changeType = 'toggle';
}
return [{ json: result }];`
    }
  },
  // 24. Read Sch For Edit - read Master_Schedules
  {
    id: 'read-sch-for-edit',
    name: 'Read Sch For Edit',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3400, 2600],
    parameters: { ...gsBase('Master_Schedules', 'Master_Schedules', 'list'), operation: 'read', options: {}, alwaysOutputData: true },
    credentials: GSHEETS_CRED
  },
  // 25. Filter Sch For Edit - Code
  {
    id: 'filter-sch-for-edit',
    name: 'Filter Sch For Edit',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3400, 2800],
    parameters: {
      jsCode: `const masterId = $('Parse Day Cmd').first().json.masterId;
const filtered = $input.all().filter(i => String(i.json.master_id) === masterId);
if (filtered.length === 0) { return [{ json: { master_id: '', sch_key: '', active: 'FALSE', start_time: '10:00', end_time: '19:00', day_of_week: 0 } }]; }
return filtered;`
    }
  },
  // 26. Apply Day Change - Code - toggle or change hours
  {
    id: 'apply-day-change',
    name: 'Apply Day Change',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3400, 3000],
    parameters: {
      jsCode: `const cmd = $('Parse Day Cmd').first().json;
const items = $input.all();
const target = items.find(i => parseInt(i.json.day_of_week) === cmd.dayIndex);
if (!target || !target.json.master_id) {
  return [{ json: { sch_key: cmd.masterId + '_' + cmd.dayIndex, active: 'TRUE', start_time: '10:00', end_time: '19:00', masterId: cmd.masterId, masterName: cmd.masterName, chatId: cmd.chatId } }];
}
const schKey = String(target.json.sch_key || (cmd.masterId + '_' + cmd.dayIndex));
let newActive = target.json.active;
let newStart = target.json.start_time;
let newEnd = target.json.end_time;
if (cmd.changeType === 'toggle') {
  newActive = (String(target.json.active).toUpperCase() === 'TRUE') ? 'FALSE' : 'TRUE';
} else {
  newStart = cmd.newStartTime;
  newEnd = cmd.newEndTime;
  newActive = 'TRUE';
}
return [{ json: { sch_key: schKey, active: newActive, start_time: newStart, end_time: newEnd, masterId: cmd.masterId, masterName: cmd.masterName, chatId: cmd.chatId } }];`
    }
  },
  // 27. Update Sch Row - GSheets update by sch_key
  {
    id: 'update-sch-row',
    name: 'Update Sch Row',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3400, 3200],
    parameters: {
      ...gsBase('Master_Schedules', 'Master_Schedules', 'list'),
      operation: 'update',
      columns: {
        mappingMode: 'defineBelow',
        value: {
          sch_key: '={{ $json.sch_key }}',
          active: '={{ $json.active }}',
          start_time: '={{ $json.start_time }}',
          end_time: '={{ $json.end_time }}'
        },
        matchingColumns: ['sch_key'],
        schema: [
          { id: 'sch_key', displayName: 'sch_key', defaultMatch: true, type: 'string' },
          { id: 'active', displayName: 'active', type: 'string' },
          { id: 'start_time', displayName: 'start_time', type: 'string' },
          { id: 'end_time', displayName: 'end_time', type: 'string' }
        ]
      },
      options: {}
    },
    credentials: GSHEETS_CRED
  },
  // 28. Read Sch Refresh - re-read after update
  {
    id: 'read-sch-refresh',
    name: 'Read Sch Refresh',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [3400, 3400],
    parameters: { ...gsBase('Master_Schedules', 'Master_Schedules', 'list'), operation: 'read', options: {} },
    credentials: GSHEETS_CRED
  },
  // 29. Filter Sch Refresh - filter by masterId from Apply Day Change
  {
    id: 'filter-sch-refresh',
    name: 'Filter Sch Refresh',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3400, 3600],
    parameters: {
      jsCode: `const masterId = $('Apply Day Change').first().json.masterId;
const filtered = $input.all().filter(i => String(i.json.master_id) === masterId);
if (filtered.length === 0) { return [{ json: { master_id: '' } }]; }
return filtered;`
    }
  },
  // 30. Format Sch Refresh - format updated schedule
  {
    id: 'format-sch-refresh',
    name: 'Format Sch Refresh',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [3400, 3800],
    parameters: {
      jsCode: `const items = $input.all();
const applyData = $('Apply Day Change').first().json;
const chatId = applyData.chatId;
const masterName = applyData.masterName || '\u041c\u0430\u0441\u0442\u0435\u0440';
const masterId = applyData.masterId;
const dayNames = ['\u041f\u043d', '\u0412\u0442', '\u0421\u0440', '\u0427\u0442', '\u041f\u0442', '\u0421\u0431', '\u0412\u0441'];
const nl = String.fromCharCode(10);
let text = '\u2705 \u0418\u0437\u043c\u0435\u043d\u0435\u043d\u043e!' + nl + nl + '\u{1F4C5} \u0420\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435: ' + masterName + nl + nl;
for (let day = 0; day <= 6; day++) {
  const row = items.find(i => parseInt(i.json.day_of_week) === day);
  if (row) {
    const active = String(row.json.active).toUpperCase() === 'TRUE';
    text += (day+1) + '. ' + dayNames[day] + ' ' + (active ? '\u2705 ' + row.json.start_time + '-' + row.json.end_time : '\u26d4 \u0432\u044b\u0445\u043e\u0434\u043d\u043e\u0439') + nl;
  } else {
    text += (day+1) + '. ' + dayNames[day] + ' \u26d4 \u0432\u044b\u0445\u043e\u0434\u043d\u043e\u0439' + nl;
  }
}
text += nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 \u043d\u043e\u043c\u0435\u0440 \u2014 \u0432\u043a\u043b/\u0432\u044b\u043a\u043b' + nl + '\u041d\u0430\u043f\u0438\u0448\u0438\u0442\u0435 "\u00b32 11:00-20:00" \u2014 \u0438\u0437\u043c\u0435\u043d\u0438\u0442\u044c \u0447\u0430\u0441\u044b';
return [{ json: { text, chatId } }];`
    }
  },
  // 31. Send Sch Refresh - Telegram
  {
    id: 'send-sch-refresh',
    name: 'Send Sch Refresh',
    type: 'n8n-nodes-base.telegram',
    typeVersion: 1.2,
    position: [3400, 4000],
    parameters: {
      chatId: '={{ $json.chatId }}',
      text: '={{ $json.text }}',
      additionalFields: { appendAttribution: false },
      operation: 'sendMessage',
      resource: 'message'
    },
    credentials: ADMIN_TG
  }
];

// --- Load current workflow ---
console.log('Reading current workflow...');
const wfData = require('fs').readFileSync(
  'C:/Users/Dell/.claude/projects/c--Users-Dell-Documents-Projects-n8n-claude-agents/7eebe3b7-e958-4105-a0a5-a42bac46f787/tool-results/mcp-n8n-mcp-n8n_get_workflow-1772307056515.txt',
  'utf8'
);
const wfArr = JSON.parse(wfData);
const wf = JSON.parse(wfArr[0].text);
const nodes = JSON.parse(JSON.stringify(wf.data.nodes));
const connections = JSON.parse(JSON.stringify(wf.data.connections));

// --- Update Owner Mgmt Menu: add Расписание button ---
const om = nodes.find(n => n.name === 'Owner Mgmt Menu');
om.parameters.inlineKeyboard.rows.splice(1, 0, {
  row: {
    buttons: [{ text: '\u{1F4C5} \u0420\u0430\u0441\u043f\u0438\u0441\u0430\u043d\u0438\u0435', additionalFields: { callback_data: 'owner_schedule' } }]
  }
});

// --- Add new nodes ---
nodes.push(...newNodes);

// --- Helper to add connection ---
function addConn(src, tgt, srcIdx, tgtIdx) {
  srcIdx = srcIdx || 0; tgtIdx = tgtIdx || 0;
  if (!connections[src]) connections[src] = { main: [] };
  while (connections[src].main.length <= srcIdx) connections[src].main.push([]);
  connections[src].main[srcIdx].push({ node: tgt, type: 'main', index: tgtIdx });
}

// --- Add new connections ---
// Extract Admin Data fan-out
addConn('Extract Admin Data', 'Is Owner Schedule');
addConn('Extract Admin Data', 'Is Sch Create');

// Is Owner Schedule [TRUE=0] → Set State Sch Mst
addConn('Is Owner Schedule', 'Set State Sch Mst', 0);
// Set State Sch Mst → Read Masters Sch → Format Masters Sch → Send Masters Sch
addConn('Set State Sch Mst', 'Read Masters Sch');
addConn('Read Masters Sch', 'Format Masters Sch');
addConn('Format Masters Sch', 'Send Masters Sch');

// Is Sch Create [TRUE=0] → Read State Sch Create
addConn('Is Sch Create', 'Read State Sch Create', 0);
// → Create Default Rows → Append Default Sch → Format Sch Created → Send Sch Created
addConn('Read State Sch Create', 'Create Default Rows');
addConn('Create Default Rows', 'Append Default Sch');
addConn('Append Default Sch', 'Format Sch Created');
addConn('Format Sch Created', 'Send Sch Created');

// Has Admin State? [TRUE=0] fan-out → Is Sch Mst Step, Is Sch Day Step
addConn('Has Admin State?', 'Is Sch Mst Step', 0);
addConn('Has Admin State?', 'Is Sch Day Step', 0);

// Is Sch Mst Step [TRUE=0] → Read All Masters Sch
addConn('Is Sch Mst Step', 'Read All Masters Sch', 0);
// → Parse Master Sch → Set State Sch Day → Read Master Schedule → Filter Master Sch → Has Schedule
addConn('Read All Masters Sch', 'Parse Master Sch');
addConn('Parse Master Sch', 'Set State Sch Day');
addConn('Set State Sch Day', 'Read Master Schedule');
addConn('Read Master Schedule', 'Filter Master Sch');
addConn('Filter Master Sch', 'Has Schedule');

// Has Schedule [TRUE=0] → Format Schedule → Send Schedule
addConn('Has Schedule', 'Format Schedule', 0);
addConn('Format Schedule', 'Send Schedule');
// Has Schedule [FALSE=1] → No Schedule Msg
addConn('Has Schedule', 'No Schedule Msg', 1);

// Is Sch Day Step [TRUE=0] → Parse Day Cmd
addConn('Is Sch Day Step', 'Parse Day Cmd', 0);
// → Read Sch For Edit → Filter Sch For Edit → Apply Day Change → Update Sch Row
addConn('Parse Day Cmd', 'Read Sch For Edit');
addConn('Read Sch For Edit', 'Filter Sch For Edit');
addConn('Filter Sch For Edit', 'Apply Day Change');
addConn('Apply Day Change', 'Update Sch Row');
// → Read Sch Refresh → Filter Sch Refresh → Format Sch Refresh → Send Sch Refresh
addConn('Update Sch Row', 'Read Sch Refresh');
addConn('Read Sch Refresh', 'Filter Sch Refresh');
addConn('Filter Sch Refresh', 'Format Sch Refresh');
addConn('Format Sch Refresh', 'Send Sch Refresh');

// --- Build final workflow ---
const updatedWf = {
  name: wf.data.name,
  nodes: nodes,
  connections: connections,
  settings: wf.data.settings || {}
};

console.log('Total nodes:', nodes.length);
console.log('Total connection sources:', Object.keys(connections).length);

// --- Save to temp file ---
const outputPath = 'C:/Users/Dell/Documents/Projects/n8n-claude-agents/scripts/schedule_wf_update.json';
fs.writeFileSync(outputPath, JSON.stringify(updatedWf, null, 2));
console.log('Saved to:', outputPath);
console.log('File size:', fs.statSync(outputPath).size, 'bytes');
