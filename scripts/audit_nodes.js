const fs = require('fs');
const wf = JSON.parse(fs.readFileSync('/tmp/wf_audit.json', 'utf8'));
const targets = [
  'I18N Services','I18N Ask Confirm','Ask Confirm',
  'Is /my_bookings?','Show Masters','Step is Selecting Service?',
  'Step is Selecting Master?','Step is Selecting Time?',
  'Format Bookings','No Bookings Message','Fallback Message',
  'Reset State on Error','Reset on Cancel','Reset State',
  'Fetch Masters','Save Language','Reset After Language',
  'Map Master','I18N Success','Init State'
];
targets.forEach(name => {
  const n = wf.nodes.find(x => x.name === name);
  if (!n) { console.log('NOT FOUND: ' + name); return; }
  const code = n.parameters ? n.parameters.jsCode || '' : '';
  const params = JSON.stringify(n.parameters || {}).substring(0, 700);
  console.log('=== ' + name + ' (id:' + n.id + ') type:' + n.type.split('.').pop() + ' ===');
  if (code) console.log(code.substring(0, 900));
  else console.log(params);
  console.log();
});
