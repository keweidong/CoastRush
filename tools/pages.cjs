// Publish only the Web Mobile build. Preserve unrelated files in docs/.
const fs = require('node:fs');
const path = require('node:path');
const build = path.resolve(__dirname, '../build/web-mobile');
const docs = path.resolve(__dirname, '../docs');
const settings = JSON.parse(fs.readFileSync(path.join(build, 'src/settings.json'), 'utf8'));
if (settings.engine.platform !== 'web-mobile' ||
    settings.launch.launchScene !== 'db://assets/CoastRush.scene') {
    throw new Error('Expected the CoastRush web-mobile build');
}
const html = fs.readFileSync(path.join(build, 'index.html'), 'utf8');
fs.cpSync(build, docs, { recursive: true, filter: file => {
    if (fs.lstatSync(file).isSymbolicLink()) throw new Error('Unexpected link in build');
    return !file.endsWith('.map');
}});
fs.writeFileSync(path.join(docs, '.nojekyll'), '');
fs.writeFileSync(path.join(docs, 'index.html'), html
    .replace('<html>', '<html lang="zh-CN">')
    .replace(/<title>.*?<\/title>/, '<title>Coast Rush · 海岸疾驰</title>'));
console.log('GitHub Pages files ready in docs/');
