// stands in for Supabase's gateway, and serves the built app on port 8080
import http from'node:http';import crypto from'node:crypto';import fs from'node:fs';import path from'node:path';
const S=process.env.JWT||'test-secret-with-at-least-32-characters-0000',b=x=>Buffer.from(x).toString('base64url');
export const jwt=role=>{const p=b('{"alg":"HS256","typ":"JWT"}')+'.'+b(JSON.stringify({role,iss:'supabase',iat:1700000000,exp:2000000000}));return p+'.'+crypto.createHmac('sha256',S).update(p).digest('base64url')};
if(process.argv[2]=='key'){console.log(jwt(process.argv[3]));process.exit()}
const to=u=>u.startsWith('/auth/v1')?[9999,u.slice(8)]:u.startsWith('/rest/v1')?[3000,u.slice(8)]:u.startsWith('/realtime/v1')?[4000,'/socket'+u.slice(12)]:u.startsWith('/functions/v1/family')?[8001,'/']:null;
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*, authorization','access-control-allow-methods':'*','access-control-expose-headers':'*'};
if(process.argv[1].endsWith('gate.mjs')){
const srv=http.createServer((q,r)=>{const t=to(q.url);if(!t)return r.writeHead(404).end();if(q.method=='OPTIONS')return r.writeHead(204,cors).end();
  const h={...q.headers};if(!h.authorization&&h.apikey)h.authorization='Bearer '+h.apikey;
  const p=http.request({port:t[0],path:t[1]||'/',method:q.method,headers:h},x=>{r.writeHead(x.statusCode,{...x.headers,...cors});x.pipe(r)});p.on('error',()=>r.writeHead(502,cors).end());q.pipe(p)}).listen(8000);
srv.on('upgrade',(q,s,head)=>{const t=to(q.url),p=http.request({port:t[0],path:t[1],headers:{...q.headers,host:'realtime-dev.localhost'}});p.on('upgrade',(x,u,h2)=>{s.write('HTTP/1.1 101 Switching Protocols\r\n'+Object.entries(x.headers).map(([k,v])=>k+': '+v).join('\r\n')+'\r\n\r\n');if(h2.length)s.write(h2);u.pipe(s);s.pipe(u);u.on('error',()=>s.destroy());s.on('error',()=>u.destroy())});p.on('response',x=>{console.log('ws',x.statusCode);s.end()});p.on('error',()=>s.destroy());p.end(head)});
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',png:'image/png',woff2:'font/woff2',svg:'image/svg+xml'};
http.createServer((q,r)=>{let f=new URL(q.url,'http://x').pathname;if(!f.startsWith('/kalender/'))return r.writeHead(404).end();f=f.slice(10)||'index.html';
  if(f=='config.js')return r.writeHead(200,{'content-type':T.js,'cache-control':'no-store'}).end(`window.FC={url:'http://localhost:8000',key:'${jwt('anon')}'}`);
  const p=path.join('docs',path.normalize('/'+f));if(!fs.existsSync(p))return r.writeHead(404).end();r.writeHead(200,{'content-type':T[p.split('.').pop()]||'text/plain','cache-control':'no-cache'}).end(fs.readFileSync(p))}).listen(8080);
}
