#!/usr/bin/env node
/**
 * Creates booking_provisioning_v1 workflow in n8n.
 * This workflow automates deploying a new client's booking bot:
 * - Creates Telegram credentials for client bot and admin bot
 * - Duplicates 3 template workflows with client-specific settings
 * - Activates all workflows
 * - Saves client to registry
 */

const N8N_BASE_URL = 'http://45.76.88.118:5678';
const N8N_API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0NDFmZmQwMi02ODRmLTQzNDAtYjdkOS03MjU4YmFjZjMxNzAiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzY5ODkyMzI1fQ.7DAIj2rfQ-x-GUaiFIxbxvs3B0xbfW3oj9n72tli7P0';
const SELLER_CHAT_ID = '5328313377'; // Your Telegram ID

// Template workflow IDs
const TEMPLATE_TG_ID = 'uj2f8C-ic5uRw-j3ICCeN';
const TEMPLATE_CORE_ID = 'NTgVO4vV6IPFOobH';
const TEMPLATE_ADMIN_ID = 'IP8CZIXQeB9ow5hJ';

// Template credential IDs to replace
const TEMPLATE_CLIENT_CRED = 'eEhbt5z6091P66ku';
const TEMPLATE_ADMIN_CRED = 'mMq3S8NuUQwrKfEf';
const TEMPLATE_SHEET_ID = '1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo';
const TEMPLATE_ADMIN_CHAT_ID = '5328313377';

// Seller's admin TG credential (for sending summary notification)
const SELLER_ADMIN_CRED = 'mMq3S8NuUQwrKfEf';

const PROVISION_API_KEY = 'sk-booking-salon-2026-secret'; // reuse existing API key

// --- Code node logic (as strings, will be embedded in workflow JSON) ---

const patchTgCode = `
const config = $('prov-extract-001').first().json;
const tg = $('prov-fetch-tg-001').first().json;
const clientCredId = $('prov-cred-client-001').first().json.id;
const adminCredId = $('prov-cred-admin-001').first().json.id;
const slug = config.client_slug;
const sheetId = config.sheet_id;

let s = JSON.stringify(tg);
// Replace credential IDs
s = s.split('"${TEMPLATE_CLIENT_CRED}"').join('"' + clientCredId + '"');
s = s.split('"${TEMPLATE_ADMIN_CRED}"').join('"' + adminCredId + '"');
// Replace sheet ID
s = s.split('${TEMPLATE_SHEET_ID}').join(sheetId);
// Replace webhook API call URLs (localhost:5678/webhook/booking/ → /booking/{slug}/)
s = s.split('webhook/booking/').join('webhook/booking/' + slug + '/');
// Replace DataTable key prefix in keyValue expressions
s = s.split("'chat_'").join("'" + slug + "_chat_'");
// Remove workflow ID to get a fresh workflow on create
const patched = JSON.parse(s);
delete patched.id;
delete patched.versionId;
delete patched.meta;
delete patched.tags;
patched.name = 'booking_telegram - ' + config.client_name;
patched.active = false; // activate separately
return [{json: {name: patched.name, nodes: patched.nodes, connections: patched.connections, settings: patched.settings || {}, staticData: patched.staticData || null}}];
`.replace(/\${TEMPLATE_CLIENT_CRED}/g, TEMPLATE_CLIENT_CRED)
 .replace(/\${TEMPLATE_ADMIN_CRED}/g, TEMPLATE_ADMIN_CRED)
 .replace(/\${TEMPLATE_SHEET_ID}/g, TEMPLATE_SHEET_ID);

const patchCoreCode = `
const config = $('prov-extract-001').first().json;
const core = $('prov-fetch-core-001').first().json;
const clientCredId = $('prov-cred-client-001').first().json.id;
const adminCredId = $('prov-cred-admin-001').first().json.id;
const slug = config.client_slug;
const sheetId = config.sheet_id;
const adminChatId = config.admin_chat_id;

let s = JSON.stringify(core);
s = s.split('"${TEMPLATE_CLIENT_CRED}"').join('"' + clientCredId + '"');
s = s.split('"${TEMPLATE_ADMIN_CRED}"').join('"' + adminCredId + '"');
s = s.split('${TEMPLATE_SHEET_ID}').join(sheetId);
// Replace webhook paths in core webhooks
['create','list','services','masters','check-availability','cancel'].forEach(p => {
  s = s.split('"booking/' + p + '"').join('"booking/' + slug + '/' + p + '"');
});
// Replace admin chat ID for new booking notifications
s = s.split('"${TEMPLATE_ADMIN_CHAT_ID}"').join('"' + adminChatId + '"');
const patched = JSON.parse(s);
delete patched.id;
delete patched.versionId;
delete patched.meta;
delete patched.tags;
patched.name = 'booking_core - ' + config.client_name;
patched.active = false;
return [{json: {name: patched.name, nodes: patched.nodes, connections: patched.connections, settings: patched.settings || {}, staticData: patched.staticData || null}}];
`.replace(/\${TEMPLATE_CLIENT_CRED}/g, TEMPLATE_CLIENT_CRED)
 .replace(/\${TEMPLATE_ADMIN_CRED}/g, TEMPLATE_ADMIN_CRED)
 .replace(/\${TEMPLATE_SHEET_ID}/g, TEMPLATE_SHEET_ID)
 .replace(/\${TEMPLATE_ADMIN_CHAT_ID}/g, TEMPLATE_ADMIN_CHAT_ID);

