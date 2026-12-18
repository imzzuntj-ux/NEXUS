const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const S=require('./sim')
function run(g,n){for(let j=0;j<n&&!g.end;j++)S.tick(g)}
test('equal distance, 4-player map and separate mine sites',()=>{
 const g=S.create(1080,0,0,[0,1,2,3])
 assert.equal(g.z,2);assert.equal(g.nodes.length,5)
 for(let i=0;i<4;i++){
  assert.equal(S.dist(S.home(g,i),g.nodes[0]),S.dist(S.home(g,0),g.nodes[0]))
  assert.ok(S.land(g.mines[2*i].x,g.mines[2*i].y,g.z))
 }
})
test('economy and era gates',()=>{
 const g=S.create(1080,0),p=g.p[0]
 assert.ok(S.cmd(g,0,{k:'age'}));assert.ok(S.cmd(g,0,{k:'tank'}))
 assert.ok(S.cmd(g,0,{k:'mine',x:NaN,y:0}));assert.equal(p.m,345)
 assert.equal(S.cmd(g,0,{k:'bay',x:-315,y:-73}),undefined)
 run(g,145);assert.equal(g.a.find(o=>o.k==='bay').build,0)
 assert.equal(S.cmd(g,0,{k:'ray'}),undefined)
 run(g,100);assert.ok(g.a.some(o=>o.k==='ray'))
 p.xp=2000
 for(let j=0;j<4;j++)assert.equal(S.cmd(g,0,{k:'age'}),undefined)
 assert.ok(S.cmd(g,0,{k:'age'}));assert.equal(p.age,4)
})
test('all 20 casts validate lock, unlock, cooldown and spending',()=>{
 for(let i=0;i<4;i++)for(let j=0;j<5;j++){
  const g=S.create(1080,0,0,[i,1]),p=g.p[0]
  const cast={k:'cast',j,x:0,y:0},learn={k:'learn',j}
  assert.ok(S.cmd(g,0,cast))
  assert.deepEqual(p.lv,[0,0,0,0,0])
  if(j===4){assert.ok(S.cmd(g,0,learn));p.age=2}
  assert.equal(S.cmd(g,0,learn),undefined)
  assert.equal(p.points,0);assert.ok(S.cmd(g,0,learn))
  assert.equal(S.cmd(g,0,cast),undefined)
  assert.equal(p.e,100-S.costs[j]);assert.ok(S.cmd(g,0,cast))
  run(g,18);assert.ok(p.cool[j]>0)
 }
})
test('skills cannot affect friendly units with direct damage; shields absorb hits',()=>{
 const g=S.create(1080,0),x=0,y=0
 const a=S.units(g,0)[0],b=S.units(g,1)[0]
 for(const o of [a,b])Object.assign(o,{x,y,cd:50})
 S.cmd(g,0,{k:'learn',j:0});S.cmd(g,0,{k:'cast',j:0,x,y})
 g.p[1].c=0;S.cmd(g,1,{k:'learn',j:2});S.cmd(g,1,{k:'cast',j:2,x,y})
 run(g,12)
 assert.equal(a.h,155);assert.equal(b.h,155+155*.25-100)
})
test('four-way core contest, elimination, last survivor',()=>{
 const g=S.create(1080,0,0,[0,1,2,3]);g.t=730
 for(let i=0;i<4;i++)Object.assign(S.units(g,i)[0],{x:0,y:0,cd:20})
 run(g,12);assert.equal(g.nodes[0].contested,true)
 for(let i=0;i<3;i++){
  S.eliminate(g,i);assert.ok(S.cmd(g,i,{k:'bot'}))
  if(i<2)assert.ok(!g.end)
 }
 assert.equal(g.end.w,3)
})
test('90 seconds of uncontested core control wins',()=>{
 const g=S.create(1080,0);g.t=720
 Object.assign(S.units(g,0)[0],{x:0,y:0})
 run(g,1000);assert.equal(g.end.w,0);assert.equal(g.p[0].core,90)
})
test('AI progresses and match terminates',()=>{
 const g=S.create(1080,2,8,[0,1,2,3])
 run(g,10800);assert.ok(g.end);assert.ok(g.p.slice(1).some(p=>p.age>=3))
})
for(const count of [2,4])test(count+' player lobby, synchronized orders, slot limits, disconnects',{timeout:10000},async t=>{
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'}})
 t.after(()=>child.kill())
 const port=String((await once(child.stdout,'data'))[0]).trim().split(' ').at(-1)
 const root='http://127.0.0.1:'+port
 const post=(action,body={})=>fetch(root+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const stream=async data=>{
  const response=await fetch(root+'/api/events?'+new URLSearchParams(data))
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buf=''
  return async pred=>{
   while(true){
    const {value,done}=await reader.read();assert.ok(!done);buf+=value
    while(buf.includes('\n\n')){
     const j=buf.indexOf('\n\n'),msg=buf.slice(0,j);buf=buf.slice(j+2)
     if(msg.startsWith('data: ')){const state=JSON.parse(msg.slice(6));if(pred(state))return state}
    }
   }
  }
 }
 for(const path of ['/','/style.css','/art.js','/game.js','/sim.js'])assert.ok((await fetch(root+path)).ok)
 const clients=[],readers=[]
 for(let i=0;i<count;i++){
  const u=await (await post(i?'join':'create',{c:i,count,code:clients[0]?.code})).json()
  assert.equal(u.i,i);clients.push(u);readers.push(await stream(u))
  if(i<count-1){
   const lobby=await readers[i](s=>s.lobby)
   assert.equal(lobby.lobby.length,i+1)
  }
 }
 const code=clients[0].code
 assert.equal((await post('join',{code,c:1})).status,400)
 assert.equal((await post('order',{code,token:'bad'})).status,403)
 for(const a of clients)assert.ok((await post('order',{...a,order:{k:'learn',j:0}})).ok)
 const states=await Promise.all(readers.map(read=>read(g=>g.p?.every(p=>p.lv[0]===1))))
 for(const state of states)assert.deepEqual(state,states[0])
 assert.equal(states[0].p.length,count)
 for(let i=1;i<count;i++){
  await post('leave',clients[i])
  const state=await readers[0](g=>g.p[i].out)
  if(i<count-1)assert.equal(state.end,null)
  else assert.equal(state.end.w,0)
 }
})
test('continental spawns: same distances to nearby outposts, two mines and center',()=>{
 const g=S.create(1080,0,0,[0,1,2,3])
 const distances=g.p.map((_,i)=>{
  const h=S.home(g,i)
  return [...g.nodes,...g.mines].map(o=>S.dist(h,o)).sort((a,b)=>a-b)
 })
 for(const d of distances)assert.deepEqual(d,distances[0])
 for(const n of [...g.nodes,...g.mines])assert.ok(S.land(n.x,n.y,g.z))
})
test('solar warning and impact are aligned to simulation ticks',()=>{
 const g=S.create(1080,0)
 const target=S.units(g,1)[0]
 Object.assign(target,{x:0,y:0})
 S.cmd(g,0,{k:'learn',j:0})
 S.cmd(g,0,{k:'cast',j:0,x:0,y:0})
 run(g,9)
 assert.equal(target.h,155)
 run(g,1)
 assert.equal(target.h,55)
 assert.ok(g.fx.some(f=>f.kind===0&&f.t===1))
 run(g,10)
 assert.equal(target.h,55)
 assert.equal(g.zones.length,0)
})
