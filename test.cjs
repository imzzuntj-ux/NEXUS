const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const S=require('./sim')
function run(g,n){for(let j=0;j<n&&!g.end;j++)S.tick(g)}
function troops(g,i){return g.a.filter(o=>o.i===i&&o.k==='scout')}
test('economy, construction, unlocks and research',()=>{
 const g=S.create(600,0)
 assert.ok(S.cmd(g,0,{k:'age'}))
 assert.ok(S.cmd(g,0,{k:'lab',x:-420,y:0}))
 assert.equal(g.p[0].m,320)
 assert.equal(S.cmd(g,0,{k:'lab',x:-526,y:38}),undefined)
 run(g,180)
 assert.ok(g.p[0].m>250)
 assert.equal(S.cmd(g,0,{k:'age'}),undefined)
 run(g,460)
 assert.equal(g.p[0].age,1)
 assert.equal(S.cmd(g,0,{k:'bay',x:-322,y:56}),undefined)
 run(g,260)
 assert.equal(S.cmd(g,0,{k:'tank'}),undefined)
 run(g,100)
 assert.ok(g.a.some(o=>o.k==='tank'))
})
test('orders cannot move opposing units or place buildings off land',()=>{
 const g=S.create(600,0)
 S.cmd(g,0,{k:'go',x:0,y:0,ids:g.a.map(o=>o.id)})
 assert.ok(troops(g,1).every(o=>!o.goal))
 assert.ok(S.cmd(g,0,{k:'mine',x:NaN,y:0}))
 assert.ok(S.cmd(g,1,{k:'solar',x:700,y:0}))
})
test('opposed capture pauses synchronization; relief allows a core win',()=>{
 const g=S.create(600,0)
 for(const i of [0,1])S.cmd(g,i,{k:'go',x:0,y:0,ids:troops(g,i).map(o=>o.id)})
 g.t=400;run(g,85)
 assert.equal(g.nodes[1].contested,true)
 assert.equal(g.p[0].core,0)
 g.a=g.a.filter(o=>o.i===0||o.k!=='scout')
 run(g,1050);assert.equal(g.end.w,0);assert.match(g.end.why,/코어/)
})
test('supply pickup, territory scoring and time limit',()=>{
 const g=S.create(600,0)
 run(g,351);assert.ok(g.drop)
 const o=troops(g,0)[0];o.x=g.drop.x;o.y=g.drop.y
 run(g,1);assert.ok(!g.drop)
 o.x=0;o.y=-245;run(g,70);assert.equal(g.nodes[0].own,0)
 g.t=599;run(g,10);assert.equal(g.end.w,0)
})
test('AI advances and game reaches its conclusion',()=>{
 const g=S.create(600,2)
 run(g,6000);assert.ok(g.end);assert.equal(g.p[1].age,2)
})
test('two HTTP clients receive matching state, orders, surrender and room limits',{timeout:10000},async t=>{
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
 const a=await (await post('create')).json(),first=await stream(a)
 const b=await (await post('join',{code:a.code})).json(),second=await stream(b)
 assert.equal((await post('join',{code:a.code})).status,400)
 assert.equal((await post('order',{...b,token:'invalid'})).status,403)
 assert.ok((await post('order',{...a,order:{k:'scout'}})).ok)
 const states=await Promise.all([first,second].map(next=>next(g=>g.p[0].q.length)))
 assert.deepEqual(states[0],states[1])
 await post('leave',b)
 assert.equal((await first(g=>g.end)).end.w,0)
})
