const fs = require('fs');
const wf = JSON.parse(fs.readFileSync('/tmp/wf_audit.json', 'utf8'));
const conns = wf.connections || {};

function findInputs(nodeName) {
  const inputs = [];
  for (const [src, outs] of Object.entries(conns)) {
    for (const [portType, portArr] of Object.entries(outs)) {
      portArr.forEach((arr, idx) => {
        for (const c of (arr || [])) {
          if (c.node === nodeName) inputs.push(src + '[' + idx + ']');
        }
      });
    }
  }
  return inputs;
}

function findOutputs(nodeName) {
  const outputs = [];
  const srcConns = conns[nodeName] || {};
  for (const [portType, portArr] of Object.entries(srcConns)) {
    portArr.forEach((arr, idx) => {
      for (const c of (arr || [])) {
        outputs.push('[' + idx + '] -> ' + c.node);
      }
    });
  }
  return outputs;
}

// Trace path from Fetch Services API
console.log('=== Fetch Services API inputs:');
console.log(findInputs('Fetch Services API').join(', '));

console.log('\n=== Is Language? outputs:');
console.log(findOutputs('Is Language?').join('\n'));

console.log('\n=== Is /start? outputs:');
console.log(findOutputs('Is /start?').join('\n'));

console.log('\n=== Step is Selecting Service? inputs:');
console.log(findInputs('Step is Selecting Service?').join(', '));

console.log('\n=== Get State outputs:');
console.log(findOutputs('Get State').join('\n'));

console.log('\n=== Load State outputs:');
console.log(findOutputs('Load State').join('\n'));

// Check flow for Get My Bookings
console.log('\n=== Get My Bookings inputs:');
console.log(findInputs('Get My Bookings').join(', '));

console.log('\n=== Has Bookings? inputs:');
console.log(findInputs('Has Bookings?').join(', '));

// Check Fallback Message inputs
console.log('\n=== Fallback Message inputs:');
console.log(findInputs('Fallback Message').join(', '));
console.log('\n=== Not Noop Guard inputs:');
console.log(findInputs('Not Noop Guard').join(', '));
console.log('\n=== Not Noop Guard outputs:');
console.log(findOutputs('Not Noop Guard').join('\n'));

// Check I18N Services input chain
console.log('\n=== What comes before Fetch Services API?');
const apiInputNode = findInputs('Fetch Services API');
console.log(apiInputNode);
if (apiInputNode.length > 0) {
  const srcName = apiInputNode[0].replace(/\[\d+\]/, '');
  console.log('Input to ' + srcName + ':');
  console.log(findInputs(srcName).join(', '));
}

// Step Selecting Service - see what gives it data
console.log('\n=== Is Language? [1] (false output) goes to:');
const isLangOuts = findOutputs('Is Language?');
console.log(isLangOuts);
