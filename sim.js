// Pure fixed-step simulation, shared by the offline client and room server.
const Sim = (() => {
 // name, alloy, energy, health, speed, attack (negative heals), range, seconds, description
 const specs = {
  hq:['지휘 본부',0,0,2700,0,14,125,0,'영역 내 자동 방어 · 병력 보급'],
  mine:['정제소',90,0,420,0,0,0,10,'합금 생산 +1.5/초'],
  solar:['발전소',80,0,360,0,0,0,10,'에너지 +1/초 · 인구 한도 +5'],
  lab:['연구소',125,40,400,0,0,0,14,'시대 발전과 기술 연구 해금'],
  turret:['방어탑',110,45,540,0,18,132,12,'주변 적을 자동으로 공격'],
  bay:['조립 공장',165,80,530,0,0,0,18,'중장갑·지원기 해금 · 생산 가속'],
  bot:['채굴 드론',50,0,75,44,0,0,5,'수정 광맥에서 합금 채집'],
  scout:['스위프트',55,10,105,47,9,68,6,'고속 정찰 · 거점 점령'],
  tank:['아틀라스',120,45,275,25,24,87,12,'중장갑 · 높은 내구도'],
  medic:['오로라',85,60,100,36,-12,82,9,'아군 기체와 건물 자동 수리'],
  ray:['프리즘',145,95,115,32,27,123,14,'긴 사거리 · 낮은 내구도'],
  age:['시대 발전',225,130,0,0,0,0,30,'산업 → 첨단 · 모든 공격력 +15%'],
  power:['출력 강화',160,100,0,0,0,0,20,'공격·수리 성능 +25%'],
  speed:['추진 장치',110,75,0,0,0,0,16,'모든 기체 이동 속도 +25%'],
  auto:['채굴 자동화',140,85,0,0,0,0,18,'드론과 정제소 수확량 +50%']
 }
 const list=Object.keys(specs),builds=list.slice(1,6),troops=list.slice(6,11),tech=list.slice(11)
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 const side=i=>i?1:-1
 const mines=[-1,1].flatMap(d=>[[491,-114],[316,144],[168,-222]].map(([x,y])=>({x:x*d,y:y*d})))
 function land(x,y){return Math.pow(Math.abs(x)/615,3)+Math.pow(Math.abs(y)/379,2.4)<1}
 function spawn(g,i,k,x,y,construction=false){
  const s=specs[k], o={id:++g.uid,i,k,x,y,h:s[3],build:construction?s[7]:0,cd:0}
  g.a.push(o);return o
 }
 function create(duration=1500,ai=1,seed=1){
  const g={uid:0,t:0,duration,ai,seed,a:[],p:[],nodes:[-1,0,1].map(d=>({x:0,y:245*d,own:-1,v:0})),end:null,next:35,logs:[],fx:[],wave:0}
  for(let i=0;i<2;i++){
   const d=side(i)
   g.p.push({m:320,e:140,age:0,score:0,core:0,kills:0,q:[],research:null,ups:[]})
   spawn(g,i,'hq',420*d,0)
   spawn(g,i,'solar',501*d,70*d)
   spawn(g,i,'mine',398*d,-108*d)
   for(let j=0;j<3;j++){
    spawn(g,i,'bot',(460+j*17)*d,(-35-j*10)*d).ore=i*3
    spawn(g,i,'scout',(316+Math.abs(j-1)*16)*d,(j-1)*38)
   }
  }
  return g
 }
 function stat(g,i){
  const army=g.a.filter(o=>o.i===i),count=k=>army.filter(o=>o.k===k&&!o.build).length,p=g.p[i]
  const factor=p.ups.includes('auto')?1.5:1
  return {count,pop:army.filter(o=>troops.includes(o.k)).length,cap:Math.min(45,12+count('solar')*5),
   m:1.2+count('mine')*1.5*factor+(g.nodes[0].own===i?2:0),e:.75+count('solar')+(g.nodes[2].own===i?1.5:0),factor}
 }
 function can(g,i,k){
  if(!list.includes(k)||k==='hq')return '잘못된 명령'
  const p=g.p[i],a=stat(g,i),s=specs[k]
  if(tech.includes(k)){
   if(p.ups.includes(k)||k==='age'&&p.age>=2)return '연구 완료'
   if(!a.count('lab'))return '연구소 필요'
   if(p.research)return '연구 진행 중'
  }
  if(troops.includes(k)){
   if(['tank','medic','ray'].includes(k)&&!a.count('bay'))return '조립 공장 필요'
   if(k==='ray'&&p.age<2)return '첨단 시대 필요'
   if(a.pop+p.q.length>=a.cap)return a.cap===45?'최대 인구 도달':'발전소 필요'
   if(p.q.length>=6)return '생산 대기열 가득 참'
  }
  if(k==='bay'&&!p.age)return '산업 시대 필요'
  if(builds.includes(k)&&g.a.filter(o=>o.i===i&&o.k===k).length>=(['lab','bay'].includes(k)?1:5))return '건설 한도 도달'
  if(p.m<s[1]||p.e<s[2])return '자원 부족'
 }
 function place(g,i,x,y){
  const z={x,y}
  return land(x*1.08,y*1.12)&&g.a.some(o=>o.i===i&&!o.build&&['hq','mine','solar','lab','bay'].includes(o.k)&&dist(z,o)<178)
   &&!g.a.some(o=>!specs[o.k][4]&&dist(o,z)<(o.k==='hq'?90:65))&&![...mines,...g.nodes].some(o=>dist(o,z)<66)
 }
 function cmd(g,i,{k,ids,x,y,target,ore}){
  if(g.end)return '경기 종료'
  const p=g.p[i],pos=Number.isFinite(x)&&Number.isFinite(y)&&land(x,y)
  if(k==='go'||k==='stop'){
   if(!Array.isArray(ids)||(!pos&&k==='go'))return '섬 안을 지정하세요'
   const all=g.a.filter(o=>o.i===i&&specs[o.k][4]&&ids.includes(o.id))
   const enemy=g.a.find(o=>o.id===target&&o.i!==i)
   all.forEach((o,j)=>{
    o.goal=null;o.ore=null;o.target=null
    if(k==='stop')return
    if(o.k==='bot'&&Number.isInteger(ore)&&mines[ore])o.ore=ore
    else if(enemy&&o.k!=='bot'&&o.k!=='medic')o.target=enemy.id
    else{
     const r=Math.sqrt(j)*11,angle=j*2.4
     o.goal={x:x+r*Math.cos(angle),y:y+r*Math.sin(angle)}
     if(!land(o.goal.x,o.goal.y))o.goal={x,y}
    }
   });return
  }
  const err=can(g,i,k)
  if(err)return err
  const s=specs[k]
  if(builds.includes(k)){
   if(!pos||!place(g,i,x,y))return '아군 건물 근처의 빈 땅을 선택하세요'
   spawn(g,i,k,x,y,true)
  }else if(tech.includes(k))p.research={k,left:s[7]}
  else p.q.push({k,left:s[7]})
  p.m-=s[1];p.e-=s[2]
 }
 function log(g,msg){g.logs.unshift({t:g.t,msg});g.logs.length=Math.min(5,g.logs.length)}
 function botTurn(g){
  const p=g.p[1],a=stat(g,1),army=g.a.filter(o=>o.i===1&&troops.includes(o.k)&&o.k!=='bot')
  const order=[['lab',526,-38],['mine',358,91],['bay',322,-56],['solar',451,153],['turret',245,42],['mine',256,-103],['solar',382,-181]]
  for(const [k,x,y] of order){
   if(!g.a.some(o=>o.i===1&&o.x===x&&o.y===y)&&!cmd(g,1,{k,x,y}))break
  }
  if(p.age<2)cmd(g,1,{k:'age'})
  else for(const k of ['power','speed','auto'])if(!cmd(g,1,{k}))break
  if(!p.q.length&&army.length<[0,11,18,27][g.ai]){
   const k=!a.count('bay')?'scout':army.length%5===3?'medic':p.age===2&&army.length%3===1?'ray':'tank'
   cmd(g,1,{k})
  }
  if(g.t>=g.wave){
   g.wave=g.t+[0,42,29,20][g.ai]
   const intruder=g.a.find(o=>!o.i&&dist(o,{x:420,y:0})<165)
   const aim=intruder||(g.t>g.duration*.66?g.nodes[1]:g.drop||g.nodes.filter(n=>n.own!==1)[Math.floor(g.t/50)%2]||g.nodes[1])
   const obj=!intruder&&army.length>=10&&g.t>300&&g.t<g.duration*.65&&g.nodes.every(n=>n.own===1)?{x:-382,y:0}:aim
   cmd(g,1,{k:'go',ids:army.map(o=>o.id),x:obj.x,y:obj.y})
  }
 }
 function finish(g,w,why){g.end={w,why}}
 const dt=.1
 function tick(g){
  if(g.end)return
  g.t=Math.round((g.t+dt)*10)/10
  g.fx=g.fx.filter(f=>g.t-f.t<.36)
  if(g.ai&&Number.isInteger(g.t)&&g.t%[1,10,6,4][g.ai]===0)botTurn(g)
  if(g.t>=g.next){
   const n=Math.floor(g.t/100)+g.seed
   g.drop={x:n%2?137:-137,y:n%4<2?133:-133,until:g.t+65,type:n%3}
   g.next=g.t+100;log(g,['합금 수송선','에너지 캡슐','복구 신호'][g.drop.type]+' 도착')
  }
  if(g.drop&&g.t>g.drop.until)g.drop=null
  const unlocked=g.t>=g.duration*2/3
  if(unlocked&&g.t-dt<g.duration*2/3)log(g,'코어 개방 · 단독 점령으로 동기화')
  for(const [i,p] of g.p.entries()){
   const a=stat(g,i),hq=g.a.find(o=>o.k==='hq'&&o.i===i)
   p.m+=dt*a.m;p.e+=dt*a.e
   if(p.research&&a.count('lab')&&(p.research.left-=dt)<=0){
    if(p.research.k==='age')p.age++
    else p.ups.push(p.research.k)
    log(g,(i?'적색':'청색')+' · '+specs[p.research.k][0]+' 완료');p.research=null
   }
   if(p.q.length&&a.pop<a.cap&&(p.q[0].left-=dt*(a.count('bay')?1.4:1))<=0){
    const o=spawn(g,i,p.q.shift().k,hq.x-65*side(i),hq.y+28)
    if(o.k==='bot')o.ore=i*3
   }
   for(const o of g.a){
    if(o.i!==i||o.h<=0)continue
    if(o.build){o.build=Math.max(0,o.build-dt);continue}
    const [, , ,max,v,atk,range]=specs[o.k]
    let dest=o.goal,locked=g.a.find(z=>z.id===o.target&&z.h>0)
    if(o.ore!=null){
     const m=mines[o.ore],theta=o.id*2.4
     dest={x:m.x+29*Math.cos(theta),y:m.y+29*Math.sin(theta)}
     if(dist(o,m)<40)p.m+=dt*a.factor*(o.ore%3===2?1.8:.85)
    }
    if(locked)dest=locked
    if(atk){
     o.cd-=dt
     let target=null,best=range
     for(const z of g.a){
      if(z===o||z.h<=0||(atk>0?z.i===i:z.i!==i||z.h>=specs[z.k][3]))continue
      const d=dist(o,z)
      if(d<=best||(z===locked&&d<=range)){target=z;best=d;if(z===locked)break}
     }
     if(target){
      if(locked===target)dest=null
      if(o.cd<=0){
       o.cd=o.k==='scout'?.72:1
       target.h=Math.min(specs[target.k][3],target.h-atk*(1+.15*p.age)*(p.ups.includes('power')?1.25:1))
       g.fx.push({t:g.t,x:o.x,y:o.y,u:target.x,v:target.y,i,heal:atk<0,dead:target.h<=0})
       if(target.h<=0){p.kills++;p.score+=4}
      }
     }
    }
    if(v){
     if(dest){
      const d=dist(o,dest),len=v*dt*(p.ups.includes('speed')?1.25:1)
      if(d>2){
       const step=Math.min(1,len/d)
       o.x+=(dest.x-o.x)*step;o.y+=(dest.y-o.y)*step
      }
      else o.goal=null
     }
     for(const z of g.a){
      if(o===z||Math.abs(o.x-z.x)>28)continue
      const d=dist(o,z),r=specs[z.k][4]?16:28
      if(d<r){
       const x=o.x+(d?(o.x-z.x)/d:1)*(r-d)*.28,y=o.y+(d?(o.y-z.y)/d:0)*(r-d)*.28
       if(land(x,y)){o.x=x;o.y=y}
      }
     }
     if(g.drop&&dist(o,g.drop)<38){
      if(!g.drop.type)p.m+=230
      else if(g.drop.type===1)p.e+=180
      else g.a.filter(z=>z.i===i&&z.h>0).forEach(z=>z.h= Math.min(specs[z.k][3],z.h+105))
      log(g,(i?'적색':'청색')+' · 보급 확보');g.drop=null
     }
    }
   }
  }
  g.a=g.a.filter(o=>o.h>0)
  for(let i=0;i<2;i++)if(!g.a.some(o=>o.k==='hq'&&o.i===i))return finish(g,1-i,'상대 본부 파괴')
  for(const n of g.nodes){
   const near=g.a.filter(o=>specs[o.k][4]&&o.k!=='bot'&&dist(o,n)<65)
   const b=near.some(o=>!o.i),r=near.some(o=>o.i)
   n.contested=b&&r
   if(b!==r){
    n.v=clamp(n.v+(r?1:-1),-65,65)
    if(!n.v)n.own=-1
    if(Math.abs(n.v)===65&&n.own<0){n.own=+r;log(g,(r?'적색':'청색')+' · '+(!n.y?'코어':n.y<0?'북부':'남부')+' 점령')}
   }
   if(n.own>=0&&!n.contested){
    const p=g.p[n.own]
    p.score+=dt*(n.y?1:1.5)
    if(!n.y&&unlocked&&(n.own?r:b)&&(p.core=Math.round((p.core+dt)*10)/10)>=90)return finish(g,n.own,'코어 동기화 완료')
   }
  }
  if(g.t>=g.duration){
   const [a,b]=g.p.map(p=>Math.floor(p.score))
   finish(g,a===b?-1:+(a<b),'제한 시간 종료 · 거점 및 교전 점수')
  }
 }
 return {create,tick,cmd,stat,place,land,can,dist,specs,builds,troops,tech,mines,clamp,finish}
})()
if(typeof module!=='undefined')module.exports=Sim
