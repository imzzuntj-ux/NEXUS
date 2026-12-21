'use strict'
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),S=require('./sim')
const rooms=new Map()
// Clients need positions and public status, not internal AI targets or combat accumulators.
const internal=new Set(['wave','guard','speed','prod','sight','immune','pure','cd','target','mark','until','chain','haste'])
function snapshot(key,value){
 if(internal.has(key)&&!(key==='until'&&this.type!=null))return undefined
 return typeof value==='number'?Math.round(value*1000)/1000:value
}
const random=n=>crypto.randomBytes(n).toString('hex').toUpperCase()
function removeWaiting(r,i){
 r.streams[i]?.end()
 for(const field of ['civs','tokens','streams','last','orders'])r[field].splice(i,1)
 r.sent=0;r.size=-1
}
const assets=new Map(['index.html','game.js','sim.js','art.js','style.css','robots.txt','sitemap.xml'].map(path=>['/'+path,fs.readFileSync(__dirname+'/'+path)]))
const server=http.createServer(async(req,res)=>{
 const answer=(data,status=200)=>{
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(data))
 }
 const fail=(error,status=400)=>answer({error},status)
 try{
  const url=new URL(req.url,'http://localhost'),key=url.pathname==='/'?'/index.html':url.pathname
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  if(key==='/health')return answer({ok:true,version:'0.9.0'})
  if(assets.has(key)){
   res.setHeader('Cache-Control','no-cache')
   res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','css':'text/css','txt':'text/plain','xml':'application/xml'})[key.split('.')[1]]+'; charset=utf-8')
   return res.end(assets.get(key))
  }
  const events=key==='/api/events'&&req.method==='GET'
  if(!events&&(req.method!=='POST'||req.headers['content-type']!=='application/json'))return fail('잘못된 요청',404)
  let body=''
  for await(const chunk of req){body+=chunk;if(body.length>4096)return fail('명령이 너무 큽니다',413)}
  const data=events?Object.fromEntries(url.searchParams):JSON.parse(body)
  if(['/api/create','/api/join','/api/quick'].includes(key)&&![0,1,2,3].includes(data.c))return fail('문명을 선택하세요')
  if(key==='/api/create'||key==='/api/quick'){
   if(![2,4].includes(data.count)||(data.duo&&data.count!==4)||(data.duo!==undefined&&typeof data.duo!=='boolean'))return fail('인원 오류')
   const duo=data.duo===true,quick=key==='/api/quick'
   if(quick){
    const entry=[...rooms].find(([,q])=>q.quick&&!q.g&&q.count===data.count&&q.duo===duo&&q.tokens.length<q.count&&Date.now()-q.birth<600000)
    if(entry){
     const [code,q]=entry,token=random(18)
     q.civs.push(data.c);q.tokens.push(token);q.streams.push(null);q.last.push(Date.now());q.orders.push(0)
     return answer({code,token,i:q.tokens.length-1,duo,count:q.count,quick:true})
    }
   }
   if(rooms.size>=64)return fail('대기열과 대전방이 가득 찼습니다')
   let code=random(3)
   while(rooms.has(code))code=random(3)
   const token=random(18)
   rooms.set(code,{quick,duo,count:data.count,civs:[data.c],tokens:[token],streams:[null],last:[Date.now()],birth:Date.now(),orders:[0]})
   return answer({code,token,i:0,duo,count:data.count,quick})
  }
  const {code,token,order}=data,r=rooms.get(code)
  if(!r)return fail('방을 찾을 수 없습니다',404)
  if(key==='/api/join'){
   if(r.quick)return fail('빠른 대전은 방 코드로 참가할 수 없습니다')
   if(r.g||r.tokens.length>=r.count)return fail('이미 시작한 경기입니다')
   const id=random(18);r.civs.push(data.c);r.tokens.push(id);r.last.push(Date.now())
   return answer({code,token:id,i:r.tokens.length-1,duo:r.duo,count:r.count})
  }
  const i=r.tokens.indexOf(token)
  if(i<0)return fail('참가 정보가 일치하지 않습니다',403)
  if(events){
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'})
   res.write('retry: 1200\n\n')
   r.streams[i]?.end();r.streams[i]=res
   res.on('close',()=>{
    const seat=r.tokens.indexOf(token)
    if(seat>=0&&r.streams[seat]===res){r.streams[seat]=null;r.last[seat]=Date.now()}
   })
   if(!r.g&&r.tokens.length===r.count&&r.tokens.every((_,j)=>r.streams[j])){
    r.g=S.create(1080,0,crypto.randomInt(128),r.civs,r.duo)
    r.streams.forEach((s,j)=>s.write('event: seat\ndata: '+j+'\n\n'))
   }else if(r.g)res.write('event: seat\ndata: '+i+'\n\n')
   return
  }
  if(key==='/api/leave'){
   if(!r.g){
    if(r.quick){removeWaiting(r,i);if(!r.tokens.length)rooms.delete(code)}
    else remove(code,r)
   }else if(!r.g.end)S.eliminate(r.g,i)
   return answer({})
  }
  if(key==='/api/chat'){
   if(!r.g||r.g.end)return fail('진행 중인 온라인 경기에서만 채팅할 수 있습니다')
   const {channel,text}=data
   if(channel!=='all'&&channel!=='team')return fail('채팅 채널 오류')
   if(channel==='team'&&!r.g.duo)return fail('팀 채팅은 2대2에서 사용할 수 있습니다')
   if(typeof text!=='string')return fail('메시지 형식 오류')
   const message=text.trim()
   if(!message||[...message].length>120||/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/u.test(message))return fail('메시지는 1~120자로 입력하세요')
   // Block common forms of contact information and links; no persistent chat logs.
   if(/https?:|www\.|discord\.gg|@[\w.-]+|(?:[\d][\s.()\-]*){7,}/iu.test(message))return fail('링크와 연락처는 공유할 수 없습니다')
   const now=Date.now()
   r.chatTimes??=new Map()
   if(now-(r.chatTimes.get(token)||0)<900)return fail('잠시 후 다시 전송하세요',429)
   r.chatTimes.set(token,now)
   const chat={i,channel,text:message,seq:r.chatSeq=(r.chatSeq||0)+1}
   const frame='event: chat\ndata: '+JSON.stringify(chat)+'\n\n'
   r.streams.forEach((s,j)=>{
    if(s&&!s.writableNeedDrain&&(channel==='all'||S.allied(r.g,i,j)))s.write(frame)
   })
   return answer({})
  }
  if(key==='/api/order'&&r.g&&order&&typeof order.k==='string'){
   if(++r.orders[i]>12)return fail('명령이 너무 빠릅니다',429)
   const msg=S.cmd(r.g,i,order)
   return msg?fail(msg):answer({})
  }
  fail('지원하지 않는 명령')
 }catch{fail('요청 형식 오류')}
})
function remove(code,r){
 for(const s of r.streams)s?.end('data: {"expired":true}\n\n')
 rooms.delete(code)
}
setInterval(()=>{
 const now=Date.now()
 for(const [code,r] of rooms){
  r.orders=r.tokens.map(()=>0)
  if(!r.g){
   if(r.quick)for(let j=r.tokens.length-1;j>=0;j--){
    if(!r.streams[j]&&now-r.last[j]>15000)removeWaiting(r,j)
   }
   if(!r.tokens.length){remove(code,r);continue}
   if(now-r.birth>600000||!r.quick&&r.last.some((v,i)=>!r.streams[i]&&now-v>15000)){remove(code,r);continue}
   if(!r.sent||now-r.sent>=900||r.size!==r.civs.length){
    r.sent=now;r.size=r.civs.length
    r.streams.forEach((s,j)=>{if(s&&!s.writableNeedDrain)s.write('data: '+JSON.stringify({lobby:r.civs,count:r.count,duo:r.duo,quick:r.quick,seat:j})+'\n\n')})
   }
   continue
  }
  if(!r.g.end){
   r.last.forEach((v,i)=>{if(!r.streams[i]&&now-v>15000)S.eliminate(r.g,i)})
   S.tick(r.g)
  }
  if(r.g.end)r.done??=now
  if(now-r.done>25000){remove(code,r);continue}
  const frame='data: '+JSON.stringify(r.g,snapshot)+'\n\n'
  for(const s of r.streams)if(s&&!s.writableNeedDrain)s.write(frame)
 }
},100).unref()
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('NEXUS listening on '+server.address().port))