const patchAdminCode = `
const config = $('prov-extract-001').first().json;
const admin = $('prov-fetch-admin-001').first().json;
const clientCredId = $('prov-cred-client-001').first().json.id;
const adminCredId = $('prov-cred-admin-001').first().json.id;
const slug = config.client_slug;
const sheetId = config.sheet_id;

let s = JSON.stringify(admin);
s = s.split('"${TEMPLATE_CLIENT_CRED}"').join('"' + clientCredId + '"');
s = s.split('"${TEMPLATE_ADMIN_CRED}"').join('"' + adminCredId + '"');
s = s.split('${TEMPLATE_SHEET_ID}').join(sheetId);
// Replace booking list URLs
s = s.split('webhook/booking/list').join('webhook/booking/' + slug + '/list');
const patched = JSON.parse(s);
delete patched.id;
delete patched.versionId;
delete patched.meta;
delete patched.tags;
patched.name = 'booking_admin - ' + config.client_name;
patched.active = false;
return [{json: {name: patched.name, nodes: patched.nodes, connections: patched.connections, settings: patched.settings || {}, staticData: patched.staticData || null}}];
`.replace(/\${TEMPLATE_CLIENT_CRED}/g, TEMPLATE_CLIENT_CRED)
 .replace(/\${TEMPLATE_ADMIN_CRED}/g, TEMPLATE_ADMIN_CRED)
 .replace(/\${TEMPLATE_SHEET_ID}/g, TEMPLATE_SHEET_ID);

const buildSummaryCode = `
const tgWf = $('prov-create-tg-001').first().json;
const coreWf = $('prov-create-core-001').first().json;
const adminWf = $('prov-create-admin-001').first().json;
const config = $('prov-extract-001').first().json;
const summary = \`
*Новый клиент задеплоен: ${config.client_name}*

*Workflow IDs:*
TG Bot: \${tgWf.id}
Core API: \${coreWf.id}
Admin Bot: \${adminWf.id}

*Slug:* \${config.client_slug}
*Sheet ID:* \${config.sheet_id}
*Admin Chat:* \${config.admin_chat_id}

*Статус:* Все активированы
\`.trim();
return [{json: {summary, tgId: tgWf.id, coreId: coreWf.id, adminId: adminWf.id, config}}];
`;

// ---- Build workflow JSON ----

