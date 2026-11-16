// Pencegah masalah lama: aturan "kurangi gerakan" tidak boleh mematikan teks bergerak.
const fs = require('fs'), path = require('path'), assert = require('assert');
const rd = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const web = rd('public', 'index.html'), pop = rd('extension', 'popup.css');
const block = (css) => (css.match(/@media\(prefers-reduced-motion:reduce\)\{.*?\}\}/gs) || []).join('\n');
assert(/\.trk\{animation:tk [^}]*!important\}/.test(block(web)), 'website: teks bergerak tetap jalan');
assert(/\.trk\{animation:fstk [^}]*!important\}/.test(pop.split('prefers-reduced-motion:reduce').slice(1).map((x) => x.slice(0, 120)).join('\n')), 'popup: teks bergerak tetap jalan');
assert(web.includes('id="pz"') && /@keyframes tk\{/.test(web) && /@keyframes fstk\{/.test(pop), 'tombol jeda & keyframes ada');
console.log('MOTION OK');
