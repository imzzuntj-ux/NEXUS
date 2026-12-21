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
  const cast={k:'cast',j,x:-200,y:0},learn={k:'learn',j}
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
for(const [count,duo] of [[2,false],[4,false],[4,true]])test((duo?'teams ':'')+count+' player lobby, synchronized orders, slot limits, disconnects',{timeout:10000},async t=>{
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
  const u=await (await post(i?'join':'create',{c:i,count,duo:i===0&&duo,code:clients[0]?.code})).json()
  assert.equal(u.duo,duo)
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
 assert.equal(states[0].duo,duo)
 const far=await post('order',{...clients[0],order:{k:'cast',j:0,x:0,y:0}})
 assert.equal(far.status,400);assert.match((await far.json()).error,/사거리/)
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
 Object.assign(S.units(g,0)[0],{x:-165,y:0})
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
const duoGame=()=>S.create(1080,0,0,[0,1,2,3],true)
test('range check rejects remote harassment without spending; own troops enable it',()=>{
 for(const [c,j] of [[0,0],[0,1],[0,3],[0,4],[1,0],[1,1],[1,3],[1,4],[2,0],[2,1],[3,0],[3,1],[3,3]]){
  const g=S.create(1080,0,0,[c,1,2,3],true),p=g.p[0]
  p.lv[j]=1
  const order={k:'cast',j,x:0,y:0}
  for(const o of [S.units(g,1)[0],g.a.find(o=>o.k==='bot'),g.a.find(o=>o.k==='mine')])Object.assign(o,{x:0,y:0})
  const a=S.units(g,0)[0]
  Object.assign(a,{x:-221,y:0})
  assert.match(S.cmd(g,0,order),/사거리/)
  assert.equal(p.e,100);assert.equal(p.cool[j],0);assert.equal(g.zones.length,0)
  a.x=-220
  assert.equal(S.cmd(g,0,order),undefined)
 }
})
test('worker survives even max rank solar center; scouts take full damage',()=>{
 const g=S.create(1080,0)
 const worker=g.a.find(o=>o.i===1&&o.k==='bot'),army=S.units(g,1)[0]
 for(const o of [army,worker])Object.assign(o,{x:-175,y:0,ore:null,cd:30})
 g.p[0].lv[0]=3
 assert.equal(S.cmd(g,0,{k:'cast',j:0,x:-175,y:0}),undefined)
 run(g,10)
 assert.equal(worker.h,8.5);assert.equal(army.h,5)
})
test('four new offensive effects hit on schedule and leave teammates unharmed',()=>{
 for(const [c,j,ticks,damage] of [[0,1,40,32],[1,1,20,80],[2,1,50,114],[3,3,1,45]]){
  const g=duoGame(),p=g.p[0]
  p.c=c;p.lv[j]=1
  const ally=S.units(g,1)[0],enemy=S.units(g,2)[0]
  Object.assign(S.units(g,0)[0],{x:-180,y:0})
  for(const o of [ally,enemy])Object.assign(o,{x:0,y:0,cd:50})
  assert.equal(S.cmd(g,0,{k:'cast',j,x:0,y:0}),undefined)
  run(g,ticks)
  assert.ok(Math.abs(enemy.h-(155-damage))<.001)
  assert.equal(ally.h,155)
 }
})
test('team HQs, army, AI, shields, target validation and victory',()=>{
 const g=duoGame(),a=S.units(g,0)[0],b=S.units(g,1)[0]
 assert.equal(S.home(g,0).x,S.home(g,1).x)
 Object.assign(b,{x:a.x+18,y:a.y})
 S.cmd(g,0,{k:'go',ids:[a.id],x:b.x,y:b.y,target:b.id})
 assert.ok(!a.target)
 S.cmd(g,0,{k:'learn',j:2});S.cmd(g,0,{k:'cast',j:2,x:a.x,y:a.y})
 run(g,15)
 assert.equal(b.shield,38.75);assert.equal(a.h,155);assert.equal(b.h,155)
 S.eliminate(g,0);assert.equal(g.end,null)
 S.eliminate(g,3);assert.equal(g.end,null)
 S.eliminate(g,2);assert.equal(g.end.w,1);assert.ok(S.allied(g,0,g.end.w))
})
test('team core counts once, opposing team contests, surviving partner keeps control',()=>{
 const g=duoGame();g.t=720
 for(let i=0;i<2;i++)Object.assign(S.units(g,i)[0],{x:0,y:0,cd:100})
 run(g,74)
 assert.deepEqual(g.p.map(p=>p.core),[1,1,0,0])
 const opponent=S.units(g,3)[0];Object.assign(opponent,{x:0,y:0,cd:100})
 run(g,10);assert.ok(g.nodes[0].contested);assert.equal(g.p[0].core,1)
 S.eliminate(g,0);opponent.x=300;run(g,890)
 assert.equal(g.end.w,1);assert.equal(g.p[1].core,90)
})
test('teams compare total XP at timeout; simultaneous HQ loss draws',()=>{
 const g=duoGame();g.t=1079.9
 g.p[0].xp=100;g.p[2].xp=g.p[3].xp=70
 S.tick(g);assert.equal(S.team(g,g.end.w),1)
 const h=duoGame();for(let i=0;i<4;i++)S.home(h,i).h=0
 S.tick(h);assert.equal(h.end.w,-1)
})

test('quick matchmaking isolates private, FFA and team queues',{timeout:10000},async t=>{
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'}})
 t.after(()=>child.kill())
 const port=String((await once(child.stdout,'data'))[0]).trim().split(' ').at(-1)
 const root='http://127.0.0.1:'+port
 const post=async(action,data)=>{const r=await fetch(root+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return {status:r.status,...await r.json()}}
 const privateRoom=await post('create',{c:0,count:2,duo:false})
 const a=await post('quick',{c:1,count:2,duo:false})
 const four=await post('quick',{c:2,count:4,duo:false})
 const teams=await post('quick',{c:3,count:4,duo:true})
 const b=await post('quick',{c:0,count:2,duo:false})
 assert.equal(a.code,b.code);assert.equal(b.i,1)
 assert.notEqual(a.code,privateRoom.code)
 assert.notEqual(a.code,four.code)
 assert.notEqual(four.code,teams.code)
 assert.equal(a.quick,true)
 assert.equal((await post('join',{code:a.code,c:0})).status,400)
 const sockets=await Promise.all([a,b].map(q=>fetch(root+'/api/events?'+new URLSearchParams(q))))
 t.after(()=>sockets.forEach(s=>s.body.cancel().catch(()=>{})))
 assert.ok(sockets.every(s=>s.status===200))
 for(const u of [a,b,privateRoom,four,teams])await post('leave',u)
})
test('quick cancel retains others and reindexes waiting seats',{timeout:10000},async t=>{
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'}})
 t.after(()=>child.kill())
 const port=String((await once(child.stdout,'data'))[0]).trim().split(' ').at(-1)
 const root='http://127.0.0.1:'+port
 const post=async(action,data)=>{const r=await fetch(root+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return {status:r.status,...await r.json()}}
 const one=await post('quick',{c:0,count:4,duo:true})
 const two=await post('quick',{c:1,count:4,duo:true})
 assert.equal(two.i,1)
 await post('leave',one)
 const three=await post('quick',{c:2,count:4,duo:true})
 assert.equal(two.code,three.code)
 assert.equal(three.i,1)
 const four=await post('quick',{c:3,count:4,duo:true})
 assert.equal(four.i,2)
 const fifth=await post('quick',{c:0,count:4,duo:true})
 assert.equal(fifth.i,3)
 const fresh=await post('quick',{c:0,count:4,duo:true})
 assert.notEqual(fresh.code,two.code)
 for(const u of [two,three,four,fifth,fresh])await post('leave',u)
})


test('touch input selects units, pans, pinches, box-selects and targets skills without accidental commands',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const noop=()=>{},ctx2d=new Proxy({}, {get:()=>noop,set:()=>true})
 const els=new Map();let time=0
 function element(){
  return {style:{setProperty:noop},classList:{toggle:noop},setAttribute:noop,setPointerCapture:noop,
   getContext:()=>ctx2d,append:noop,animate:noop,remove:noop,hidden:true}
 }
 const get=id=>{if(!els.has(id))els.set(id,element());return els.get(id)}
 const window={
  Sim:S,Art:{Y:.63,icon:noop},document:{getElementById:get,body:element(),addEventListener:noop,createElement:element},
  navigator:{userAgent:'Android'},matchMedia:()=>({matches:true,addEventListener:noop}),innerWidth:844,innerHeight:390,
  performance:{now:()=>time},localStorage:{getItem:()=>null,setItem:noop},requestAnimationFrame:noop,setInterval:noop,
  setTimeout:()=>0,clearTimeout:noop,console,onresize:null,onkeydown:null,onkeyup:null,onmousemove:null,onblur:null
 }
 const c=vm.createContext(window),run=script=>vm.runInContext(script,c)
 run(fs.readFileSync('game.js','utf8'))
 run('home=false;g=S.create(1080,0,0,[0,1]);size();base();army();')
 assert.equal(run('touchMode'),true)
 assert.ok(run('sel.length>0'))
 const event=(x,y,id=1)=>({clientX:x,clientY:y,pointerType:'touch',pointerId:id,preventDefault:noop})
 const f=get('field')
 function down(x,y,id){f.onpointerdown(event(x,y,id))}
 function move(x,y,id){f.onpointermove(event(x,y,id))}
 function up(x,y,id){f.onpointerup(event(x,y,id))}
 const original=run('JSON.stringify(g.a.map(o=>o.goal))')
 run('setMapOrder(false)')
 down(410,100);move(470,100);up(470,100)
 assert.equal(run('JSON.stringify(g.a.map(o=>o.goal))'),original)
 const zoom=run('zoom')
 down(380,110,1);down(440,110,2);move(350,110,1);move(470,110,2);up(350,110,1);up(470,110,2)
 assert.ok(run('zoom')>zoom)
 assert.equal(run('JSON.stringify(g.a.map(o=>o.goal))'),original)
 run('zoom=1;size();base();sel=[]')
 const pos=run('project(S.units(g,0).find(o=>o.k!=="bot"))')
 down(pos.x,pos.y-8);up(pos.x,pos.y-8)
 assert.equal(run('sel.length'),1)
 run('setMapOrder(false)')
 down(pos.x-40,pos.y-40);time+=300;move(pos.x+40,pos.y+30);up(pos.x+40,pos.y+30)
 assert.ok(run('sel.length>0'))
 assert.equal(run('gesture'),null)
 run('S.cmd(g,0,{k:"learn",j:0});use(0)')
 const basePos=run('project(S.home(g,0))')
 down(basePos.x+40,basePos.y);up(basePos.x+40,basePos.y)
 assert.equal(run('aim'),-1);assert.ok(run('mine().cool[0]>0'))
 run('switchInput()');assert.equal(run('touchMode'),false)
})

test('search discovery assets and final authoritative seat after queue cancellation',{timeout:10000},async t=>{
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'}})
 t.after(()=>child.kill())
 const port=String((await once(child.stdout,'data'))[0]).trim().split(' ').at(-1)
 const root='http://127.0.0.1:'+port
 const post=async(action,data)=>{const r=await fetch(root+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});assert.ok(r.ok);return r.json()}
 assert.match(await(await fetch(root+'/robots.txt')).text(),/sitemap.xml/)
 assert.match(await(await fetch(root+'/sitemap.xml')).text(),/nexus-civilizations.onrender.com/)
 const first=await post('quick',{count:2,duo:false,c:0})
 const second=await post('quick',{count:2,duo:false,c:1})
 const secondResponse=await fetch(root+'/api/events?'+new URLSearchParams(second))
 await post('leave',first)
 const third=await post('quick',{count:2,duo:false,c:2})
 const thirdResponse=await fetch(root+'/api/events?'+new URLSearchParams(third))
 async function seat(res){
  const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buff=''
  while(!buff.includes('event: seat\ndata: ')){const {value,done}=await reader.read();assert.ok(!done);buff+=value}
  const n=Number(buff.match(/event: seat\ndata: (\d+)/)[1]);reader.cancel().catch(()=>{});return n
 }
 assert.deepEqual(await Promise.all([seat(secondResponse),seat(thirdResponse)]),[0,1])
})

test('PC and touch precision selection across zoom, maps and drag directions; additive and saved groups',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),noop=()=>{}
 const ctx2d=new Proxy({}, {get:()=>noop,set:()=>true}),els=new Map();let time=0
 function element(){return {style:{setProperty:noop},classList:{toggle:noop},setAttribute:noop,setPointerCapture:noop,getContext:()=>ctx2d,append:noop,animate:noop,remove:noop,hidden:true}}
 const get=id=>{if(!els.has(id))els.set(id,element());return els.get(id)}
 const globals={Sim:S,Art:{Y:.63,icon:noop},document:{getElementById:get,body:element(),addEventListener:noop,createElement:element},
  navigator:{userAgent:'Android'},matchMedia:()=>({matches:true,addEventListener:noop}),innerWidth:844,innerHeight:390,
  performance:{now:()=>time},localStorage:{getItem:()=>null,setItem:noop},requestAnimationFrame:noop,setInterval:noop,setTimeout:()=>0,clearTimeout:noop,console,
  onresize:null,onkeydown:null,onkeyup:null,onmousemove:null,onblur:null}
 const sandbox=vm.createContext(globals),run=script=>vm.runInContext(script,sandbox)
 run(fs.readFileSync('game.js','utf8'))
 get('field').getBoundingClientRect=()=>({left:5,top:8,width:834,height:374})
 get('mini').getBoundingClientRect=()=>({left:0,top:0,width:360,height:156})
 const f=get('field')
 const evt=(x,y,type,id=1,extra={})=>({x,y,clientX:x,clientY:y,pointerId:id,pointerType:type,button:0,shiftKey:false,preventDefault:noop,...extra})
 const gesture=(a,b,type,extra={})=>{
  f.onpointerdown(evt(a.x,a.y,type,1,extra));if(type==='touch'&&!extra.fast)time+=300;f.onpointermove(evt(b.x,b.y,type,1,extra))
  const preview=run('selectionDraft?.length??0')
  f.onpointerup(evt(b.x,b.y,type,1,extra))
  return preview
 }
 for(const type of ['mouse','touch'])for(const civs of [[0,1],[0,1,2,3]] )for(const scale of [.7,1,1.8]){
  run('home=false;online=false;g=S.create(1080,0,0,'+JSON.stringify(civs)+');me=0;cam={x:0,y:0};zoom='+scale+';size();sel=[];visualUnits=null;setMapOrder(false);setAdd(false);')
  run('S.units(g,0).forEach((o,i)=>Object.assign(o,{x:-60+i*60,y:0}));S.units(g,1).forEach((o,i)=>Object.assign(o,{x:-30+i*30,y:0}));')
  const points=run('S.units(g,0).map(o=>project(o))')
  // Select the upper half of two sprites only, not their ground anchors.
  const h=run('S.units(g,0).slice(0,2).map(o=>hitBox(o,viewRect(),'+(type==='touch')+'))')
  const a={x:h[0].cx-2,y:Math.max(h[0].top,h[1].top)+2},b={x:h[1].cx+2,y:Math.min(h[0].cy,h[1].cy)}
  assert.equal(gesture(b,a,type),2,type+' '+scale+' preview')
  assert.equal(run('sel.length'),2)
  assert.ok(run('sel.every(id=>g.a.some(o=>o.id===id&&o.i===0))'))
  assert.equal(run('gesture'),null)
  // Add one more by drag; retain the original two.
  if(type==='touch')run('setAdd(true)')
  const third=points[2]
  gesture({x:third.x-2,y:third.y-25*scale},{x:third.x+2,y:third.y+4},type,{shiftKey:true})
  assert.equal(run('sel.length'),3)
  assert.equal(run('mobileIds(sel).length'),3)
  run('saveGroup(5);sel=[];recallGroup(5)')
  assert.equal(run('sel.length'),3)
  run('S.units(g,0).forEach(o=>o.goal={x:100,y:0});stopUnits()')
  assert.ok(run('S.units(g,0).every(o=>o.goal===null)'))
  // Starting a pinch during a drag must not commit the preview selection or move units.
  if(type==='touch'){
   run('setAdd(false);sel=[]')
   f.onpointerdown(evt(a.x,a.y,type,1));time+=300;f.onpointermove(evt(b.x,b.y,type,1))
   f.onpointerdown(evt(b.x+40,b.y,type,2))
   f.onpointermove(evt(b.x+70,b.y,type,2));f.onpointerup(evt(b.x+70,b.y,type,2));f.onpointerup(evt(b.x,b.y,type,1))
   assert.equal(run('sel.length'),0);assert.equal(run('selectionDraft'),null)
  }
 }
 // Production, placement, target cancel and minimap movement use the same UI paths.
 run('g=S.create(1080,0,0,[0,1]);me=0;home=false;online=false;zoom=1;size();base();setAdd(false);setMapOrder(false);army();')
 run('setTab(0)');assert.equal(run('tab'),0)
 run('send({k:"scout"})');assert.equal(run('mine().q[0].k'),'scout')
 run('setTab(1);cancel();build="bay"')
 const place=run('project({x:-315,y:-73})')
 f.onpointerdown(evt(place.x,place.y,'touch'));f.onpointerup(evt(place.x,place.y,'touch'))
 assert.ok(run('g.a.some(o=>o.k==="bay"&&o.i===0)'))
 assert.equal(run('build'),'')
 run('S.cmd(g,0,{k:"learn",j:0});use(0)')
 gesture({x:400,y:120},{x:470,y:125},'mouse')
 assert.equal(run('aim'),0);assert.equal(run('mine().cool[0]'),0)
 run('cancel();army();setMapOrder(true)')
 get('mini').onpointerdown(evt(190,80,'touch'))
 assert.ok(run('S.units(g,0).some(o=>o.goal)'));assert.equal(run('mapOrder'),false)
 run('setMapOrder(false);army();setAdd(false);')
 const before=run('JSON.stringify(cam)')
 const selectionBefore=run('JSON.stringify(sel)')
 const goalsBefore=run('JSON.stringify(g.a.map(o=>o.goal))')
 f.onpointerdown(evt(420,110,'touch'));time+=100;f.onpointermove(evt(445,110,'touch'));time+=350;f.onpointermove(evt(465,110,'touch'))
 assert.equal(run('gesture.mode'),'pan');assert.equal(run('selectionDraft'),null)
 f.onpointerup(evt(465,110,'touch'));assert.equal(run('JSON.stringify(sel)'),selectionBefore)
 assert.equal(run('JSON.stringify(g.a.map(o=>o.goal))'),goalsBefore)
 f.onpointerdown(evt(520,130,'touch'));time+=300;run('armSelection(gesture)')
 assert.equal(run('gesture.mode'),'box');assert.equal(get('holdIndicator').hidden,false)
 f.onpointercancel();assert.equal(get('holdIndicator').hidden,true);assert.equal(run('gesture'),null)
 f.onpointerdown(evt(520,130,'touch'));time+=300;f.onpointerup(evt(520,130,'touch'))
 assert.equal(run('JSON.stringify(g.a.map(o=>o.goal))'),goalsBefore)
 // On-demand panels are mutually exclusive and do not change selection.
 run('setMapOpen(true)');assert.equal(run('mapOpen'),true)
 run('setStatusOpen(true)');assert.equal(run('mapOpen'),false);assert.equal(run('statusOpen'),true)
 run('setMapOpen(true)');assert.equal(run('statusOpen'),false)
 run('setMapOpen(false)')
 gesture({x:470,y:150},{x:400,y:150},'touch',{fast:true})
 assert.notEqual(run('JSON.stringify(cam)'),before)
})

