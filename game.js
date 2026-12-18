'use strict'
const $=id=>document.getElementById(id)
const field=$('field'),ctx=field.getContext('2d'),S=Sim,Y=Art.Y
const colors=['#76e5ff','#ff927f','#ffdc84'],ages=['정착','산업','첨단']
let g=S.create(),me=0,home=true,online=false,paused=false,screenName='',zoom=1,cam={x:-420,y:0},sel=[],tab=0,build='',pointer={x:0,y:0},drag=null
let squads={},rate=1,keys={},last=0,acc=0,muted=false,sound,toastTimer,revision='',endShown=false
const world=(x,y)=>({x:cam.x+(x/innerWidth-.5)*field.width,y:cam.y+(y/innerHeight-.5)*field.height/Y})
const project=o=>({x:innerWidth*(.5+(o.x-cam.x)/field.width),y:innerHeight*(.5+(o.y-cam.y)*Y/field.height)})
const clock=t=>[Math.floor(Math.max(0,t)/60),Math.floor(Math.max(0,t)%60)].map(n=>String(n).padStart(2,'0')).join(':')
const mine=()=>g.p[me]
function size(){
 let scale=home?Math.max(innerWidth/698,innerHeight/490):Math.max(.8,Math.min(innerWidth/720,innerHeight/390))*zoom
 field.width=Math.round(innerWidth/scale);field.height=Math.round(innerHeight/scale)
 if(home)cam={x:-420-.215*field.width,y:-24}
}
onresize=size;size()
function focusAt(o){cam={x:S.clamp(o.x,-540,540),y:S.clamp(o.y,-318,318)}}
function soundFx(f=570,d=.09,vol=.032){
 if(muted||!sound)return
 let a=sound.createOscillator(),v=sound.createGain(),t=sound.currentTime
 a.type='triangle';a.frequency.value=f;a.frequency.exponentialRampToValueAtTime(f*.7,t+d)
 v.gain.value=vol;v.gain.exponentialRampToValueAtTime(.0001,t+d);a.connect(v);v.connect(sound.destination);a.start(t);a.stop(t+d)
}
document.addEventListener('pointerdown',e=>{
 if(!sound&&window.AudioContext)sound=new AudioContext()
 if(e.target.closest('button'))soundFx()
},true)
$('audio').onclick=()=>{$('audio').textContent=(muted=!muted)?'×':'♫';if(!muted)soundFx()}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('전체 화면을 지원하지 않는 환경입니다')}}
function toast(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2200)}
function logo(){
 const a=$('logo').getContext('2d')
 const shapes=[
 [0,86,0,0,23,0,65,53,65,0,86,0,86,86,64,86,21,33,21,86],
 [103,0,183,0,183,18,125,18,125,33,175,33,175,51,125,51,125,68,183,68,183,86,103,86],
 [195,0,222,0,294,86,266,86],
 [194,86,222,86,294,0,266,0],
 [307,0,329,0,329,61,336,68,363,68,370,61,370,0,392,0,392,69,375,86,324,86,307,69],
 [427,0,496,0,496,18,434,18,430,22,430,31,434,34,484,34,499,48,499,71,484,86,409,86,409,68,473,68,477,64,477,55,473,52,424,52,408,37,408,16]]
 shapes.forEach((s,j)=>{a.fillStyle=j===2||j===3?'#ffca59':'#f6f5e8';a.beginPath();for(let i=0;i<s.length;i+=2)a.lineTo(s[i],s[i+1]);a.fill()})
}
logo()
function modal(t,body,name){
 screenName=name;keys={};drag=null;$('selectBox').hidden=true
 $('overlay').hidden=false;$('modal').innerHTML='<h2>'+t+'</h2>'+body
}
function closeModal(){screenName='';$('overlay').hidden=true;paused=false;last=performance.now()}
function setup(){
 modal('싱글 플레이',`<label>AI 난이도</label><select id="difficulty"><option value="1">쉬움</option><option value="2" selected>보통</option><option value="3">어려움</option></select>
 <label>경기 시간</label><select id="duration"><option value="600">속전속결 · 10분</option><option value="1500" selected>표준 · 25분</option><option value="1800">장기전 · 30분</option></select>
 <p>전투 부대로 거점을 점령하세요. 상대 본부를 파괴하거나 후반에 중앙 코어를 누적 90초간 단독 점령하면 승리합니다.</p>
 <button class="primary" id="start">전투 시작　▶</button><button id="back">돌아가기</button>`,'setup')
 $('start').onclick=()=>start(S.create(+$('duration').value,+$('difficulty').value,Math.floor(Math.random()*100)),0,false)
 $('back').onclick=closeModal
}
$('single').onclick=setup
function start(state,i,net){
 closeModal();home=false;online=net;squads={};g=state;me=i;rate=1;acc=0;zoom=1;endShown=false;build='';revision=''
 $('home').hidden=true;$('hud').hidden=false;$('pause').hidden=false
 size();base();army();setTab(0);refresh();soundFx(830,.4)
 toast('F 전투 부대 선택  ·  미니맵 우클릭으로 거점 이동')
}
function menu(){
 if(online||session)leave()
 closeModal();home=true;online=false;g=S.create();sel=[];build='';$('labels').innerHTML='';$('toast').hidden=true
 $('home').hidden=false;$('hud').hidden=true;$('pause').hidden=true;size()
}
function guide(){
 modal('플레이 가이드',`<p><b>첫 1분</b><br>드론은 자동으로 채굴을 시작합니다. F로 전투 부대를 선택하고 미니맵의 거점을 우클릭하세요. 연구소 건설 후 시대를 발전시키고 조립 공장에서 중장갑을 해금하세요.</p>
 <p><b>조작</b><br>좌클릭·드래그로 선택하고 우클릭으로 이동, 공격, 채굴을 지시합니다. Shift로 추가 선택합니다. Ctrl + 숫자로 부대를 저장하고 숫자로 불러옵니다. 드론은 멀리 있는 두 안쪽 광맥에서 합금을 더 많이 채굴합니다.<br>WASD 또는 가운데 버튼 드래그로 화면 이동, 휠로 확대, H로 본부, Space로 중앙에 이동합니다. Q·E·R로 생산·건설·연구를 전환합니다. Esc는 취소 또는 메뉴입니다.</p>
 <p><b>거점과 보급</b><br>전투 기체가 단독으로 6.5초 머물면 거점을 점령합니다. 북부는 합금, 남부는 에너지, 중앙은 더 많은 점수를 줍니다. 노란 보급 지점에 먼저 도착하면 자원이나 수리 보너스를 받습니다.</p>
 <p><b>승리</b><br>상대 본부 파괴 또는 경기 마지막 ⅓ 구간에 중앙에서 단독 점령 90초 누적. 시간 종료 시 거점 점수와 격파 점수의 합으로 결정합니다.</p><button id="back">돌아가기</button>`,'guide')
 $('back').onclick=home?closeModal:pause
}
$('guide').onclick=guide
function pause(){
 if(home||g.end)return
 paused=!online
 modal(online?'대전 진행 중':'일시 정지',`<button class="primary" id="resume">계속하기</button>`+(online?'<p>온라인 경기는 메뉴를 열어도 계속 진행됩니다.</p>':'<button id="speed">진행 속도 ×'+rate+'</button>')+'<button id="how">플레이 가이드</button><button id="quit">경기 포기</button>','pause')
 $('resume').onclick=closeModal;$('how').onclick=guide
 if(!online)$('speed').onclick=()=>{rate=rate===4?1:rate*2;pause()}
 $('quit').onclick=()=>{
  modal('경기를 포기할까?','<button id="stay">계속하기</button><button id="exit">포기하고 메인으로</button>','quit')
  $('stay').onclick=closeModal;$('exit').onclick=menu
 }
}
$('pause').onclick=pause
function result(){
 endShown=true;const p=mine(),win=g.end.w===me
 modal(g.end.w<0?'무승부':win?'승리':'패배',`<p>${g.end.why} · ${clock(g.t)}</p><p>최종 점수　<b>${Math.floor(p.score)} 대 ${Math.floor(g.p[1-me].score)}</b><br>격파 수　${p.kills}<br>코어 동기화　${Math.floor(p.core)}초</p><button class="primary" id="exit">메인으로</button>`,'result')
 $('exit').onclick=menu;soundFx(win?960:180,.8)
}
function base(){focusAt({x:me?277:-277,y:27})}
function army(){build='';sel=g.a.filter(o=>o.i===me&&S.troops.includes(o.k)&&o.k!=='bot').map(o=>o.id);if(!sel.length)toast('전투 기체가 없습니다')}
$('base').onclick=base;$('all').onclick=army;$('score').onclick=()=>focusAt(g.nodes[1])
function send(order){
 if(online){request('order',{...session,order}).catch(e=>toast(e.message));return true}
 const error=S.cmd(g,me,order);if(error)toast(error)
 return !error
}
const groups=[S.troops,S.builds,S.tech]
function setTab(n){
 tab=n;build='';$('tabs').innerHTML='';$('actions').innerHTML=''
 ;['생산  Q','건설  E','연구  R'].forEach((t,j)=>{
  const b=document.createElement('button');b.textContent=t;b.className=j===tab?'on':'';b.onclick=()=>setTab(j);$('tabs').append(b)
 })
 for(const k of groups[n]){
  const s=S.specs[k],b=document.createElement('button');b.id='a_'+k
  b.innerHTML=(n===2?'<b>'+['↑','✦','»','◇'][S.tech.indexOf(k)]+'</b>':'<canvas width="72" height="60"></canvas>')+s[0]+'<small>♦ '+s[1]+'　<em>ϟ '+s[2]+'</em></small>'
  if(n!==2)Art.icon(b.firstChild,k,me)
  b.onmouseenter=()=>{const err=S.can(g,me,k);$('desc').innerHTML=s[8]+' · '+s[7]+'초'+(err?'　<b>'+err+'</b>':'')}
  b.onmouseleave=hint
  b.onclick=()=>{
   const err=S.can(g,me,k)
   if(err)return toast(err)
   if(n===1){build=k;hint();return}
   if(send({k}))toast(s[0]+(n===2?' 연구 시작':' 생산 예약'))
  }
  $('actions').append(b)
 }
 hint()
}
function hint(){
 $('desc').textContent=build?'빈 땅 좌클릭으로 배치 · 우클릭 취소':[
 '좌클릭·드래그 선택　 /　 우클릭 이동·공격·채굴',
 '건물을 선택하고 아군 시설 주변에 배치하세요',
 '연구소에서 기술을 개발하세요 · 시대 발전 2단계'][tab]
}

