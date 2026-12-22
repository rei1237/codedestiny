// Operator workstation only. No service web routes, public assets, or persisted drafts.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { homedir } from 'node:os';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createAdapters } from './lib/neo-review-adapters.mjs';
import { deliveryJournal, reviewQueue } from './lib/neo-review-queue.mjs';

export async function serve(queue,{poll=60000}={}) {
  const token=randomBytes(32).toString('hex');
  const html=await readFile(new URL('./lib/neo-review.html',import.meta.url));
  const portrait=await readFile('public/images/master-profiles/neo-strategy-portrait.webp');
  let origin, syncError=false;
  const sync=async()=>{try {await queue.scan();syncError=false;} catch {syncError=true;}};
  const server=createServer(async(req,res)=>{
    const respond=(status,data='',type='text/plain')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
        'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});
      res.end(data);
    };
    try {
      if ('http://'+req.headers.host!==origin) return respond(403);
      if(req.method==='GET' && req.url==='/') return respond(200,html,'text/html; charset=utf-8');
      if(req.method==='GET' && req.url==='/portrait') return respond(200,portrait,'image/webp');
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers.authorization!=='Bearer '+token) return respond(403);
      let raw='';
      req.setEncoding('utf8');
      for await(const chunk of req){raw+=chunk;if(raw.length>16000)return respond(413);}
      const args=JSON.parse(raw);
      if(req.url==='/pdf') {
        const data=queue.pdf(args.id,args.revision);
        return data?respond(200,data,'application/pdf'):respond(409);
      }
      if(req.url==='/action') await queue.act(args);
      else if(req.url==='/refresh') void sync();
      else if(req.url!=='/list') return respond(404);
      return respond(200,JSON.stringify({jobs:queue.views(),syncError}),'application/json');
    } catch {respond(409);}
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  origin='http://127.0.0.1:'+server.address().port;
  void sync();
  const timer=setInterval(sync,poll);
  server.on('close',()=>clearInterval(timer));
  return {url:origin+'/#'+token,server};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const required=['ADMIN_ORIGIN','ADMIN_TOKEN','RESEND_KEY','FROM','AI_URL','AI_KEY','AI_MODEL'];
  if (process.env.NEO_REVIEW_AI_APPROVED!=='true' || required.some(k=>!process.env['NEO_REVIEW_'+k]?.trim())) {
    console.error('검수 시스템 설정이 필요합니다. docs/context/neo-briefing.md를 확인하세요.');
    process.exitCode=1;
  } else {
    const journal=deliveryJournal(join(homedir(),'.neo-review','delivery'));
    const {url}=await serve(reviewQueue({adapters:createAdapters(),journal}));
    console.log('운영자 전용 주소입니다. 이 창에서만 열고 주소를 공유하지 마세요.\n'+url);
  }
}
