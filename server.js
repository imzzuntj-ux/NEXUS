'use strict'
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),S=require('./sim')
const rooms=new Map()
const random=n=>crypto.randomBytes(n).toString('hex').toUpperCase()
const assets=new Map(['index.html','game.js','sim.js','art.js','style.css'].map(path=>['/'+path,fs.readFileSync(__dirname+'/'+path)]))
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
  if(key==='/health')return answer({ok:true})
  if(assets.has(key)){
   res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','css':'text/css'})[key.split('.')[1]]+'; charset=utf-8')
   return res.end(assets.get(key))
  }
  const events=key==='/api/events'&&req.method==='GET'
  if(!events&&(req.method!=='POST'||req.headers['content-type']!=='application/json'))return fail('잘못된 요청',404)
  let body=''
  for await(const chunk of req){body+=chunk;if(body.length>4096)return fail('명령이 너무 큽니다',413)}
  const data=events?Object.fromEntries(url.searchParams):JSON.parse(body)
  if(key==='/api/create'){
   if(rooms.size>=64)return fail('방이 가득 찼습니다')
   let code=random(3)
   while(rooms.has(code))code=random(3)
   const token=random(18)
   rooms.set(code,{tokens:[token],streams:[],last:[Date.now()],birth:Date.now(),orders:[0,0]})
   return answer({code,token,i:0})
  }
  const {code,token,order}=data,r=rooms.get(code)
  if(!r)return fail('방을 찾을 수 없습니다',404)
  if(key==='/api/join'){
   if(r.tokens.length>1)return fail('이미 시작한 경기입니다')
   const id=random(18);r.tokens.push(id);r.last.push(Date.now())
   return answer({code,token:id,i:1})
  }
  const i=r.tokens.indexOf(token)
  if(i<0)return fail('참가 정보가 일치하지 않습니다',403)
  if(events){
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'})
   res.write('retry: 1200\n\n')
   r.streams[i]?.end();r.streams[i]=res
   res.on('close',()=>{if(r.streams[i]===res){r.streams[i]=null;r.last[i]=Date.now()}})
   if(!r.g&&r.streams[0]&&r.streams[1])r.g=S.create(1500,0,crypto.randomInt(128))
   return
  }
  if(key==='/api/leave'){
   if(!r.g)remove(code,r)
   else if(!r.g.end)S.finish(r.g,1-i,'상대 경기 포기')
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
  r.orders=[0,0]
  if(!r.g){
   if(now-r.birth>600000||r.last.some((v,i)=>!r.streams[i]&&now-v>15000)){remove(code,r);continue}
   for(const s of r.streams)if(s&&!s.writableNeedDrain)s.write(': waiting\n\n')
   continue
  }
  if(!r.g.end){
   const missing=r.last.findIndex((v,i)=>!r.streams[i]&&now-v>15000)
   if(missing>=0)S.finish(r.g,1-missing,'상대 연결 종료')
   else S.tick(r.g)
  }
  if(r.g.end)r.done??=now
  if(now-r.done>25000){remove(code,r);continue}
  const frame='data: '+JSON.stringify(r.g)+'\n\n'
  for(const s of r.streams)if(s&&!s.writableNeedDrain)s.write(frame)
 }
},100).unref()
server.listen(process.env.PORT||3000,()=>console.log('NEXUS listening on '+server.address().port))
