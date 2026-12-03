'use strict';
const fs = require('node:fs');
const path = require('node:path');
const src = path.join(__dirname, 'src');
const read = file => fs.readFileSync(path.join(src, file), 'utf8');
const font = fs.readFileSync(path.join(src, 'dm-sans-tr.woff')).toString('base64');
const css = '/*\n' + read('FONT-LICENSE.txt') + '\n*/\n' + read('styles.css').replace('__DM_SANS__', () => font);
const components = {
  '/* APP_STYLES */': css,
  '/* CIPHER_LIBRARY */': read('ciphers.js'),
  '/* DIAL_SCRIPT */': read('dial.js'),
  '/* APP_SCRIPT */': read('app.js')
};
let page = read('index.html');
for (const [marker, content] of Object.entries(components)) {
  if (!page.includes(marker)) throw Error('Missing template marker: ' + marker);
  page = page.replace(marker, () => content);
}
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
