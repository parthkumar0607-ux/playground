const fs = require('node:fs');
const host = process.env.CONFESSIONS_API_HOST;
if (!host) throw new Error('CONFESSIONS_API_HOST is required to build the confession wall');
const origin = host.startsWith('http') ? host : `https://${host}`;
fs.writeFileSync('js/confessions-config.js', `window.PG_CONFESSIONS_API = ${JSON.stringify(origin)};\n`);