test('balance: obelisk fires four times at at most 3 enemies, does not hit teammate',()=>{
 const g=duoGame(),p=g.p[0]
 p.lv[3]=1
 const source=S.units(g,0)[0],ally=S.units(g,1)[0]
 Object.assign(source,{x:-195,y:0,cd:100})
 Object.assign(ally,{x:0,y:0,cd:100})
 const targets=[...S.units(g,2),S.units(g,3)[0]]
 for(let j=0;j<targets.length;j++)Object.assign(targets[j],{x:5+j*12,y:0,cd:100,h:500})
 assert.equal(S.cmd(g,0,{k:'cast',j:3,x:0,y:0}),undefined)
 assert.equal(g.zones[0].x,0);assert.equal(p.cool[3],60)
 run(g,7);assert.equal(targets[0].h,500)
 run(g,1);assert.equal(targets[0].h,455);assert.equal(targets[3].h,500)
 run(g,45);assert.equal(targets[0].h,320);assert.equal(targets[1].h,320);assert.equal(targets[2].h,320)
 assert.equal(targets[3].h,500);assert.equal(ally.h,155)
})
test('balance: ultimate damage, healing, guard and dragon amplification',()=>{
 const make=c=>{
  const g=duoGame();g.p[0].c=c;g.p[0].lv[4]=1
  Object.assign(S.units(g,0)[0],{x:-180,y:0,cd:100})
  return g
 }
 let g=make(0),a=S.units(g,1)[0],b=S.units(g,2)[0]
 for(const o of [a,b])Object.assign(o,{x:0,y:0,cd:100})
 assert.equal(S.cmd(g,0,{k:'cast',j:4,x:0,y:0}),undefined)
 assert.equal(g.p[0].cool[4],140);assert.equal(g.zones[0].r,205);assert.equal(g.zones[0].d,18)
 run(g,10);assert.ok(Math.abs(b.h-135)<.001);assert.ok(Math.abs(a.shield-14)<.001)
 g=make(2);a=S.units(g,1)[0];Object.assign(a,{x:0,y:0,cd:100,h:60})
 const building=S.home(g,1);Object.assign(building,{x:0,y:50,h:1000,cd:100})
 g.p[0].cool[0]=10
 assert.equal(S.cmd(g,0,{k:'cast',j:4,x:0,y:0}),undefined)
 run(g,10);assert.ok(Math.abs(a.h-(60+155*.055))<.001)
 assert.ok(Math.abs(building.h-1054)<.001);assert.equal(a.guard,.8);assert.ok(Math.abs(g.p[0].cool[0]-8)<.001)
 g=make(3);g.p[0].lv[1]=1
 assert.equal(S.cmd(g,0,{k:'cast',j:4}),undefined)
 assert.equal(g.p[0].dragon,22);assert.equal(g.p[0].cool[4],145)
 assert.equal(S.cmd(g,0,{k:'cast',j:1,x:-180,y:0}),undefined)
 assert.equal(g.zones[1].power,1.5);assert.equal(g.zones[1].chain,10);assert.ok(Math.abs(g.zones[1].r-208.8)<.001)
 assert.deepEqual(S.skills[1].map(s=>s.slice(1,4)),[[35,116,1],[55,126,4],[45,155,12],[65,95,10],[180,179,15]])
})
test('Indus passive accelerates unit production and repairs buildings after four seconds',()=>{
 const g=S.create(1080,0,0,[2,1]),hq=S.home(g,0)
 hq.h=1000
 assert.equal(S.cmd(g,0,{k:'scout'}),undefined)
 run(g,39);assert.equal(hq.h,1000)
 run(g,1);assert.ok(Math.abs(hq.h-1003.6)<.001)
 run(g,21);assert.ok(g.p[0].q.length===0)
})
test('chat: authenticated team delivery, all broadcast, spam limits, text validation, FFA restrictions',{timeout:12000},async t=>{
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0'}})
 t.after(()=>child.kill())
 const port=String((await once(child.stdout,'data'))[0]).trim().split(' ').at(-1)
 const root='http://127.0.0.1:'+port
 const post=async(action,data)=>{const r=await fetch(root+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return {status:r.status,...await r.json()}}
 const readers=[]
 async function stream(q){
  const r=await fetch(root+'/api/events?'+new URLSearchParams(q))
  const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
  readers.push(reader)
  let buf=''
  return async pred=>{
   while(true){
    while(buf.includes('\n\n')){
     const j=buf.indexOf('\n\n'),msg=buf.slice(0,j);buf=buf.slice(j+2)
     if(msg.startsWith('data: ')){const v=JSON.parse(msg.slice(6));if(pred('state',v))return v}
     if(msg.startsWith('event: chat\ndata: ')){const v=JSON.parse(msg.slice(18));if(pred('chat',v))return v}
    }
    const {value,done}=await reader.read();assert.ok(!done);buf+=value
   }
  }
 }
 t.after(()=>readers.forEach(r=>r.cancel().catch(()=>{})))
 const clients=[],reads=[]
 for(let i=0;i<4;i++){
  const q=await post(i?'join':'create',{c:i,count:4,duo:true,code:clients[0]?.code})
  clients.push(q);reads.push(await stream(q))
 }
 await Promise.all(reads.map(read=>read((type,v)=>type==='state'&&v.p?.length===4)))
 const send=(i,channel,text,extra={})=>post('chat',{...clients[i],channel,text,...extra})
 assert.equal((await send(0,'team','우리 팀만', {i:3})).status,200)
 assert.equal((await send(0,'all','연속 메세지')).status,429)
 assert.equal((await send(1,'all','전체 확인')).status,200)
 const bySeat=await Promise.all(reads.map(async read=>{
  const messages=[]
  await read((type,v)=>{if(type==='chat')messages.push(v);return type==='chat'&&v.text==='전체 확인'})
  return messages
 }))
 assert.deepEqual(bySeat.map(msgs=>msgs.map(m=>m.text)),[['우리 팀만','전체 확인'],['우리 팀만','전체 확인'],['전체 확인'],['전체 확인']])
 assert.equal(bySeat[0][0].i,0)
 assert.equal((await send(2,'invalid','test')).status,400)
 assert.equal((await send(2,'all',' ')).status,400)
 assert.equal((await send(2,'all','a'.repeat(121))).status,400)
 assert.equal((await send(2,'all','https://example.com')).status,400)
 assert.equal((await send(2,'all','010-1234-5678')).status,400)
 assert.equal((await send(2,'all','test',{token:'bad'})).status,403)
 assert.equal((await send(2,'all','<b>안녕하세요</b>')).status,200)
 const a=await post('create',{c:0,count:2,duo:false})
 assert.equal((await post('chat',{...a,channel:'all',text:'대기 중'})).status,400)
 const b=await post('join',{c:1,code:a.code})
 const [ar,br]=await Promise.all([stream(a),stream(b)])
 await Promise.all([ar,br].map(r=>r((type,v)=>type==='state'&&v.p?.length===2)))
 assert.equal((await post('chat',{...a,channel:'team',text:'팀'})).status,400)
 assert.equal((await post('chat',{...a,channel:'all',text:'1대1'})).status,200)
 const msgs=await Promise.all([ar,br].map(r=>r((type,v)=>type==='chat')))
 assert.ok(msgs.every(m=>m.text==='1대1'))
})

test('chat UI: closed by default, team channel, unread, mute, keyboard isolation and reset',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),noop=()=>{}
 const els=new Map(),ctx2d=new Proxy({}, {get:()=>noop,set:()=>true})
 function element(){return {style:{setProperty:noop},classList:{toggle:noop},setAttribute:noop,getContext:()=>ctx2d,append:noop,animate:noop,remove:noop,focus:noop,blur:noop,hidden:true}}
 const get=id=>{if(!els.has(id))els.set(id,element());return els.get(id)}
 const globals={Sim:S,Art:{Y:.63,icon:noop},document:{getElementById:get,body:element(),addEventListener:noop,createElement:element},
 navigator:{userAgent:'Android'},matchMedia:()=>({matches:true,addEventListener:noop}),innerWidth:844,innerHeight:390,
 performance:{now:()=>0},localStorage:{getItem:()=>null,setItem:noop},requestAnimationFrame:noop,setInterval:noop,setTimeout:()=>0,clearTimeout:noop,console,onresize:null,onkeydown:null,onkeyup:null,onmousemove:null,onblur:null}
 const sandbox=vm.createContext(globals),run=x=>vm.runInContext(x,sandbox)
 run(fs.readFileSync('game.js','utf8'))
 run('g=S.create(1080,0,0,[0,1,2,3],true);home=false;online=true;resetChat()')
 assert.equal(get('chatPanel').hidden,true);assert.equal(get('chatToggle').hidden,false)
 assert.equal(run('chatChannel'),'team')
 run('receiveChat({i:1,channel:"team",text:"중앙으로"});receiveChat({i:2,channel:"team",text:"invalid"})')
 assert.equal(run('chatUnread.team'),1)
 assert.match(get('chatToggle').textContent,/1/)
 globals.onkeydown({key:'Enter',preventDefault:noop})
 assert.equal(get('chatPanel').hidden,false);assert.equal(run('chatUnread.team'),0)
 globals.onkeydown({key:'w',target:{closest:()=>true},preventDefault:noop})
 assert.equal(run('keys.w'),undefined)
 get('chatMute').onclick()
 run('receiveChat({i:1,channel:"team",text:"ignored"})')
 assert.equal(run('chatBuffer.team.length'),0)
 globals.onkeydown({key:'Escape',preventDefault:noop})
 assert.equal(get('chatPanel').hidden,true)
 globals.onkeydown({key:'Enter',shiftKey:true,preventDefault:noop})
 assert.equal(run('chatChannel'),'all')
 run('resetChat(false)')
 assert.equal(get('chatToggle').hidden,true)
 assert.equal(run('chatMuted'),false)
})
