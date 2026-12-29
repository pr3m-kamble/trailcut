import {readFileSync, writeFileSync} from 'node:fs';
const [client, slot, flag] = process.argv.slice(2);
if (!/^ca-pub-\d{16}$/.test(client) || (slot !== undefined && !/^\d{1,20}$/.test(slot)) ||
    (flag !== undefined && flag !== '--live')) {
  console.error('Usage: npm run ads -- ca-pub-XXXXXXXXXXXXXXXX [numericSlotID] [--live]');
  process.exit(1);
}
const html = readFileSync('dist/index.html','utf8').replace(/<meta name="google-adsense-account" content="ca-pub-\d+">/g,'');
writeFileSync('dist/index.html', html.replace('</head>', '<meta name="google-adsense-account" content="'+client+'"></head>'));
writeFileSync('dist/ads.txt', 'google.com, '+client.slice(3)+', DIRECT, f08c47fec0942fa0\n');
const config = {client, slot:slot||'', enabled:flag==='--live', host:'trailcut.yourkamani.app'};
writeFileSync('dist/adsense-config.js','window.trailcutAdSense = '+JSON.stringify(config,null,2)+';\n');
console.log(config.enabled ? 'Banner enabled on '+config.host+' after visitor opt-in.' : 'Verification files ready. Paid requests disabled.');
