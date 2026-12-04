const fs=require('fs');
const path=require('path');
const M=require('./scenarios.js');
fs.writeFileSync(path.join(__dirname,'model-specs.json'),JSON.stringify(M.specs,null,2));
console.log(`Exported ${Object.keys(M.specs).length} shared control definitions.`);
