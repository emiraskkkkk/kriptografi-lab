'use strict';
const fs = require('node:fs');
const path = require('node:path');
const src = path.join(__dirname, 'src');
const read = file => fs.readFileSync(path.join(src, file), 'utf8');
const font = fs.readFileSync(path.join(src, 'dm-sans-tr.woff')).toString('base64');
const css = read('styles.css').replace('__DM_SANS__', () => font);
const components = {
  '__FONT_LICENSE__': read('FONT-LICENSE.txt').replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
  '__APP_STYLES__': css,
  '__CIPHER_LIBRARY__': read('ciphers.js'),
  '__DIAL_SCRIPT__': read('dial.js'),
  '__APP_SCRIPT__': read('app.js')
};
let page = read('index.html');
for (const [marker, content] of Object.entries(components)) {
  if (!page.includes(marker)) throw Error('Missing template marker: ' + marker);
  page = page.replace(marker, () => content);
}
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
