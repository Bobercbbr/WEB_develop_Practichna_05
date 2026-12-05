const fs = require('node:fs');

const file = process.argv[2];
const raw = file ? fs.readFileSync(file, 'utf8') : fs.readFileSync(0, 'utf8');

console.log(JSON.stringify(JSON.parse(raw), null, 2));