const workflow = {
  name: 'booking_provisioning_v1',
  active: false, // activate after testing
  nodes: [
    // 1. Webhook trigger
    {
      id: 'prov-webhook-001',
      name: 'Provisioning Webhook',
      type: 'n8n-nodes-base.webhook',
      typeVersion: 2,
      position: [0, 0],
      parameters: {
        httpMethod: 'POST',
        path: 'provisioning/new-client',
        responseMode: 'responseNode',
        options: {}
      }
    },
    // 2. Auth check
    {
      id: 'prov-auth-001',
      name: 'Check Auth',
      type: 'n8n-nodes-base.if',
      typeVersion: 2.2,
      position: [220, 0],
      parameters: {
        conditions: {
          options: { version: 2, leftValue: '', caseSensitive: false, typeValidation: 'loose' },
          combinator: 'and',
          conditions: [{
            id: 'auth-cond-001',
            leftValue: '={{ $json.headers["x-api-key"] }}',
            rightValue: PROVISION_API_KEY,
            operator: { type: 'string', operation: 'equals' }
          }]
        }
      }
    },
    // 3. Respond unauthorized
    {
      id: 'prov-unauth-001',
      name: 'Respond Unauthorized',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.1,
      position: [440, 160],
      parameters: {
        respondWith: 'json',
        responseBody: '{"error":"Unauthorized"}',
        options: { responseCode: 401 }
      }
    },
    // 4. Extract config
    {
      id: 'prov-extract-001',
      name: 'prov-extract-001',
      type: 'n8n-nodes-base.set',
      typeVersion: 3.4,
      position: [440, 0],
      parameters: {
        mode: 'manual',
        includeOtherFields: false,
        fields: {
          values: [
            { name: 'client_name', type: 'string', stringValue: '={{ $json.body.client_name }}' },
            { name: 'client_slug', type: 'string', stringValue: '={{ $json.body.client_slug }}' },
            { name: 'client_bot_token', type: 'string', stringValue: '={{ $json.body.client_bot_token }}' },
            { name: 'admin_bot_token', type: 'string', stringValue: '={{ $json.body.admin_bot_token }}' },
            { name: 'admin_chat_id', type: 'string', stringValue: '={{ $json.body.admin_chat_id }}' },
            { name: 'sheet_id', type: 'string', stringValue: `={{ $json.body.sheet_id || '${TEMPLATE_SHEET_ID}' }}` }
          ]
        }
      }
    },
    // 5. Validate required fields
    {
      id: 'prov-validate-001',
      name: 'Validate Input',
      type: 'n8n-nodes-base.if',
      typeVersion: 2.2,
      position: [660, 0],
      parameters: {
        conditions: {
          options: { version: 2, leftValue: '', caseSensitive: false, typeValidation: 'loose' },
          combinator: 'and',
          conditions: [
            {
              id: 'val-cond-001',
              leftValue: '={{ $json.client_slug }}',
              rightValue: '',
              operator: { type: 'string', operation: 'notEmpty' }
            },
            {
              id: 'val-cond-002',
              leftValue: '={{ $json.client_bot_token }}',
              rightValue: '',
              operator: { type: 'string', operation: 'notEmpty' }
            },
            {
              id: 'val-cond-003',
              leftValue: '={{ $json.admin_bot_token }}',
              rightValue: '',
              operator: { type: 'string', operation: 'notEmpty' }
            },
            {
              id: 'val-cond-004',
              leftValue: '={{ $json.admin_chat_id }}',
              rightValue: '',
              operator: { type: 'string', operation: 'notEmpty' }
            }
          ]
        }
      }
    },
    // 6. Bad request response
    {
      id: 'prov-badreq-001',
      name: 'Respond Bad Request',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.1,
      position: [880, 160],
      parameters: {
        respondWith: 'json',
        responseBody: '{"error":"Missing required fields: client_slug, client_bot_token, admin_bot_token, admin_chat_id"}',
        options: { responseCode: 400 }
      }
    },
    // 7. Create client Telegram credential
    {
      id: 'prov-cred-client-001',
      name: 'prov-cred-client-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [880, 0],
      parameters: {
        method: 'POST',
        url: `${N8N_BASE_URL}/api/v1/credentials`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: "={{ JSON.stringify({name: $('prov-extract-001').first().json.client_name + ' - Client Bot', type: 'telegramApi', data: {accessToken: $('prov-extract-001').first().json.client_bot_token}}) }}",
        options: {}
      }
    },
    // 8. Create admin Telegram credential
    {
      id: 'prov-cred-admin-001',
      name: 'prov-cred-admin-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [1100, 0],
      parameters: {
        method: 'POST',
        url: `${N8N_BASE_URL}/api/v1/credentials`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: "={{ JSON.stringify({name: $('prov-extract-001').first().json.client_name + ' - Admin Bot', type: 'telegramApi', data: {accessToken: $('prov-extract-001').first().json.admin_bot_token}}) }}",
        options: {}
      }
    },
    // 9. Fetch TG template workflow
    {
      id: 'prov-fetch-tg-001',
      name: 'prov-fetch-tg-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [1320, 0],
      parameters: {
        method: 'GET',
        url: `${N8N_BASE_URL}/api/v1/workflows/${TEMPLATE_TG_ID}`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        options: {}
      }
    },
    // 10. Patch TG workflow
    {
      id: 'prov-patch-tg-001',
      name: 'Patch TG Workflow',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1540, 0],
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: patchTgCode
      }
    },
    // 11. Create TG workflow
    {
      id: 'prov-create-tg-001',
      name: 'prov-create-tg-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [1760, 0],
      parameters: {
        method: 'POST',
        url: `${N8N_BASE_URL}/api/v1/workflows`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: '={{ JSON.stringify($json) }}',
        options: {}
      }
    },
    // 12. Fetch Core template
    {
      id: 'prov-fetch-core-001',
      name: 'prov-fetch-core-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [1980, 0],
      parameters: {
        method: 'GET',
        url: `${N8N_BASE_URL}/api/v1/workflows/${TEMPLATE_CORE_ID}`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        options: {}
      }
    },
    // 13. Patch Core workflow
    {
      id: 'prov-patch-core-001',
      name: 'Patch Core Workflow',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [2200, 0],
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: patchCoreCode
      }
    },
    // 14. Create Core workflow
    {
      id: 'prov-create-core-001',
      name: 'prov-create-core-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [2420, 0],
      parameters: {
        method: 'POST',
        url: `${N8N_BASE_URL}/api/v1/workflows`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: '={{ JSON.stringify($json) }}',
        options: {}
      }
    },
    // 15. Fetch Admin template
    {
      id: 'prov-fetch-admin-001',
      name: 'prov-fetch-admin-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [2640, 0],
      parameters: {
        method: 'GET',
        url: `${N8N_BASE_URL}/api/v1/workflows/${TEMPLATE_ADMIN_ID}`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        options: {}
      }
    },
    // 16. Patch Admin workflow
    {
      id: 'prov-patch-admin-001',
      name: 'Patch Admin Workflow',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [2860, 0],
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: patchAdminCode
      }
    },
    // 17. Create Admin workflow
    {
      id: 'prov-create-admin-001',
      name: 'prov-create-admin-001',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [3080, 0],
      parameters: {
        method: 'POST',
        url: `${N8N_BASE_URL}/api/v1/workflows`,
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: '={{ JSON.stringify($json) }}',
        options: {}
      }
    },
    // 18. Activate TG workflow
    {
      id: 'prov-activate-tg-001',
      name: 'Activate TG Workflow',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [3300, 0],
      parameters: {
        method: 'POST',
        url: "={{ '" + N8N_BASE_URL + "/api/v1/workflows/' + $('prov-create-tg-001').first().json.id + '/activate' }}",
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        options: {}
      }
    },
    // 19. Activate Core workflow
    {
      id: 'prov-activate-core-001',
      name: 'Activate Core Workflow',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [3520, 0],
      parameters: {
        method: 'POST',
        url: "={{ '" + N8N_BASE_URL + "/api/v1/workflows/' + $('prov-create-core-001').first().json.id + '/activate' }}",
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        options: {}
      }
    },
    // 20. Activate Admin workflow
    {
      id: 'prov-activate-admin-001',
      name: 'Activate Admin Workflow',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [3740, 0],
      parameters: {
        method: 'POST',
        url: "={{ '" + N8N_BASE_URL + "/api/v1/workflows/' + $('prov-create-admin-001').first().json.id + '/activate' }}",
        sendHeaders: true,
        headerParameters: {
          parameters: [{ name: 'X-N8N-API-KEY', value: N8N_API_KEY }]
        },
        options: {}
      }
    },
    // 21. Build summary
    {
      id: 'prov-build-summary-001',
      name: 'Build Summary',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [3960, 0],
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: buildSummaryCode
      }
    },
    // 22. Notify seller via Telegram
    {
      id: 'prov-notify-seller-001',
      name: 'Notify Seller',
      type: 'n8n-nodes-base.telegram',
      typeVersion: 1.2,
      position: [4180, 0],
      credentials: {
        telegramApi: { id: SELLER_ADMIN_CRED, name: 'Ai automation studi Admin_bot' }
      },
      parameters: {
        resource: 'message',
        operation: 'sendMessage',
        chatId: SELLER_CHAT_ID,
        text: '={{ $json.summary }}',
        additionalFields: { parse_mode: 'Markdown' }
      },
      onError: 'continueRegularOutput'
    },
    // 23. Respond success
    {
      id: 'prov-respond-001',
      name: 'Respond Success',
      type: 'n8n-nodes-base.respondToWebhook',
      typeVersion: 1.1,
      position: [4400, 0],
      parameters: {
        respondWith: 'json',
        responseBody: "={{ JSON.stringify({success: true, client: $('prov-extract-001').first().json.client_name, slug: $('prov-extract-001').first().json.client_slug, workflows: {tg: $('prov-create-tg-001').first().json.id, core: $('prov-create-core-001').first().json.id, admin: $('prov-create-admin-001').first().json.id}}) }}",
        options: { responseCode: 200 }
      }
    }
  ],
  connections: {
    'Provisioning Webhook': { main: [[{ node: 'Check Auth', type: 'main', index: 0 }]] },
    'Check Auth': {
      main: [
        [{ node: 'prov-extract-001', type: 'main', index: 0 }],
        [{ node: 'Respond Unauthorized', type: 'main', index: 0 }]
      ]
    },
    'prov-extract-001': { main: [[{ node: 'Validate Input', type: 'main', index: 0 }]] },
    'Validate Input': {
      main: [
        [{ node: 'prov-cred-client-001', type: 'main', index: 0 }],
        [{ node: 'Respond Bad Request', type: 'main', index: 0 }]
      ]
    },
    'prov-cred-client-001': { main: [[{ node: 'prov-cred-admin-001', type: 'main', index: 0 }]] },
    'prov-cred-admin-001': { main: [[{ node: 'prov-fetch-tg-001', type: 'main', index: 0 }]] },
    'prov-fetch-tg-001': { main: [[{ node: 'Patch TG Workflow', type: 'main', index: 0 }]] },
    'Patch TG Workflow': { main: [[{ node: 'prov-create-tg-001', type: 'main', index: 0 }]] },
    'prov-create-tg-001': { main: [[{ node: 'prov-fetch-core-001', type: 'main', index: 0 }]] },
    'prov-fetch-core-001': { main: [[{ node: 'Patch Core Workflow', type: 'main', index: 0 }]] },
    'Patch Core Workflow': { main: [[{ node: 'prov-create-core-001', type: 'main', index: 0 }]] },
    'prov-create-core-001': { main: [[{ node: 'prov-fetch-admin-001', type: 'main', index: 0 }]] },
    'prov-fetch-admin-001': { main: [[{ node: 'Patch Admin Workflow', type: 'main', index: 0 }]] },
    'Patch Admin Workflow': { main: [[{ node: 'prov-create-admin-001', type: 'main', index: 0 }]] },
    'prov-create-admin-001': { main: [[{ node: 'Activate TG Workflow', type: 'main', index: 0 }]] },
    'Activate TG Workflow': { main: [[{ node: 'Activate Core Workflow', type: 'main', index: 0 }]] },
    'Activate Core Workflow': { main: [[{ node: 'Activate Admin Workflow', type: 'main', index: 0 }]] },
    'Activate Admin Workflow': { main: [[{ node: 'Build Summary', type: 'main', index: 0 }]] },
    'Build Summary': { main: [[{ node: 'Notify Seller', type: 'main', index: 0 }]] },
    'Notify Seller': { main: [[{ node: 'Respond Success', type: 'main', index: 0 }]] }
  },
  settings: {
    executionOrder: 'v1',
    saveManualExecutions: true,
    callerPolicy: 'workflowsFromSameOwner',
    errorWorkflow: ''
  }
};

