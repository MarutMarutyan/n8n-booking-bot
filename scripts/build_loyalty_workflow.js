const fs = require('fs');
const { execSync } = require('child_process');

// Read current workflow from the tool result file
const raw = fs.readFileSync('C:/Users/Dell/.claude/projects/c--Users-Dell-Documents-Projects-n8n-claude-agents/7eebe3b7-e958-4105-a0a5-a42bac46f787/tool-results/mcp-n8n-mcp-n8n_get_workflow-1772347458016.txt', 'utf8');
const arr = JSON.parse(raw);
const wf = JSON.parse(arr[0].text).data;

// ─── 4 new loyalty nodes ───────────────────────────────────────────────
const newNodes = [
  {
    id: 'count-client-bookings',
    name: 'Count Client Bookings',
    type: 'n8n-nodes-base.googleSheets',
    typeVersion: 4.5,
    position: [1440, -96],
    alwaysOutputData: true,
    parameters: {
      authentication: 'serviceAccount',
      documentId: { __rl: true, value: '1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo', mode: 'id' },
      sheetName: {
        __rl: true,
        value: 515595823,
        mode: 'list',
        cachedResultName: 'Bookings',
        cachedResultUrl: 'https://docs.google.com/spreadsheets/d/1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo/edit#gid=515595823'
      },
      filtersUI: {
        values: [
          {
            lookupColumn: 'chat_id',
            lookupValue: "={{ $('Append to Google Sheets').first().json.chat_id }}"
          }
        ]
      },
      options: {}
    },
    credentials: {
      googleApi: { id: 'ypGtvl5d70V4d3k3', name: 'Google Service Account account' }
    }
  },
  {
    id: 'calc-loyalty',
    name: 'Calc Loyalty',
    type: 'n8n-nodes-base.code',
    typeVersion: 2,
    position: [1660, -96],
    parameters: {
      jsCode: `const chatId = $('Append to Google Sheets').first().json.chat_id;
const count = $input.all().filter(i => i.json.chat_id).length;
let msg = '';
if (count === 1) {
  msg = '🌸 Добро пожаловать! Это ваш первый визит к нам. Мы рады видеть вас!';
} else if (count >= 2 && count <= 4) {
  const left = 5 - count;
  msg = \`✨ Вы посетили нас уже \${count} \${count===1?'раз':'раза'}. До скидки 10% осталось всего \${left} \${left===1?'визит':'визита'}!\`;
} else if (count === 5) {
  msg = '🎉 Поздравляем! Вы наш постоянный клиент! Скидка 10% активирована на следующий визит. Спасибо за доверие!';
} else if (count === 10) {
  msg = '👑 Вы наш VIP-клиент! Персональная скидка 15% на все услуги. Мы ценим вас!';
}
return [{ json: { msg, chatId: String(chatId), count } }];`
    }
  },
  {
    id: 'has-loyalty-msg',
    name: 'Has Loyalty Msg',
    type: 'n8n-nodes-base.if',
    typeVersion: 2,
    position: [1880, -96],
    parameters: {
      conditions: {
        options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
        conditions: [
          {
            id: 'loyalty-cond-1',
            leftValue: '={{ $json.msg }}',
            rightValue: '',
            operator: { type: 'string', operation: 'notEmpty' }
          }
        ],
        combinator: 'and'
      }
    }
  },
  {
    id: 'send-loyalty-msg',
    name: 'Send Loyalty Msg',
    type: 'n8n-nodes-base.telegram',
    typeVersion: 1.2,
    position: [2100, -96],
    parameters: {
      resource: 'message',
      operation: 'sendMessage',
      chatId: '={{ $json.chatId }}',
      text: '={{ $json.msg }}',
      additionalFields: {}
    },
    credentials: {
      telegramApi: { id: 'eEhbt5z6091P66ku', name: 'Telegram account' }
    }
  }
];

// Add new nodes to workflow
wf.nodes = [...wf.nodes, ...newNodes];

// ─── Add connections ───────────────────────────────────────────────────
// Fan-out: Append to Google Sheets → Count Client Bookings (second connection)
if (!wf.connections['Append to Google Sheets']) {
  wf.connections['Append to Google Sheets'] = { main: [[]] };
}
// Already has: Append to Google Sheets → Send Admin Notification on output 0
// Add second target on same output 0
wf.connections['Append to Google Sheets'].main[0].push({
  node: 'Count Client Bookings',
  type: 'main',
  index: 0
});

// Chain loyalty nodes
wf.connections['Count Client Bookings'] = { main: [[{ node: 'Calc Loyalty', type: 'main', index: 0 }]] };
wf.connections['Calc Loyalty'] = { main: [[{ node: 'Has Loyalty Msg', type: 'main', index: 0 }]] };
wf.connections['Has Loyalty Msg'] = { main: [
  [{ node: 'Send Loyalty Msg', type: 'main', index: 0 }], // TRUE branch
  [] // FALSE branch — terminal (no downstream)
]};

// ─── Strip extra top-level properties not accepted by PUT ──────────────
const payload = {
  name: wf.name,
  nodes: wf.nodes,
  connections: wf.connections,
  settings: wf.settings || {},
  staticData: wf.staticData || null
};

// ─── Save and push ─────────────────────────────────────────────────────
const outPath = 'C:/Users/Dell/Documents/Projects/n8n-claude-agents/scripts/loyalty_wf_update.json';
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));
console.log('Saved to', outPath);
console.log('Nodes count:', wf.nodes.length);
console.log('Connections keys:', Object.keys(wf.connections).length);

// Push to n8n
const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const WF_ID = 'NTgVO4vV6IPFOobH';
const BASE_URL = 'http://45.76.88.118:5678';

try {
  const result = execSync(
    `curl -s -X PUT "${BASE_URL}/api/v1/workflows/${WF_ID}" ` +
    `-H "X-N8N-API-KEY: ${API_KEY}" ` +
    `-H "Content-Type: application/json" ` +
    `-d @"${outPath.replace(/\//g, '/')}"`,
    { maxBuffer: 50 * 1024 * 1024 }
  );
  const resp = JSON.parse(result.toString());
  if (resp.id) {
    console.log('✅ Workflow updated! ID:', resp.id, '| Nodes:', resp.nodes?.length);
  } else {
    console.log('❌ Error:', JSON.stringify(resp).substring(0, 500));
  }
} catch (e) {
  console.error('curl error:', e.message);
}
