import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const assets=Object.fromEntries(fs.readdirSync('public').map(f=>[f==='index.html'?'/':'/'+f,read('public/'+f)]));
const packs=Object.fromEntries(fs.readdirSync('images').map(f=>[f.split('.')[0],fs.readFileSync('images/'+f).toString('base64')]));
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js','const packs='+JSON.stringify(packs)+';\nconst assets='+JSON.stringify(assets)+';\nconst rules='+read('server/rules.json')+';\nconst featured='+read('server/featured.json')+';\n'+read('server/logic.js')+read('server/worker.js'));
fs.cpSync('drizzle','dist/server/drizzle',{recursive:true});

fs.copyFileSync('dist/server/index.js','firebase/worker.js');