function refresh(){
 const p=mine(),a=S.stat(g,me),other=g.p[1-me]
 sel=sel.filter(id=>g.a.some(o=>o.id===id))
 const n=g.a.filter(o=>o.i===me&&o.ore!=null&&S.dist(o,S.mines[o.ore])<40).reduce((v,o)=>v+(o.ore%3===2?1.8:.85)*a.factor,0)
 $('stats').innerHTML=`<span title="합금"><i></i>${Math.floor(p.m)} <small>+${(a.m+n).toFixed(1)}</small></span><span title="에너지"><i></i>${Math.floor(p.e)} <small>+${a.e.toFixed(1)}</small></span><span title="인구">♟ ${a.pop}/${a.cap}</span>`
 $('score').innerHTML=`<span style="color:${colors[me]}">나 ${Math.floor(p.score)}</span> ${clock(g.duration-g.t)}${rate>1?' ×'+rate:''} <span style="color:${colors[1-me]}">${Math.floor(other.score)} 적</span>`
 const left=g.duration*2/3-g.t
 $('obj').innerHTML=`<strong>${ages[p.age]} 시대</strong>　${online?'1 vs 1':'AI '+['','쉬움','보통','어려움'][g.ai]}<br>${left>0?'코어 개방까지 '+clock(left):'코어 '+Math.floor(p.core)+' / 90초 · 적 '+Math.floor(other.core)+'초'}<br>거점 ${g.nodes.filter(z=>z.own===me).length} / 3　·　격파 ${p.kills}`+(g.drop?`<button id="drop">◆ ${['합금','에너지','수리'][g.drop.type]} 보급 ${clock(g.drop.until-g.t)} ↗</button>`:'')
 if(g.drop)$('drop').onpointerdown=()=>focusAt(g.drop)
 let item=g.logs[0]
 $('notice').textContent=item&&g.t-item.t<4?item.msg:g.fx.some(f=>f.i!==me&&!f.heal&&Math.abs(f.u-(me?420:-420))<55&&Math.abs(f.v)<55)?'본부 교전 중 · H로 이동':''
 const active=g.a.find(o=>sel.includes(o.id)),time=t=>Math.ceil(t)+'초'
 const title=sel.length>1?sel.length+'기 선택':active?S.specs[active.k][0]+' · '+Math.ceil(active.h)+' HP':'선택 없음'
 const task=p.q[0],rs=p.research
 $('info').innerHTML='<strong>'+title+'</strong><br>'+(active?.build?'건설 중 '+time(active.build):task?'생산 '+S.specs[task.k][0]+' '+(a.pop>=a.cap?'인구 부족':time(task.left/(a.count('bay')?1.4:1)))+' ('+p.q.length+')':'생산 대기 중')+'<br><mark>'+(rs?S.specs[rs.k][0]+' '+(a.count('lab')?time(rs.left):'연구소 필요'):'연구 대기 중')+'</mark><br><button id="halt">정지 X</button>　<button id="bots">드론 C</button>'
 $('halt').onpointerdown=()=>send({k:'stop',ids:sel});$('bots').onpointerdown=selectBots
 for(const k of groups[tab])$('a_'+k).className=S.can(g,me,k)?'locked':build===k?'on':''
 if(g.fx.some(f=>g.t-f.t<.12))soundFx(g.fx.some(f=>f.dead)?85:170,.13,.018)
 if(g.end&&!endShown)result()
}
function selectBots(){sel=g.a.filter(o=>o.i===me&&o.k==='bot').map(o=>o.id);build=''}
function labels(){
 const ns=g.drop?[...g.nodes,g.drop]:g.nodes
 const html=ns.map((n,i)=>{
  const p=project(n),s=innerHeight/field.height
  const name=['북부 정제소','NEXUS CORE','남부 발전소','보급'][i]
  const progress=n.contested?' · 경합':Math.abs(n.v)<65&&n.v?' '+Math.floor(Math.abs(n.v)/.65)+'%':''
  return '<div style="left:'+Math.round(p.x)+'px;top:'+Math.round(p.y-s*(i===1?82:i===3?28:60))+'px;color:'+(colors[n.own]||colors[2])+'">'+name+progress+'</div>'
 }).join('')
 if(revision!==html){$('labels').innerHTML=html;revision=html}
 const m=$('mini').getContext('2d')
 m.fillStyle='#073852';m.fillRect(0,0,360,156);m.fillStyle='#537c54'
 for(let x=0;x<360;x++){let h=74*Math.pow(1-Math.pow(Math.abs(x-180)/180,3),1/2.4);m.fillRect(x,78-h,1,2*h)}
 function point(o,r,col){m.fillStyle=col;m.fillRect(180+o.x*.28-r,78+o.y*.19-r,2*r,2*r)}
 S.mines.forEach(o=>point(o,3,'#34e4e4'))
 g.a.forEach(o=>point(o,o.k==='hq'?7:S.specs[o.k][4]?2:4,o.i?'#ff483c':'#5daaff'))
 ns.forEach(o=>point(o,6,colors[o.own]||colors[2]))
 m.strokeStyle='white';m.lineWidth=2;m.strokeRect(180+(cam.x-field.width/2)*.28,78+(cam.y-field.height/2/Y)*.19,field.width*.28,field.height/Y*.19)
}
function frame(t){
 const dt=Math.min((t-last)/1000,.25);last=t
 if(!home&&!paused&&!g.end){
  if(!online){acc+=dt*rate;while(acc>=.1){S.tick(g);acc-=.1}}
  if(keys.a||keys.d||keys.w||keys.s)focusAt({x:cam.x+((keys.d||0)-(keys.a||0))*dt*420/zoom,y:cam.y+((keys.s||0)-(keys.w||0))*dt*520/zoom})
 }
 Art.start(ctx,cam.x,cam.y,field.width,field.height,t/1000)
 Art.paint(g,sel,build?{...world(pointer.x,pointer.y),k:build,i:me}:null,home)
 if(!home)labels()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
setInterval(()=>{if(!home)refresh()},160)
function command(p){
 if(!sel.some(id=>g.a.some(o=>o.id===id&&S.specs[o.k][4])))return toast('F로 전투 부대 또는 C로 드론을 선택하세요')
 const e=g.a.filter(o=>o.i!==me&&Math.hypot(o.x-p.x,(o.y-p.y)*Y-9)<(S.specs[o.k][4]?16:31)).sort((a,b)=>S.dist(a,p)-S.dist(b,p))[0]
 const ore=S.mines.findIndex(m=>Math.hypot(m.x-p.x,(m.y-p.y)*Y-7)<27)
 const node=g.nodes.find(n=>Math.abs(n.x-p.x)<41&&p.y-n.y<45&&p.y-n.y>-100)
 if(send({k:'go',ids:sel,x:node?.x??p.x,y:node?.y??p.y,target:e?.id,ore})){
  if(ore>=0&&g.a.some(o=>o.k==='bot'&&sel.includes(o.id)))toast(ore%3===2?'고순도 광맥 채굴 지시':'광맥 채굴 지시')
  soundFx(760);const pos=project(node||p),mark=document.createElement('div')
  mark.style.cssText='position:absolute;pointer-events:none;border-radius:50%;border:2px solid #deffff;width:36px;height:19px;left:'+(pos.x-18)+'px;top:'+(pos.y-9)+'px'
  document.body.append(mark);mark.animate([{transform:'scale(1.5)'},{transform:'scale(.4)',opacity:0}],400);setTimeout(()=>mark.remove(),400)
 }
}
field.oncontextmenu=$('mini').oncontextmenu=e=>e.preventDefault()
$('mini').onpointerdown=e=>{
 const r=$('mini').getBoundingClientRect(),p={x:((e.clientX-r.left)/r.width*360-180)/.28,y:((e.clientY-r.top)/r.height*156-78)/.19}
 if(e.button===2)command(p);else focusAt(p)
}
field.onwheel=e=>{
 const p=world(e.x,e.y);zoom=S.clamp(zoom*(e.deltaY<0?1.14:.88),.63,2.25);size()
 const after=world(e.x,e.y);focusAt({x:cam.x+p.x-after.x,y:cam.y+p.y-after.y})
}
field.onpointerdown=e=>{
 if(screenName||g.end)return
 const p=world(e.x,e.y)
 if(build){
  if(e.button===2||send({k:build,...p})){build='';hint()}
  return
 }
 if(e.button===2)return command(p)
 field.setPointerCapture(e.pointerId)
 drag={x:e.x,y:e.y,pan:e.button===1||e.altKey,cam:{...cam}}
}
field.onpointermove=e=>{
 pointer={x:e.x,y:e.y}
 if(!drag)return
 if(drag.pan)return focusAt({x:drag.cam.x+(drag.x-e.x)*field.width/innerWidth,y:drag.cam.y+(drag.y-e.y)*field.height/innerHeight/Y})
 let b=$('selectBox');b.hidden=false
 Object.assign(b.style,{left:Math.min(drag.x,e.x)+'px',top:Math.min(drag.y,e.y)+'px',width:Math.abs(drag.x-e.x)+'px',height:Math.abs(drag.y-e.y)+'px'})
}
field.onpointercancel=()=>{drag=null;$('selectBox').hidden=true}
field.onpointerup=e=>{
 if(!drag)return
 const d=drag;field.onpointercancel()
 if(d.pan)return
 const p=world(e.x,e.y),own=g.a.filter(o=>o.i===me)
 let hits=[]
 if(Math.hypot(e.x-d.x,e.y-d.y)>6){
  hits=own.filter(o=>{const s=project(o);return S.specs[o.k][4]&&(e.x-s.x)*(d.x-s.x)<=0&&(e.y-s.y+8)*(d.y-s.y+8)<=0})
 }else{
  const score=o=>Math.hypot(o.x-p.x,(o.y-p.y)*Y-(S.specs[o.k][4]?8:19))
  hits=own.filter(o=>score(o)<(S.specs[o.k][4]?16:36)).sort((a,b)=>score(a)-score(b)).slice(0,1)
  if(e.pointerType==='touch'&&!hits.length&&sel.length)return command(p)
  if(hits.length&&!S.specs[hits[0].k][4])setTab(hits[0].k==='lab'?2:0)
 }
 sel=[...new Set([...(e.shiftKey?sel:[]),...hits.map(o=>o.id)])];if(sel.length)soundFx(470)
}
onkeydown=e=>{
 const k=e.key.toLowerCase()
 if(k==='escape'){
  if(screenName==='result')return
  if(screenName==='waiting'||screenName==='lobby')return menu()
  if(screenName)return closeModal()
  if(build){build='';hint();return}
  return pause()
 }
 if(home||screenName||g.end)return
 if(k===' '){e.preventDefault();focusAt(g.nodes[1])}
 keys[k]=1
 if(e.repeat)return
 if(/^[1-9]$/.test(k)){
  if(e.ctrlKey){e.preventDefault();squads[k]=sel.slice();toast(k+'번 부대 지정 · '+sel.length+'기')}
  else{
   const prev=sel;sel=(squads[k]||[]).filter(id=>g.a.some(o=>o.id===id))
   if(!sel.length)toast('Ctrl + '+k+'로 부대를 지정하세요')
   else if(prev[0]===sel[0])focusAt(g.a.find(o=>o.id===sel[0]))
  }
 }
 if(k==='h')base()
 if(k==='f')army()
 if(k==='c')selectBots()
 if(k==='x')send({k:'stop',ids:sel})
 if(['q','e','r'].includes(k))setTab('qer'.indexOf(k))
}
onkeyup=e=>keys[e.key.toLowerCase()]=0
onblur=()=>{keys={};field.onpointercancel();if(!home&&!online&&!screenName)pause()}

// Rooms use the same simulation as offline play. Only orders leave the client.
let session=null,stream=null
async function request(action,data={}){
 const r=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw new Error('멀티플레이 서버가 필요합니다')
 const v=await r.json()
 if(!r.ok)throw new Error(v.error)
 return v
}
function leave(){
 stream?.close();stream=null
 if(session)request('leave',session).catch(()=>{})
 session=null
}
async function connect(action){
 const code=$('room').value.trim().toUpperCase()
 if(action==='join'&&!/^[A-F0-9]{6}$/.test(code))return toast('6자리 방 코드를 확인하세요')
 $('create').disabled=$('join').disabled=true
 try{
  const data=await request(action,{code})
  if(screenName!=='lobby'){request('leave',data).catch(()=>{});return}
  session=data
  modal('상대 대기 중','<p>같은 서버의 친구에게 아래 코드를 알려주세요.</p><div id="code">'+data.code+'</div><button id="copy">코드 복사</button><button id="cancel">방 나가기</button>','waiting')
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(data.code);toast('코드 복사 완료')}catch{toast('코드를 직접 선택해 복사하세요')}}
  $('cancel').onclick=menu
  const channel=stream=new EventSource('/api/events?'+new URLSearchParams(data))
  let retry
  channel.onerror=()=>{
   if(stream!==channel||g.end)return
   toast('연결 복구 중')
   retry??=setTimeout(()=>{if(stream===channel){menu();toast('서버 연결이 끊어졌습니다')}},16000)
  }
  channel.onopen=()=>{clearTimeout(retry);retry=null}
  channel.onmessage=evt=>{
   if(channel!==stream)return
   const state=JSON.parse(evt.data)
   if(state.expired){menu();toast('대기 시간이 만료되었습니다');return}
   if(home)start(state,data.i,true)
   else g=state
   if(g.end){channel.close();refresh()}
  }
 }catch(e){toast(e.message);if($('create'))$('create').disabled=$('join').disabled=false}
}
$('multi').onclick=()=>{
 if(location.protocol==='file:'){
  modal('멀티플레이','<p>온라인 경기는 두 플레이어가 같은 NEXUS 서버에 접속해야 합니다. 프로젝트 폴더에서 <b>npm start</b>를 실행하면 서버가 열립니다. 단일 파일에서는 싱글 플레이를 이용할 수 있습니다.</p><button id="back">돌아가기</button>','lobby')
 }else{
  modal('멀티플레이','<p>1 vs 1　·　표준 25분　·　두 명이 입장하면 자동 시작</p><button class="primary" id="create">새 방 만들기</button><label>친구 방에 참가</label><input id="room" maxlength="6" placeholder="방 코드" autocomplete="off"><button id="join">참가하기</button><button id="back">돌아가기</button>','lobby')
  $('create').onclick=()=>connect('create');$('join').onclick=()=>connect('join')
  $('room').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
 }
 $('back').onclick=menu
}