// Post to n8n
const https = require('https');
const http = require('http');
const url = require('url');

const body = JSON.stringify(workflow);
const parsed = url.parse(N8N_BASE_URL + '/api/v1/workflows');
const options = {
  hostname: parsed.hostname,
  port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
  path: parsed.path,
  method: 'POST',
  headers: {
    'X-N8N-API-KEY': N8N_API_KEY,
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  }
};

const lib = parsed.protocol === 'https:' ? https : http;
const req = lib.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      if (result.id) {
        console.log('✅ Created booking_provisioning_v1 workflow!');
        console.log('  ID:', result.id);
        console.log('  Name:', result.name);
        console.log('  Webhook URL: POST http://45.76.88.118:5678/webhook/provisioning/new-client');
        console.log('\n  Test with:');
        console.log('  curl -X POST http://45.76.88.118:5678/webhook/provisioning/new-client \\');
        console.log('    -H "x-api-key: sk-booking-salon-2026-secret" \\');
        console.log('    -H "Content-Type: application/json" \\');
        console.log('    -d \'{"client_name":"Test Salon","client_slug":"test","client_bot_token":"TOKEN_HERE","admin_bot_token":"ADMIN_TOKEN","admin_chat_id":"YOUR_CHAT_ID"}\'');

        // Save the workflow JSON locally
        const fs = require('fs');
        const saved = { ...workflow, id: result.id };
        fs.writeFileSync(__dirname + '/../workflows/booking_provisioning_v1.json', JSON.stringify(saved, null, 2));
        console.log('\n  Saved to workflows/booking_provisioning_v1.json');
      } else {
        console.error('❌ Error creating workflow:', JSON.stringify(result, null, 2));
      }
    } catch (e) {
      console.error('❌ Parse error:', e.message);
      console.error('Response:', data.slice(0, 500));
    }
  });
});

req.on('error', (e) => console.error('❌ Request error:', e.message));
req.write(body);
req.end();
