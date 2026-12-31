const http=require('http'),fs=require('fs'),path=require('path'),{randomUUID,randomInt}=require('crypto');
let waiting=null;const players=new Map();
const tell=(p,d)=>p.res.write('data: '+JSON.stringify(d)+'\n\n');
function round(p,o){const game={id:randomUUID(),at:Date.now()},seed=randomInt(2**31);for(const x of [p,o]){x.game=game;x.ready=false;tell(x,{t:'start',id:x.id,seed,round:game.id})}}
http.createServer((q,r)=>{const u=new URL(q.url,'http://x');
if(u.pathname==='/events'){
r.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','X-Accel-Buffering':'no'});r.write(':ok\n\n');
const p={id:randomUUID(),res:r,opp:null};players.set(p.id,p);const beat=setInterval(()=>r.write(':\n\n'),15000);
r.on('close',()=>{clearInterval(beat);players.delete(p.id);if(waiting===p)waiting=null;if(p.opp&&players.has(p.opp.id))tell(p.opp,{t:'left'})});
if(!waiting){waiting=p;return}const o=waiting;waiting=null;p.opp=o;o.opp=p;round(p,o);return;
}
if((u.pathname==='/score'||u.pathname==='/rematch')&&q.method==='POST'){
const p=players.get(u.searchParams.get('id')),s=Number(u.searchParams.get('s'));
const both=p?.game&&p.opp&&players.has(p.opp.id)&&p.game.id===u.searchParams.get('round');const elapsed=both?Date.now()-p.game.at:0;
if(u.pathname==='/rematch'){const ok=both&&elapsed>=30000;if(ok){p.ready=true;if(p.opp.ready)round(p,p.opp)}r.writeHead(ok?204:409);return r.end()}
const ok=both&&elapsed<=32000&&Number.isInteger(s)&&s>=0&&s<=5+elapsed/1000*6;if(ok)tell(p.opp,{t:'score',s,round:p.game.id});r.writeHead(ok?204:400);return r.end();
}
if(u.pathname!=='/'){r.writeHead(404);return r.end()}
r.setHeader('Content-Type','text/html; charset=utf-8');fs.createReadStream(path.join(__dirname,'www','index.html')).pipe(r);
}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Hazır'));
