// NEXUS fixed timestep rules. Server and solo play share all order validation.
const Sim=(()=>{
 const civs=[
  ['이집트','태양의 축복','건설 속도 +15%','#ffcb5e','☀','◈☀◉⬗✴'],
  ['메소포타미아','비옥한 초승달','골드 수입 +15%','#f4a26b','✦','✧◎⚙▥✪'],
  ['인더스','생명의 순환','피격 4초 후 건물 내구도 초당 1% 회복 · 병력 생산 속도 +15%','#65ebce','≈','≋✺✚❀☯'],
  ['황허','천명의 지혜','문명 경험치 +15%','#ff897a','龍','⌁ϟ◇✥龍']
 ]
 // name, cooldown, radius, duration, effect description
 const skills=[
  [['태양의 심판',40,97,1.6,'1초 후 중심에 100, 외곽에 55 피해'],
   ['사막의 분노',50,128,8,'모래 폭풍이 8초간 매초 8 피해 · 적 이속 −30%, 사거리 −25%'],
   ['파라오의 가호',45,120,8,'아군 기체에 최대 체력 25% 보호막'],
   ['태양의 오벨리스크',60,132,6,'지정 지점에 오벨리스크 설치 · 0.8 / 2.3 / 3.8 / 5.3초에 가까운 적 최대 3개에 각각 45 피해'],
   ['라의 강림',140,205,18,'매초 적에게 20 피해 · 아군 보호막 14 재충전 (최대 체력 50%)']],
  [['별의 파동',35,116,1,'중심에서 퍼지는 파동으로 65 피해'],
   ['천체의 인력',55,126,4,'적 기체를 당기고 40% 둔화 · 2초 후 안쪽 60%에 80 피해'],
   ['지구라트의 축복',45,155,12,'건물 피해 20% 감소 · 채집소와 생산소 속도 +25%'],
   ['바빌론의 성벽',65,95,10,'반경 95의 고리 장벽 · 양쪽 기체의 통과 차단'],
   ['바빌론의 권능',180,179,15,'채집소·생산소 속도 +65% · 적 이동 속도 45% 감소']],
  [['범람',29,120,1,'적 기체를 80 밀치고 85 피해'],
   ['계절풍',38,145,8,'돌풍이 1초, 3초, 5초에 각 38 피해 · 적 이속 −35%, 아군 +30%'],
   ['생명의 강',36,145,10,'아군 기체 체력 매초 4% 회복'],
   ['재생의 영역',58,150,12,'아군 기체와 건물 매초 3% 회복 · 받는 피해 20% 감소 · 둔화 해제'],
   ['대순환',145,210,18,'아군 기체 매초 5.5%, 건물 1.5% 회복 · 받는 피해 20% 감소 · 내 일반 스킬 재사용 속도 +100%']],
  [['용의 파동',30,107,1,'55 피해와 8초 표식 · 번개 적중 시 추가 40 피해'],
   ['천둥의 인장',45,144,1.4,'0.6초 후 가까운 적 5개에 번개가 연쇄되어 75 피해'],
   ['비취 결계',45,118,8,'아군 기체에 최대 체력 20% 보호막 · 둔화 해제'],
   ['천명의 보호',65,140,10,'발동 시 적에게 45 피해 · 아군 이속 +15%, 이동 방해 면역'],
   ['천룡의 각성',145,0,22,'일반 스킬 범위 +45% · 효과 계수 +50% · 번개 대상 +5']]
 ]
 const costs=[15,25,20,30,60],ages=['고대','왕국','제국','산업','초월'],xp=[0,310,740,1280,1850]
 const specs={
  hq:['본부',0,0,3600,0,24,143,0,'자동 방어 및 생산'],
  mine:['채집소',145,0,525,0,0,0,12,'골드 +1.5/초'],
  bay:['생산소',180,0,620,0,0,0,16,'병력 생산 가속 · 원거리 해금'],
  turret:['방어탑',185,0,730,0,20,145,14,'주변 자동 방어'],
  bot:['일꾼',60,0,76,44,0,0,6,'광맥 자동 채집'],
  scout:['선봉대',75,0,155,54,13,55,7,'빠른 거점 점령'],
  ray:['광선병',115,0,112,36,20,127,10,'긴 사거리 · 생산소 필요'],
  tank:['중장갑',185,0,340,29,27,83,14,'제국 시대 · 생산소 필요']
 }
 const builds=['mine','bay','turret'],troops=['bot','scout','ray','tank']
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 const land=(x,y,z=1)=>Number.isFinite(x)&&Number.isFinite(y)&&(Math.abs(x)/615/z)**3+(Math.abs(y)/379/z)**2.4<1
 const mobile=o=>specs[o.k][4],ready=o=>!o.build&&o.h>0
 const names=['청색','적색','보라','녹색']
 const palette=(g,i)=>g.duo?([0,3,1,2][i]??i):i
 const home=(g,i)=>g.a.find(o=>o.i===i&&o.k==='hq')
 const units=(g,i)=>g.a.filter(o=>o.i===i&&mobile(o)&&o.k!=='bot')
 const maxRank=(p,j)=>j===4?(p.age>=4?2:p.age>=2?1:0):Math.min(3,p.age+1)
 const skillPower=(p,j)=>1+.25*(p.lv[j]-1)
 const radius=(p,j)=>skills[p.c][j][2]*(p.dragon>0&&j<4?1.45:1)
 const cd=(p,j)=>skills[p.c][j][1]*(1-.1*(p.lv[j]-1))
 function spawn(g,i,k,x,y,build=0){
  const o={id:++g.uid,i,k,x,y,h:specs[k][3],build,cd:0}
  g.a.push(o);return o
 }
 // A hostile cast needs a living combat unit or HQ belonging to the caster.
 const castRange=220
 const restricted=(p,j)=>[0,1,3,4,5,6,8,9,10,11,15,16,18].includes(p.c*5+j)
 function aimInfo(g,i,j,point){
  const limited=restricted(g.p[i],j)
  let source=null,distance=Infinity
  if(limited)for(const o of g.a){
   if(o.i!==i||!ready(o)||!(o.k==='hq'||mobile(o)&&o.k!=='bot'))continue
   const d=dist(o,point)
   if(d<distance){source=o;distance=d}
  }
  const error=!land(point.x,point.y,g.z)?'섬 안을 지정하세요':
   limited&&distance>castRange?'사거리 밖 · 내 본부 주변을 지정하거나 전투 부대를 전진시키세요':''
  return {source,limited,error}
 }
 const team=(g,i)=>g.duo&&i>=0?Math.floor(i/2):i
 const allied=(g,i,j)=>team(g,i)===team(g,j)
 function create(duration=1080,ai=2,seed=0,civs=[0,1],duo=false){
  const four=civs.length===4,z=four?2:1
  const g={duo:four&&duo===true,t:0,a:[],p:[],uid:0,ai,seed,duration,z,fx:[],zones:[],logs:[],next:35,end:null,mines:[],
   nodes:(four?[[0,0],[0,-428],[0,428],[-634,0],[634,0]]:[[0,0],[0,-236],[0,236]]).map(([x,y],j)=>({x,y,core:!j,own:-1,by:-1,v:0}))}
  civs.forEach((c,i)=>{
   const seat=g.duo?[0,2,1,3][i]:i
   const d=seat%2?1:-1,f=four?(seat>=2?1:-1):d,x=d*(four?634:420),y=four?f*428:0
   g.p.push({c,age:0,xp:0,points:1,lv:[0,0,0,0,0],cool:[0,0,0,0,0],m:345,e:100,kills:0,core:0,q:[],wave:15,dragon:0})
   spawn(g,i,'hq',x,y)
   spawn(g,i,'mine',x-14*d,y-114*f)
   g.mines.push({x:x+84*d,y:y+85*f},{x:x-200*d,y:y-78*f})
   for(let j=0;j<3;j++){
    spawn(g,i,'bot',x+d*(40+j*12),y+f*43).ore=i*2
    spawn(g,i,'scout',x-d*(96+Math.abs(j-1)*16),y+36*(j-1))
   }
  })
  return g
 }
 function log(g,msg){g.logs.unshift({t:g.t,msg});g.logs.length=Math.min(g.logs.length,4)}
 function gain(p,n){
  const before=p.xp
  p.xp+=n*(p.c===3?1.15:1)
  p.points+=Math.min(13,Math.floor(p.xp/145))-Math.min(13,Math.floor(before/145))
 }
 function can(g,i,k){
  const p=g.p[i]
  if(!builds.includes(k)&&!troops.includes(k))return '잘못된 명령'
  const army=g.a.filter(o=>o.i===i),count=t=>army.filter(o=>o.k===t).length
  if(builds.includes(k)){
   if(count(k)>=3)return '종류별 최대 3개'
  }else{
   if(p.q.length>=6)return '대기열 가득 참'
   if((k==='ray'||k==='tank')&&!army.some(o=>o.k==='bay'&&ready(o)))return '생산소 필요'
   if(k==='tank'&&p.age<2)return '제국 시대 필요'
   if(count(k)+p.q.filter(q=>q.k===k).length>=(k==='bot'?6:12))return '해당 종류의 생산 한도'
  }
  if(p.m<specs[k][1])return '골드 부족'
 }
 function place(g,i,x,y){
  const z={x,y}
  return land(x*1.08,y*1.12,g.z)&&g.a.some(o=>o.i===i&&ready(o)&&!mobile(o)&&o.k!=='turret'&&dist(z,o)<206)
   &&!g.a.some(o=>!mobile(o)&&dist(o,z)<(o.k==='hq'?93:68))&&![...g.mines,...g.nodes].some(o=>dist(o,z)<73)
 }
 function cmd(g,i,{k,ids,x,y,target,ore,j}){
  const p=g.p[i]
  if(g.end||!p||p.out)return '경기에 참여할 수 없습니다'
  if(k==='age'){
   if(p.age===4||p.xp<xp[p.age+1])return '경험치 부족'
   p.age++;p.evolved=g.t;log(g,names[palette(g,i)]+' · '+ages[p.age]+' 시대 진화');return
  }
  if(k==='learn'||k==='cast'){
   if(!Number.isInteger(j)||j<0||j>4)return '능력 선택 오류'
   if(k==='learn'){
    if(p.lv[j]>=maxRank(p,j))return '시대 제한 또는 최대 레벨'
    if(!p.points)return '스킬 포인트 부족'
    p.lv[j]++;p.points--;return
   }
   if(!p.lv[j]||p.cool[j]>0||p.e<costs[j])return '잠금 · 재사용 대기 또는 에너지 부족'
   if(p.c===3&&j===4)({x,y}=home(g,i))
   const {error}=aimInfo(g,i,j,{x,y})
   if(error)return error
   let [name,,r,d]=skills[p.c][j],power=skillPower(p,j)
   if(p.dragon&&j<4)power*=1.5
   if(p.c===3&&j===4)p.dragon=d*power
   const type=p.c*5+j
   if([1,6,8,11,13,17,18,19].includes(type))d*=power
   g.zones.push({x,y,i,type,power,r:radius(p,j),start:g.t,d,chain:p.dragon?10:5})
   p.e-=costs[j];p.cool[j]=cd(p,j)
   if(j===4)log(g,names[palette(g,i)]+' · '+name)
   return
  }
  if(k==='go'||k==='stop'){
   if(!Array.isArray(ids)||(k==='go'&&!land(x,y,g.z)))return '섬 안을 지정하세요'
   const all=g.a.filter(o=>o.i===i&&mobile(o)&&ids.includes(o.id))
   const enemy=g.a.find(o=>o.id===target&&!allied(g,o.i,i))
   all.forEach((o,l)=>{
    o.goal=null;o.ore=null;o.target=null
    if(k==='stop')return
    if(o.k==='bot'&&Number.isInteger(ore)&&g.mines[ore])o.ore=ore
    else if(enemy&&o.k!=='bot')o.target=enemy.id
    else{
     const r=Math.sqrt(l)*11,angle=l*2.4
     o.goal={x:x+r*Math.cos(angle),y:y+r*Math.sin(angle)}
     if(!land(o.goal.x,o.goal.y,g.z))o.goal={x,y}
    }
   });return
  }
  const err=can(g,i,k)
  if(err)return err
  const s=specs[k]
  if(builds.includes(k)){
   if(!place(g,i,x,y))return '아군 시설 근처 빈 땅을 선택하세요'
   spawn(g,i,k,x,y,s[7])
  }else p.q.push({k,left:s[7]})
  p.m-=s[1]
 }
 const dt=.1
 function hit(g,i,o,n,from,kind=from?.k){
  if(o.h<=0||allied(g,i,o.i))return
  if(o.k==='bot'&&typeof kind==='number')n*=.45
  n*=o.guard||1
  const block=Math.min(o.shield||0,n)
  if(block)o.shield-=block
  o.h-=n-block;o.last=g.t
  if(o.h<=0){g.p[i].kills++;gain(g.p[i],mobile(o)?8:32)}
  if(from)g.fx.push({t:g.t,x:from.x,y:from.y,u:o.x,v:o.y,i,kind,guard:!!block,dead:o.h<=0})
 }
 function move(g,o,x,y){
  if(!land(x,y,g.z))return
  for(const z of g.zones)if(z.type===8&&(dist(z,o)<z.r)!==(dist(z,{x,y})<z.r))return
  o.x=x;o.y=y
 }
 function zones(g){
  g.zones=g.zones.filter(z=>g.t-z.start<=z.d)
  for(const o of g.a){
   o.guard=o.speed=o.prod=o.sight=1;o.immune=false
   if(o.until<=g.t)o.shield=0
  }
  for(const p of g.p)p.haste=1
  for(const z of g.zones){
   const {i,type:t,power:v,r}=z,age=g.t-z.start
   if(t===14)g.p[i].haste=1+v
   if(t===19)continue
   const near=g.a.filter(o=>dist(z,o)<=r&&o.h>0)
   for(const o of near){
    const max=specs[o.k][3],unit=mobile(o)
    if(!allied(g,o.i,i))continue
    if((t===2||t===17)&&unit&&!z.done){
     o.shield=Math.max(o.shield||0,max*(t===2?.25:.2)*v);o.until=g.t+z.d
     if(t===17)o.pure=o.until
    }
    if(t===4){o.shield=Math.min(max*.5,(o.shield||0)+14*dt*v);o.until=g.t+3}
    if(t===7&&!unit){o.guard*=.8;o.prod*=1+.25*v}
    if(t===9&&!unit)o.prod*=1+.65*v
    if(t===11)o.speed*=1.3
    if(t===13||t===18||o.pure>g.t)o.immune=true
    if(t===18)o.speed*=1.15
    if(t===13||t===14)o.guard*=.8
    if(t===13||t===14||unit&&t===12)o.h=Math.min(max,o.h+max*dt*v*(t===13?.03:t===12?.04:unit?.055:.015))
   }
  }
  for(const z of g.zones){
   const {i,type:t,power:v,r}=z,age=g.t-z.start
   if(age<(t===0?1:t===16?.6:0)-.001)continue
   let enemies=g.a.filter(o=>!allied(g,o.i,i)&&o.h>0&&dist(o,z)<=r)
   if(t===16||t===3)enemies.sort((a,b)=>dist(a,z)-dist(b,z))
   const tenth=Math.round(age*10)
   const pulse=t===6?tenth===20:t===3?[8,23,38,53].includes(tenth):t===11&&[10,30,50].includes(tenth)
   let from=z
   for(const o of t===16?enemies.slice(0,z.chain):t===3?enemies.slice(0,3):enemies){
    const d=dist(z,o),mov=mobile(o)&&!o.immune&&!(o.pure>g.t)
    if(!z.done){
     if(t===0)hit(g,i,o,(d<r*.52?100:55)*v,z,t)
     if(t===5||t===10||t===15)hit(g,i,o,(t===5?65:t===10?85:55)*v,z,t)
     if(t===15){o.mark=i;o.markEnd=g.t+8}
     if(t===16){hit(g,i,o,(75+(o.mark===i&&o.markEnd>g.t?40:0))*v,from,16);from=o}
    }
    if(t===3&&pulse)hit(g,i,o,45*v,z,t)
    if(t===4)hit(g,i,o,20*dt*v,null,t)
    if(t===1)hit(g,i,o,8*dt,null,t)
    if(t===6&&pulse&&d<=r*.6)hit(g,i,o,80*v,z,t)
    if(t===11&&pulse)hit(g,i,o,38*v,z,t)
    if(t===18&&!z.done)hit(g,i,o,45*v,z,t)
    if(t===1)o.sight=.75
    if(!mov)continue
    if(t===1||t===6||t===9||t===11)o.speed*=t===1?.7:t===6?.6:t===9?1-.45*v:.65
    if((t===6||t===10&&!z.done)&&d>0){
     const f=t===6?-Math.min(5,d)/d:80/d
     move(g,o,o.x+(o.x-z.x)*f,o.y+(o.y-z.y)*f)
    }
   }
   z.done=true
  }
 }
 function think(g,i){
  const p=g.p[i],h=home(g,i),army=units(g,i),own=g.a.filter(o=>o.i===i)
  const order=data=>cmd(g,i,data)
  order({k:'age'})
  for(const j of [4,0,2,1,3])if(p.points)order({k:'learn',j})
  for(const [k,dx,dy] of [['bay',-110,70],['mine',85,-80],['turret',-178,3]]){
   if(!own.some(o=>o.k===k))order({k,x:h.x+dx*Math.sign(h.x),y:h.y+dy*(Math.sign(h.y)||Math.sign(h.x))})
  }
  if(!p.q.length&&army.length<[0,9,15,22][g.ai]){
   const k=army.length%4===0&&p.age>=2?'tank':army.length%3===2?'ray':'scout'
   if(order({k})&&p.m>220)order({k:'scout'})
  }
  const intruder=g.a.find(o=>!allied(g,o.i,i)&&dist(o,h)<190)
  const rivals=g.a.filter(o=>!allied(g,o.i,i)&&o.k==='hq').sort((a,b)=>dist(a,h)-dist(b,h))
  const base=rivals[(i+Math.floor(g.t/130))%rivals.length]
  if(g.t>=p.wave||intruder){
   p.wave=g.t+[0,32,23,15][g.ai]
   const alternatives=g.nodes.filter(n=>!allied(g,n.own,i)).sort((a,b)=>dist(a,h)-dist(b,h))
   const objective=intruder||(g.t>=g.duration*2/3?g.nodes[0]:g.t>280&&army.length>=8&&base?base:g.drop||alternatives[0]||g.nodes[0])
   order({k:'go',ids:army.map(o=>o.id),x:objective.x,y:objective.y,target:objective.id})
  }
  const foe=intruder||g.a.find(o=>!allied(g,o.i,i)&&army.some(a=>dist(a,o)<130))
  if(foe){
   const friend=army.find(a=>dist(a,foe)<140)||h
   for(const j of [4,0,2,1,3]){
    const point=restricted(p,j)?foe:friend
    if(!order({k:'cast',j,x:point.x,y:point.y}))break
   }
  }
 }
 function economy(g,i){
  const p=g.p[i],h=home(g,i)
  let income=1.4,rate=0
  for(const o of g.a){
   if(o.i!==i||o.h<=0)continue
   if(o.build){
    o.build=Math.max(0,o.build-dt*(p.c===0?1.15:1))
    if(!o.build)gain(p,25)
   }else{
    if(o.k==='mine')income+=1.5*o.prod
    if(o.k==='bay')rate+=.28*o.prod
    if(o.ore!=null&&dist(o,g.mines[o.ore])<40)income+=o.ore%2?1.4:.85
    if(p.c===2&&!mobile(o)&&g.t-(o.last||0)>=4)o.h=Math.min(specs[o.k][3],o.h+specs[o.k][3]*.01*dt)
   }
  }
  income+=g.nodes.filter(n=>!n.core&&allied(g,n.own,i)&&!n.contested).length*1.4
  p.income=income*(p.c===1?1.15:1)
  p.m+=p.income*dt;p.e=Math.min(100,p.e+1.5*dt)
  gain(p,dt*(.88+p.income*.1))
  p.dragon=Math.max(0,p.dragon-dt)
  p.cool=p.cool.map((n,j)=>Math.max(0,n-dt*(j===4?1:p.haste)))
  if(p.q.length&&(p.q[0].left-=dt*(1+rate+.08*p.age)*h.prod*(p.c===2?1.15:1))<=0){
   const o=spawn(g,i,p.q.shift().k,h.x-65*Math.sign(h.x),h.y+27)
   if(o.k==='bot')o.ore=i*2
  }
 }
 function act(g,o){
  if(!ready(o))return
  const p=g.p[o.i],s=specs[o.k]
  let dest=o.goal,locked=o.target&&g.a.find(z=>z.id===o.target&&z.h>0)
  if(o.ore!=null){
   const m=g.mines[o.ore],a=o.id*2.4
   dest={x:m.x+29*Math.cos(a),y:m.y+29*Math.sin(a)}
  }
  if(locked)dest=locked
  if(s[5]){
   o.cd-=dt
   let target=null,best=s[6]*o.sight
   if(locked&&dist(o,locked)<=best)target=locked
   else if(o.cd<=0)for(const z of g.a){
    if(allied(g,z.i,o.i)||z.h<=0||Math.abs(z.x-o.x)>best)continue
    const d=dist(o,z)
    if(d<=best){target=z;best=d}
   }
   if(target){
    if(locked===target)dest=null
    if(o.cd<=0){o.cd=1;hit(g,o.i,target,s[5]*(1+.09*p.age),o)}
   }
  }
  if(!s[4])return
  if(dest){
   const d=dist(o,dest),step=Math.min(1,s[4]*dt*o.speed/d)
   if(d>2)move(g,o,o.x+(dest.x-o.x)*step,o.y+(dest.y-o.y)*step)
   else o.goal=null
  }
  for(const z of g.a){
   if(o===z||Math.abs(o.x-z.x)>27||Math.abs(o.y-z.y)>27)continue
   const d=dist(o,z),r=mobile(z)?16:27
   if(d<r)move(g,o,o.x+(d?(o.x-z.x)/d:1)*(r-d)*.27,o.y+(d?(o.y-z.y)/d:0)*(r-d)*.27)
  }
  if(g.drop&&dist(o,g.drop)<38){
   if(g.drop.type===0)p.m+=220
   else if(g.drop.type===1)p.e=100
   else g.a.filter(a=>a.i===o.i&&a.h>0).forEach(a=>a.h=Math.min(specs[a.k][3],a.h+110))
   gain(p,50);g.drop=null;log(g,names[palette(g,o.i)]+' · 보급 확보')
  }
 }
 function finish(g,w,why){g.end={w,why}}
 function eliminate(g,i,defer=false){
  if(g.end||g.p[i].out)return
  g.p[i].out=true
  g.a=g.a.filter(o=>o.i!==i);g.zones=g.zones.filter(o=>o.i!==i)
  const partner=g.duo?g.p.findIndex((p,j)=>!p.out&&allied(g,i,j)):-1
  for(const n of g.nodes)if(n.own===i||n.by===i){
   if(partner<0)Object.assign(n,{own:-1,by:-1,v:0})
   else{
    if(n.own===i)n.own=partner
    if(n.by===i)n.by=partner
   }
  }
  log(g,names[palette(g,i)]+' 탈락')
  if(!defer)checkVictory(g)
 }
 function checkVictory(g){
  const first=g.p.findIndex(p=>!p.out)
  if(first<0)finish(g,-1,'모든 본부 파괴')
  else if(g.p.every((p,i)=>p.out||allied(g,first,i)))finish(g,first,g.duo?'상대 팀 전멸':'최후의 문명')
 }
 function capture(g,n){
  const near=new Set(g.a.filter(o=>mobile(o)&&o.k!=='bot'&&dist(o,n)<65).map(o=>o.i))
  n.contested=new Set([...near].map(i=>team(g,i))).size>1
  if(!near.size||n.contested)return
  const [i]=near,p=g.p[i]
  if(!allied(g,n.by,i)&&n.v>0){
   if(!--n.v)n.own=n.by=-1
   return
  }
  if(!allied(g,n.by,i))n.by=i
  n.v=Math.min(65,n.v+1)
  if(n.v===65&&!allied(g,n.own,i)){
   n.own=i;gain(p,n.core?65:35);log(g,names[palette(g,i)]+' · '+(n.core?'코어':'거점')+' 점령')
  }
  if(allied(g,n.own,i)){
   for(const a of near)gain(g.p[a],dt*.3)
   if(n.core&&g.t>=g.duration*2/3){
    p.core=Math.round((p.core+dt)*10)/10
    if(g.duo)g.p[i^1].core=p.core
    if(p.core>=90)finish(g,i,'코어 동기화 완료')
   }
  }
 }
 function tick(g){
  if(g.end)return
  g.t=Math.round((g.t+dt)*10)/10
  g.fx=g.fx.filter(f=>g.t-f.t<.54)
  if(g.t>=g.next){
   const n=Math.floor(g.t/100)+g.seed
   g.drop={x:(n%2?137:-137)*g.z,y:(n%4<2?133:-133)*g.z,until:g.t+65,type:n%3}
   g.next=g.t+100;log(g,['골드','에너지','수리'][g.drop.type]+' 보급 도착')
  }
  if(g.drop&&g.t>g.drop.until)g.drop=null
  if(g.t===g.duration*2/3)log(g,g.duo?'코어 개방 · 팀 점령 90초 누적':'코어 개방 · 단독 점령 90초 누적')
  zones(g)
  for(let i=0;i<g.p.length;i++){
   if(g.p[i].out)continue
   economy(g,i)
   if(i&&g.ai&&g.t%[1,9,5,3][g.ai]===0)think(g,i)
  }
  for(const o of g.a)act(g,o)
  g.a=g.a.filter(o=>o.h>0)
  for(let i=0;i<g.p.length;i++)if(!home(g,i))eliminate(g,i,true)
  checkVictory(g)
  if(g.end)return
  for(const n of g.nodes)capture(g,n)
  if(!g.end&&g.t>=g.duration){
   const sides=new Map()
   g.p.forEach((p,i)=>{
    if(!g.duo&&p.out)return
    const key=team(g,i)
    if(!sides.has(key))sides.set(key,{i,core:p.core,xp:0})
    const side=sides.get(key)
    if(!p.out)side.i=i
    side.xp+=p.xp
   })
   const order=[...sides.values()].sort((a,b)=>b.core-a.core||b.xp-a.xp)
   const [a,b]=order
   finish(g,a.core===b.core&&Math.floor(a.xp)===Math.floor(b.xp)?-1:a.i,'제한 시간 · 코어 동기화 > 경험치')
  }
 }
 return {palette,team,allied,castRange,restricted,aimInfo,create,tick,cmd,place,can,dist,land,clamp,specs,builds,troops,civs,skills,costs,ages,xp,home,units,maxRank,radius,cd,eliminate,names}
})()
if(typeof module!=='undefined')module.exports=Sim
