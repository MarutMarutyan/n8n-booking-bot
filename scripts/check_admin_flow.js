const fs = require('fs');

// Проверяем booking_core: Send Admin Notification + ключевые admin ноды
const core = JSON.parse(fs.readFileSync('/tmp/booking_core.json', 'utf8'));
const admin = JSON.parse(fs.readFileSync('/tmp/admin_v2.json', 'utf8'));

// 1. Как booking_core уведомляет admin?
console.log('=== booking_core → Send Admin Notification ===');
const adminNotif = core.nodes.find(n => n.name === 'Send Admin Notification');
if (adminNotif) {
  console.log('Type:', adminNotif.type);
  console.log('Params:', JSON.stringify(adminNotif.parameters).substring(0, 600));
}

// 2. Admin trigger
console.log('\n=== admin_v2 AdminTrigger ===');
const trigger = admin.nodes.find(n => n.name === 'AdminTrigger');
if (trigger) console.log('Params:', JSON.stringify(trigger.parameters).substring(0, 400));

// 3. Parse Confirm
console.log('\n=== admin_v2 Parse Confirm ===');
const parseConf = admin.nodes.find(n => n.name === 'Parse Confirm');
if (parseConf) console.log(parseConf.parameters.jsCode || '');

// 4. Update Confirmed
console.log('\n=== admin_v2 Update Confirmed ===');
const upConf = admin.nodes.find(n => n.name === 'Update Confirmed');
if (upConf) console.log(JSON.stringify(upConf.parameters).substring(0, 500));

// 5. Notify Confirmed (client notification)
console.log('\n=== admin_v2 Notify Confirmed ===');
const nc = admin.nodes.find(n => n.name === 'Notify Confirmed');
if (nc) console.log(JSON.stringify(nc.parameters).substring(0, 500));

// 6. Is Confirm? condition
console.log('\n=== admin_v2 Is Confirm? ===');
const isConf = admin.nodes.find(n => n.name === 'Is Confirm?');
if (isConf) console.log(JSON.stringify(isConf.parameters.conditions).substring(0, 400));

// 7. Extract Admin Data
console.log('\n=== admin_v2 Extract Admin Data ===');
const ead = admin.nodes.find(n => n.name === 'Extract Admin Data');
if (ead) console.log(JSON.stringify(ead.parameters).substring(0, 500));

// 8. Admin Menu
console.log('\n=== admin_v2 Admin Menu ===');
const am = admin.nodes.find(n => n.name === 'Admin Menu');
if (am) console.log(JSON.stringify(am.parameters).substring(0, 400));
