import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('public',{recursive:true});
writeFileSync('public/index.html','<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"></head><body>\n'+readFileSync('app.html','utf8').replace(/<meta name="claude:[^>]*>\n/g,'')+'</body></html>\n');
