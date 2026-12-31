const fs = require('node:fs');
const host = process.env.CONFESSIONS_API_HOST;
if (!host) throw new Error('CONFESSIONS_API_HOST is required to build the confession wall');
const hostname = host.includes('.') ? host : `${host}.onrender.com`;
const origin = hostname.startsWith('http') ? hostname : `https://${hostname}`;
fs.writeFileSync('js/confessions-config.js', `window.PG_CONFESSIONS_API = ${JSON.stringify(origin)};\n`);
