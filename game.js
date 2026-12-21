'use strict'
const $=id=>document.getElementById(id)
const field=$('field'),ctx=field.getContext('2d'),S=Sim,Y=Art.Y
const colors=['#76e5ff','#ff927f','#d5a0ff','#91ffb5','#ffdc84']
let g=S.create(),me=0,home=true,online=false,paused=false,screenName='',zoom=1,cam={x:-420,y:0},sel=[],tab=0,build='',pointer={x:0,y:0},drag=null
let squads={},rate=1,keys={},last=0,acc=0,muted=false,sound,toastTimer,revision='',endShown=false
const viewRect=()=>{const r=field.getBoundingClientRect?.();return r&&r.width&&r.height?r:{left:0,top:0,width:innerWidth,height:innerHeight}}
const world=(x,y,r=viewRect())=>({x:cam.x+((x-r.left)/r.width-.5)*field.width,y:cam.y+((y-r.top)/r.height-.5)*field.height/Y})
const project=(o,r=viewRect())=>({x:r.left+r.width*(.5+(o.x-cam.x)/field.width),y:r.top+r.height*(.5+(o.y-cam.y)*Y/field.height)})
const clock=t=>[Math.floor(Math.max(0,t)/60),Math.floor(Math.max(0,t)%60)].map(n=>String(n).padStart(2,'0')).join(':')
const mine=()=>g.p[me]
const touchQuery=matchMedia('(pointer: coarse)')
let inputPreference='auto'
try{inputPreference=localStorage.getItem('nexus-input')||'auto'}catch{}
let touchMode=inputPreference==='touch'||(inputPreference!=='pc'&&(touchQuery.matches||/iPad|iPhone|Android/i.test(navigator.userAgent)))
let mapOrder=false,addMode=false,selectionDraft=null,groupOpen=false,visualUnits=null,selectionRevision=0,mapOpen=false,statusOpen=false
function updateInput(){
 document.body.classList.toggle('touch-mode',touchMode)
 $('inputMode').textContent=touchMode?'터치 조작 · PC 모드로 전환':'PC 조작 · 터치 모드로 전환'
}
function switchInput(){
 touchMode=!touchMode;inputPreference=touchMode?'touch':'pc'
 try{localStorage.setItem('nexus-input',inputPreference)}catch{}
 edgeX=edgeY=0;keys={};abortInput();setMapOrder(false);setAdd(false);setMapOpen(false);setStatusOpen(false);updateInput();size()
}
updateInput()
$('inputMode').onclick=switchInput
touchQuery.addEventListener?.('change',()=>{
 if(inputPreference==='auto'){touchMode=touchQuery.matches||/iPad|iPhone|Android/i.test(navigator.userAgent);updateInput();size()}
})
function setMapOrder(map=false){
 mapOrder=map;$('mapOrder').setAttribute('aria-pressed',String(mapOrder))
}
function setMapOpen(value){
 if(value&&statusOpen)setStatusOpen(false)
 mapOpen=value;document.body.classList.toggle('map-open',value)
 $('mapToggle').setAttribute('aria-expanded',String(value));$('mapToggle').setAttribute('aria-label',value?'미니맵 닫기':'미니맵 펼치기')
}
function setStatusOpen(value){
 if(value&&mapOpen)setMapOpen(false)
 statusOpen=value;document.body.classList.toggle('status-open',value);$('statusToggle').setAttribute('aria-pressed',String(value))
}
function setAdd(value){addMode=value;$('addMode').setAttribute('aria-pressed',String(value))}
const baseScale=()=>touchMode?Math.max(.68,Math.min(innerWidth/650,innerHeight/350,1.6)):Math.max(.8,Math.min(innerWidth/720,innerHeight/390))
function minZoom(){
 const fit=Math.min(innerWidth/(1300*g.z),innerHeight/(630*g.z))
 return Math.min(.8,Math.max(fit,innerWidth/3600,innerHeight/2200)/baseScale())
}
function size(){
 if(!home)zoom=S.clamp(zoom,minZoom(),2.25)
 let scale=home?Math.max(innerWidth/698,innerHeight/490):baseScale()*zoom
 field.width=Math.round(innerWidth/scale);field.height=Math.round(innerHeight/scale)
 if(home)cam={x:touchMode?-420:-420-.215*field.width,y:-24}
 else{
  focusAt(cam)
  $('zoom').textContent=Math.round(zoom*100)+'%'
  $('out').disabled=zoom<=minZoom()+.0001
  $('in').disabled=zoom>=2.25
 }
}
onresize=()=>{abortInput();size()};size()
function focusAt(o){
 const bound=(v,max)=>S.clamp(v,-max,max)
 const w=Math.max(0,650*g.z-field.width/2),h=Math.max(0,315*g.z-field.height/2)
 cam={x:bound(o.x,Math.min(540*g.z,w)),y:bound(o.y,Math.min(335*g.z,h/Y))}
}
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
 screenName=name;keys={};abortInput();closeGroups();$('selectBox').hidden=true
 $('overlay').hidden=false;$('modal').innerHTML='<h2>'+t+'</h2>'+body
}
function closeModal(){screenName='';$('overlay').hidden=true;paused=false;last=performance.now()}
let choice=0,aim=-1,hover=-1,edgeX=0,edgeY=0
const hot='1234x'
const teamLabel=i=>S.team(g,i)===0?'A팀':'B팀'
const playerName=i=>(g.duo?teamLabel(i)+' · ':'')+S.names[S.palette(g,i)]
const mode=()=>({count:$('count').value==='duo'?4:+$('count').value,duo:$('count').value==='duo'})
function setup(net=false){
 const civil=S.civs.map((v,j)=>'<button id="civ'+j+'" style="--accent:'+v[3]+'"><b>'+v[4]+'</b>'+v[0]+'</button>').join('')
 const network='<button class="primary" id="quick">⚡ 빠른 대전 <small>자동 매칭</small></button><div id="matchDivider">또는 친구와 플레이</div><button id="create">비공개 방 만들기</button><div class="row"><input id="room" maxlength="6" placeholder="방 코드"><button id="join">참가</button></div>'
 modal(net?'온라인 대전':'싱글 플레이','<div class="choices">'+civil+'</div><p id="perk"></p><label>경기 방식</label><select id="count"><option value="4">4인 개인전 · 여명의 대륙</option><option value="duo">2 vs 2 · 팀전</option><option value="2">1 vs 1 · 군도</option></select><div id="teamHint" hidden></div>'+
 (net?network:'<label>AI 난이도</label><select id="difficulty"><option value="1">쉬움</option><option value="2" selected>보통</option><option value="3">어려움</option></select><button class="primary" id="start">전투 시작　▶</button>')+
 '<button id="back">돌아가기</button>',net?'lobby':'setup')
 function choose(j){
  choice=j
  S.civs.forEach((v,l)=>$('civ'+l).className=j===l?'chosen':'')
  const a=S.civs[j]
  $('perk').innerHTML='<b>'+a[1]+'</b>　'+a[2]+'<br>'+S.skills[j].map(s=>s[0]).join(' · ')
 }
 S.civs.forEach((v,j)=>$('civ'+j).onclick=()=>choose(j));choose(choice)
 $('count').onchange=()=>{
  $('teamHint').hidden=!mode().duo
  $('teamHint').textContent=net?'입장 순서대로 1·2번째는 A팀, 3·4번째는 B팀입니다.':'AI 한 명과 팀을 이뤄 상대 AI 두 명과 대결합니다.'
 }
 $('back').onclick=closeModal
 if(net){
  $('quick').onclick=()=>connect('quick');$('create').onclick=()=>connect('create');$('join').onclick=()=>connect('join')
  $('room').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
 }else $('start').onclick=()=>start(S.create(1080,+$('difficulty').value,Math.floor(Math.random()*100),Array.from({length:mode().count},(_,i)=>(i+choice)%4),mode().duo),0,false)
}
$('single').onclick=()=>setup()
function guide(){
 const controls=touchMode?'병력을 탭해 선택하고 빈 땅 또는 적을 탭해 이동/공격합니다. 짧게 드래그하면 화면이 이동하고, 약 0.3초 꾹 누른 뒤 원이 나타나면 드래그하여 여러 병력을 선택합니다. 두 손가락으로 이동·확대·축소할 수 있습니다. 추가 명령(⋯)에서 일꾼, 정지, 추가 선택, 부대 저장·호출을 이용합니다. 이동·공격 지정 후 전장 또는 미니맵을 탭하면 아군이 겹쳐 있는 장소에도 명령할 수 있습니다. 스킬을 길게 누르거나 SP/정보 버튼을 탭해 설명을 확인하세요. 취소 버튼으로 선택과 조준을 해제합니다.':'드래그 선택 · 우클릭 이동/공격 · Shift 추가 선택 · C 일꾼 · Ctrl+5~9 부대 지정 · 5~9 호출 · T 정지 · K 스킬 정보 · Space 본부 · WASD 또는 가운데 드래그 이동 · 휠 확대/축소 · 배율 클릭으로 초기화'
 modal('플레이 가이드',`<p><b>첫 명령</b><br>${touchMode?'일꾼은 자동으로 골드를 모읍니다. 전투 부대 버튼으로 병력을 선택하고 거점을 탭하세요. 건설에서 생산소를 건설하고 생산 메뉴에서 광선병을 생산하세요.':'일꾼은 자동으로 골드를 모읍니다. F로 전투 부대를 선택해 미니맵 거점을 우클릭하세요. 병력을 보내고 B로 생산소를 건설한 뒤 P에서 광선병을 생산해 보세요.'}</p>
 <p><b>능력과 진화</b><br>첫 포인트로 원하는 스킬 위의 +를 누르세요. 1 2 3 4 또는 궁극기 X를 누르거나 아이콘을 선택하고 전장을 클릭해 사용합니다. 공격은 내 본부 또는 전투 병력에서 220 이내에만 가능합니다. 빨간 원은 시전 불가입니다. 일꾼은 스킬 피해를 55% 덜 받습니다. ${touchMode?'취소 버튼으로 조준을 해제합니다.':'우클릭은 취소입니다.'} 145 경험치마다 포인트가 생깁니다. 게이지가 차면 진화 버튼을 누르세요. 제국 시대부터 궁극기가 열립니다.</p>
 <p><b>조작</b><br>${controls}</p>
 <p><b>온라인 채팅</b><br>채팅 버튼을 눌러 전체 또는 팀 채팅을 선택하세요. PC는 Enter로 채팅을 열고 Shift+Enter로 전체 채팅을 선택할 수 있습니다. 팀 채팅은 2대2에서만 사용할 수 있습니다.</p>
 <p><b>승리</b><br>상대 본부를 모두 파괴하거나 마지막 6분 동안 중앙 코어를 단독 점령해 90초를 누적하세요. 중립 거점 점령에는 6.5초가 필요합니다. 외곽 거점은 골드를 줍니다. 18분 후에는 동기화 시간, 경험치 순으로 승자를 정합니다. 2대2는 팀 단위로 점령하고 거점 수입을 공유합니다. 우리 팀 본부가 하나라도 남으면 계속 싸울 수 있습니다.</p><button id="back">돌아가기</button>`,'guide')
 $('back').onclick=home?closeModal:pause
}
$('guide').onclick=guide
function result(){
 endShown=true;closeChat();$('chatToggle').hidden=true
 const w=g.end.w,won=w>=0&&S.allied(g,w,me)
 modal(w<0?'무승부':won?'승리':'패배',(w>=0?'<b>'+(g.duo?teamLabel(w):S.names[w]+' · '+S.civs[g.p[w].c][0])+' 승리</b>':'')+'<p>'+g.end.why+' · '+clock(g.t)+'</p>'+g.p.map((p,i)=>'<p style="color:'+colors[S.palette(g,i)]+'">'+playerName(i)+'　'+S.civs[p.c][0]+'　'+S.ages[p.age]+'　'+Math.floor(p.xp)+' XP　'+Math.floor(p.core)+'초</p>').join('')+'<button id="exit">메인으로</button>','result')
 $('exit').onclick=menu;soundFx(won?950:160,.7)
}
function base(){const h=S.home(g,me);if(h)focusAt({x:h.x*.81,y:h.y*.88+15})}
function cancel(){
 aim=-1;build='';tab=-1;selectionRevision++;setMapOrder();closeGroups();$('tray').hidden=true;$('detail').hidden=true
 $('tip').hidden=true;hover=-1;field.style.cursor='crosshair'
}
function setTab(n){
 const same=tab===n;cancel();if(same)return
 tab=n;$('tray').hidden=false;$('actions').innerHTML=''
 for(const k of n?S.builds:S.troops){
  const s=S.specs[k],b=document.createElement('button');b.id='a_'+k
  b.innerHTML='<canvas width="72" height="60"></canvas>'+s[0]+'<small>♦ '+s[1]+'</small>'
  Art.icon(b.firstChild,k,S.palette(g,me))
  b.onmouseenter=()=>{$('desc').textContent=s[8]+' · '+s[7]+'초　'+(S.can(g,me,k)||'')}
  b.onmouseleave=()=>{$('desc').textContent=n?'시설 선택 후 빈 땅 클릭':'버튼을 누르면 생산을 예약합니다'}
  b.onclick=()=>{
   const err=S.can(g,me,k);if(err)return toast(err)
   if(n){cancel();build=k;toast(touchMode?'시설 주변의 빈 땅을 탭하세요':'시설 주변에 좌클릭 · 우클릭 취소')}
   else if(send({k}))toast(s[0]+' 생산 예약')
  }
  $('actions').append(b);b.onmouseleave()
 }
}
$('build').onclick=()=>setTab(1);$('train').onclick=()=>setTab(0)
$('evolve').onclick=()=>send({k:'age'})
function describe(j){
 const p=mine(),s=S.skills[p.c][j],l=p.lv[j],cap=S.maxRank(p,j)
 const status=!cap?'제국 시대 필요':l===cap?(l===(j===4?2:3)?'최대 레벨':'다음 시대에 강화'):(l?'강화 가능':'해금 가능')
 return '<b>'+hot[j].toUpperCase()+'　'+s[0]+'</b>　Lv.'+l+' / '+(j===4?2:3)+'<br>'+s[4]+(l>1?' · '+([6,11,18].includes(5*p.c+j)?'피해·지속':[13,17].includes(5*p.c+j)?'회복·보호막 및 지속':[1,8,19].includes(5*p.c+j)?'지속':'효과')+' ×'+(1+.25*(l-1)):'')+'<br>⚡ '+S.costs[j]+'　·　'+(l?S.cd(p,j):s[1]).toFixed(1)+'초　·　'+status+
 (S.restricted(p,j)?'<br>사거리 '+S.castRange+' · 내 본부 또는 전투 병력 기준':'')+
 (l&&l<(j===4?2:3)?'<br>다음 레벨　효과 또는 지속 +25%p · 기본 대기 −10%p':'')
}
function detail(){
 const was=$('detail').hidden;cancel()
 if(!was)return
 const a=S.civs[mine().c]
 $('detail').hidden=false;$('detail').innerHTML='<button id="shut">×</button><b>'+a[0]+' · '+a[1]+'</b><p>'+a[2]+'</p>'+S.skills[mine().c].map((s,j)=>'<p>'+describe(j)+'</p>').join('')
 $('shut').onclick=cancel
}
$('skills').onclick=detail
function use(j){
 if(mine().out)return
 const p=mine()
 if(!p.lv[j])return toast(S.maxRank(p,j)?'스킬 위 + 버튼으로 해금하세요':'제국 시대부터 궁극기 해금 가능')
 if(p.cool[j]>0||p.e<S.costs[j])return toast('재사용 대기 또는 에너지 부족')
 const same=aim===j;cancel()
 if(same)return
 if(p.c===3&&j===4){send({k:'cast',j});return}
 aim=j;pointer={x:innerWidth/2,y:innerHeight/2};toast(S.restricted(p,j)?'사거리 '+S.castRange+' · 본부나 병력 주변 '+(touchMode?'탭':'클릭'):'대상 위치 '+(touchMode?'탭 · 취소 버튼으로 해제':'클릭 · 우클릭 취소'))
}
function skillBar(){
 cancel()
 $('bar').innerHTML=''
 const a=S.civs[mine().c]
 $('bar').style.setProperty('--accent',a[3])
 for(let j=0;j<5;j++){
  const el=document.createElement('div')
  el.innerHTML='<button id="up'+j+'" class="plus" aria-label="해금 또는 강화">+</button><button id="key'+j+'" class="ability" aria-label="'+hot[j].toUpperCase()+' '+S.skills[mine().c][j][0]+'"><span>'+a[5][j]+'</span><em id="cool'+j+'"></em><small>'+hot[j].toUpperCase()+'</small></button><div id="rank'+j+'"></div>'
  $('bar').append(el)
  $('up'+j).onclick=()=>{send({k:'learn',j});soundFx(840)}
  const button=$('key'+j)
  let timer,held=false,pressPoint=null
  const stop=()=>clearTimeout(timer)
  button.onpointerdown=e=>{
   held=false;pressPoint=null
   if(e.pointerType==='touch'||e.pointerType==='pen'){
    try{button.setPointerCapture(e.pointerId)}catch{}
    pressPoint={x:e.clientX,y:e.clientY}
    timer=setTimeout(()=>{held=true;hover=j;$('tip').innerHTML=describe(j);$('tip').hidden=false},450)
   }
  }
  button.onpointermove=e=>{if(pressPoint&&Math.hypot(e.clientX-pressPoint.x,e.clientY-pressPoint.y)>10){stop();held=true}}
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>{stop();pressPoint=null}
  button.onclick=()=>{if(held){held=false;return}use(j)}
  el.onmouseenter=()=>{if(touchMode)return;hover=j;setTimeout(()=>{if(hover===j){$('tip').innerHTML=describe(j);$('tip').hidden=false}},200)}
  el.onmouseleave=()=>{if(touchMode)return;hover=-1;$('tip').hidden=true}
 }
}
function refresh(){
 const p=mine(),a=S.civs[p.c],next=S.xp[p.age+1],left=g.duration*2/3-g.t
 sel=sel.filter(id=>g.a.some(o=>o.id===id&&o.i===me&&o.h>0))
 $('stats').innerHTML='<span style="color:'+colors[S.palette(g,me)]+'" title="'+a[0]+'"><span class="civGlyph">'+a[4]+'</span><span class="civName">'+a[0]+'</span></span><span style="color:#ffd569">♦ '+Math.floor(p.m)+'</span><span style="color:#77efff">ϟ '+Math.floor(p.e)+'</span>'
 const scoreDetail=left>0?'코어 개방 '+clock(left):'코어 '+Math.floor(p.core)+' / 90초'
 $('score').textContent=clock(g.duration-g.t)+(rate>1?' ×'+rate:'')+(touchMode?'':'　'+scoreDetail)
 $('score').title=scoreDetail+' · 중앙 코어로 이동'
 $('obj').setAttribute('aria-label',scoreDetail+' · 전장 현황')
 $('era').textContent=S.ages[p.age]+' 시대　'+Math.floor(p.xp)+(next?' / '+next:'')+' XP'
 $('meter').style.width=(next?Math.min(100,100*(p.xp-S.xp[p.age])/(next-S.xp[p.age])):100)+'%'
 $('evolve').hidden=!next||p.xp<next||p.out
 $('obj').innerHTML=(touchMode?'<div class="statusTitle">'+scoreDetail+' <small>탭하여 닫기</small></div>':'')+g.p.map((q,i)=>'<div style="color:'+colors[S.palette(g,i)]+'">'+(g.duo?teamLabel(i)+' ':'')+(i===me?'◆ ':g.duo&&S.allied(g,me,i)?'◇ ':'● ')+S.civs[q.c][0]+'　'+(q.out?'탈락':S.ages[q.age]+(left<=0?' '+Math.floor(q.core)+'초':''))+'</div>').join('')
 $('points').textContent=p.points?'SP '+p.points:touchMode?'정보':'K'
 const targetLabel=aim>=0?'스킬 대상 지정':build?'건설 위치 지정':mapOrder?'이동·공격 지정':addMode?'추가 선택':''
 $('queue').textContent=p.out?'관전 중':(targetLabel?targetLabel:(sel.length?sel.length+'기 선택':''))+(p.q.length?((targetLabel||sel.length)?' · ':'')+S.specs[p.q[0].k][0]+' 생산 중 '+p.q.length+'기':'')
 $('clearTouch').hidden=!(sel.length||aim>=0||build||mapOrder||addMode||tab>=0||groupOpen||!$('detail').hidden||!$('tip').hidden)
 $('commandStatus').classList?.toggle?.('empty',!$('queue').textContent&&$('clearTouch').hidden)
 for(let j=0;j<5;j++){
  const l=p.lv[j]
  $('up'+j).hidden=!p.points||l>=S.maxRank(p,j)||p.out
  $('key'+j).className='ability '+(!l?'locked':aim===j?'armed':p.e<S.costs[j]?'low':'')
  $('cool'+j).textContent=p.cool[j]?Math.ceil(p.cool[j]):''
  $('rank'+j).textContent='●'.repeat(l)+'○'.repeat((j===4?2:3)-l)
 }
 if(hover>=0)$('tip').innerHTML=describe(hover)
 const item=g.logs[0],h=S.home(g,me)
 $('notice').textContent=p.out?'탈락 · 관전 중':h&&g.t-h.last<2?(touchMode?'본부 교전 중':'본부 교전 중 · Space'):item&&g.t-item.t<4?item.msg:''

 if(g.end&&!endShown)result()
}
function start(state,i,net){
 previous=null;snapshotAt=performance.now();played.clear();closeModal();home=false;online=net;squads={};g=state;me=i;rate=1;acc=0;zoom=1;endShown=false;build='';revision=''
 $('home').hidden=true;$('hud').hidden=false;$('pause').hidden=false
 visualUnits=null;abortInput();setMapOrder(false);setAdd(false);setMapOpen(false);setStatusOpen(false);resetChat();document.body.classList.toggle('in-game',true);compact=touchMode;size();base();army();skillBar();refresh();soundFx(830,.4)
 toast((g.duo?teamLabel(me)+' · 아군 '+S.civs[g.p[me^1].c][0]+'　':'')+(touchMode?'탭 명령 · 드래그 이동 · 꾹 누른 뒤 드래그 선택':'WASD 이동 · 휠 확대/축소 · F 전투 부대'))
}
function menu(){
 if(online||session)leave()
 resetChat(false);abortInput();cancel();closeModal();setMapOpen(false);setStatusOpen(false);document.body.classList.toggle('in-game',false);home=true;online=false;g=S.create();sel=[];visualUnits=null;build='';$('labels').innerHTML='';$('toast').hidden=true
 $('home').hidden=false;$('hud').hidden=true;$('pause').hidden=true;size()
}
function pause(){
 if(home||g.end)return
 paused=!online
 modal(online?'대전 진행 중':'일시 정지',`<button class="primary" id="resume">계속하기</button>`+(online?'<p>온라인 경기는 메뉴를 열어도 계속 진행됩니다.</p>':'<button id="speed">진행 속도 ×'+rate+'</button>')+'<button id="effects">이펙트 · '+(compact?'간소화':'기본')+'</button><button id="switchInput">'+(touchMode?'PC 조작으로 전환':'터치 조작으로 전환')+'</button><button id="how">플레이 가이드</button><button id="quit">경기 포기</button>','pause')
 $('effects').onclick=()=>{compact=!compact;pause()}
 $('switchInput').onclick=()=>{switchInput();pause()}
 $('resume').onclick=closeModal;$('how').onclick=guide
 if(!online)$('speed').onclick=()=>{rate=rate===4?1:rate*2;pause()}
 $('quit').onclick=()=>{
  modal('경기를 포기할까?','<button id="stay">계속하기</button><button id="exit">포기하고 메인으로</button>','quit')
  $('stay').onclick=closeModal;$('exit').onclick=menu
 }
}
$('pause').onclick=pause
function army(){cancel();sel=g.a.filter(o=>o.i===me&&S.troops.includes(o.k)&&o.k!=='bot').map(o=>o.id);if(!sel.length)toast('전투 기체가 없습니다')}
$('base').onclick=base;$('all').onclick=army;$('score').onclick=()=>focusAt(g.nodes[0])
$('quickBase').onclick=()=>{cancel();base()};$('quickArmy').onclick=army
$('mapToggle').onclick=()=>setMapOpen(!mapOpen)
$('statusToggle').onclick=()=>{setStatusOpen(!statusOpen);closeGroups()}
$('obj').onclick=()=>{if(touchMode)setStatusOpen(false)}
$('soundMenu').onclick=()=>{$('audio').onclick();$('soundMenu').textContent=muted?'소리 켜기':'소리 끄기'}
function send(order){
 if(online){request('order',{...session,order}).catch(e=>toast(e.message));return true}
 const error=S.cmd(g,me,order);if(error)toast(error)
 return !error
}
function selectBots(){cancel();sel=g.a.filter(o=>o.i===me&&o.k==='bot').map(o=>o.id);build=''}
$('workers').onclick=()=>{selectBots();toast('일꾼 '+sel.length+'기 선택')}
$('addMode').onclick=()=>{setAdd(!addMode);closeGroups();toast(addMode?'추가 선택 켜짐':'추가 선택 꺼짐')}
$('mapOrder').onclick=()=>{const next=!mapOrder;cancel();setMapOrder(next);if(next)toast('전장 또는 미니맵을 탭해 이동·공격 명령')}
$('clearTouch').onclick=()=>{const active=aim>=0||build||mapOrder||addMode||tab>=0||groupOpen||!$('detail').hidden||!$('tip').hidden;abortInput();cancel();setAdd(false);if(!active)sel=[];refresh()}
const mobileIds=ids=>g.a.filter(o=>o.i===me&&o.h>0&&S.specs[o.k][4]&&ids.includes(o.id)).map(o=>o.id)
function closeGroups(){groupOpen=false;$('groupPanel').hidden=true}
function stopUnits(){const ids=mobileIds(sel);if(!ids.length)return toast('먼저 병력을 선택하세요');send({k:'stop',ids});toast(ids.length+'기 정지 명령')}
function saveGroup(k){const ids=mobileIds(sel);if(!ids.length)return toast('저장할 병력을 선택하세요');squads[k]=ids;toast(k+'번 부대 저장 · '+ids.length+'기');if(groupOpen)renderGroups()}
function recallGroup(k){
 const next=mobileIds(squads[k]||[]),again=next.length&&next.length===sel.length&&next.every(id=>sel.includes(id))
 if(!next.length)return toast(k+'번 부대가 비어 있습니다')
 cancel();sel=next
 if(again){const a=g.a.filter(o=>next.includes(o.id));focusAt({x:a.reduce((v,o)=>v+o.x,0)/a.length,y:a.reduce((v,o)=>v+o.y,0)/a.length})}
 toast(k+'번 부대 · '+sel.length+'기')
}
function renderGroups(){
 $('groupSlots').innerHTML=[5,6,7,8,9].map(k=>'<div class="groupSlot"><b>'+k+'</b><span>'+mobileIds(squads[k]||[]).length+'기</span><button id="loadGroup'+k+'">호출</button><button id="saveGroup'+k+'">저장</button></div>').join('')
 for(const k of [5,6,7,8,9]){$('loadGroup'+k).onclick=()=>recallGroup(k);$('saveGroup'+k).onclick=()=>saveGroup(k)}
}
$('groups').onclick=()=>{const open=!groupOpen;cancel();if(open){groupOpen=true;$('groupPanel').hidden=false;$('savedGroups').open=false;$('soundMenu').textContent=muted?'소리 켜기':'소리 끄기';renderGroups()}}
$('groupClose').onclick=closeGroups;$('halt').onclick=()=>{stopUnits();closeGroups()}
function labels(){
 const ns=g.drop?[...g.nodes,g.drop]:g.nodes
 const html=ns.map((n,i)=>{
  const p=project(n),s=innerHeight/field.height
  if(p.x < -80||p.x>innerWidth+80||p.y<0||p.y>innerHeight+200)return ''
  const name=n===g.drop?['골드','에너지','수리'][n.type]+' 보급':n.core?'NEXUS CORE':'채집 거점'
  if(zoom<.55&&!n.core&&!n.contested&&!n.v&&n!==g.drop)return ''
  const progress=n.contested?' · 경합':Math.abs(n.v)<65&&n.v?' '+Math.floor(Math.abs(n.v)/.65)+'%':''
  return '<div style="left:'+Math.round(p.x)+'px;top:'+Math.round(p.y-s*(n.core?82:n===g.drop?28:60))+'px;color:'+(colors[S.palette(g,n.own)]||colors[4])+'">'+name+progress+'</div>'
 }).join('')
 if(revision!==html){$('labels').innerHTML=html;revision=html}
 if(touchMode&&!mapOpen)return
 const m=$('mini').getContext('2d')
 m.fillStyle='#073852';m.fillRect(0,0,360,156);m.fillStyle='#537c54'
 for(let x=0;x<360;x++){let h=74*Math.pow(1-Math.pow(Math.abs(x-180)/180,3),1/2.4);m.fillRect(x,78-h,1,2*h)}
 function point(o,r,col){m.fillStyle=col;m.fillRect(180+o.x*.28/g.z-r,78+o.y*.19/g.z-r,2*r,2*r)}
 g.mines.forEach(o=>point(o,3,'#ffbf40'))
 g.a.forEach(o=>point(o,o.k==='hq'?7:S.specs[o.k][4]?2:4,colors[S.palette(g,o.i)]))
 ns.forEach(o=>point(o,6,colors[S.palette(g,o.own)]||colors[4]))
 m.strokeStyle='white';m.lineWidth=2;m.strokeRect(180+(cam.x-field.width/2)*.28/g.z,78+(cam.y-field.height/2/Y)*.19/g.z,field.width*.28/g.z,field.height/Y*.19/g.z)
}
// Smooth motion between authoritative snapshots; keep command coordinates unchanged.
let previous=null,snapshotAt=0,compact=false
const played=new Map()
function audioEvents(t){
 const play=(id,x,y,notes)=>{
  if(played.has(id))return
  played.set(id,t)
  if(muted||!sound||Math.abs(x-cam.x)>field.width*.55||Math.abs(y-cam.y)*Y>field.height*.55)return
  notes.forEach(([f,to,len,delay=0,volume=.04])=>{
   const a=sound.createOscillator(),v=sound.createGain(),time=sound.currentTime+delay
   a.type=f<200?'sine':'triangle'
   a.frequency.setValueAtTime(f,time);a.frequency.exponentialRampToValueAtTime(to,time+len)
   v.gain.setValueAtTime(.0001,time);v.gain.linearRampToValueAtTime(volume,time+.015)
   v.gain.exponentialRampToValueAtTime(.0001,time+len)
   a.connect(v);v.connect(sound.destination);a.start(time);a.stop(time+len)
  })
 }
 for(const z of g.zones){
  const id=z.i+'-'+z.type+'-'+z.start
  const chords=[[[392,784,.42],[587,880,.48,.1]],[[220,110,.63],[440,660,.39,.1]],[[523,659,.38],[784,988,.4,.14]],[[155,311,.32],[587,147,.41,.05]]]
  const notes=chords[Math.floor(z.type/5)]
  if(z.type%5===4)notes.push([146,47,1.2,.04,.1],[880,1320,1,.24])
  play(id,z.x,z.y,notes)
  if((z.type===0||z.type===16)&&z.done)play('strike'+id,z.x,z.y,[[185,43,.38,0,.1],[1220,156,.22]])
 }
 for(const p of g.p){
  if(p.evolved&&g.t-p.evolved<.5)play('age'+p.age+'-'+p.evolved,cam.x,cam.y,[[392,392,.36],[494,494,.4,.12],[784,784,.61,.23]])
 }
 const f=g.fx.find(o=>o.dead)||g.fx[0]
 if(f)play('hit'+Math.floor(f.t*6),f.u,f.v,f.dead?[[142,32,.42,0,.09]]:[[320,88,.11,0,.016]])
 for(const [id,at] of played)if(t-at>25000)played.delete(id)
}
let lastLabels=0
function frame(t){
 const dt=Math.min((t-last)/1000,.25);last=t
 if(!home&&!paused&&!g.end){
  if(!online){acc+=dt*rate;while(acc>=.1){S.tick(g);acc-=.1}}
   }
 if(!home&&!screenName&&!drag&&!touches.size){
  const dx=(touchMode?0:edgeX)+(keys.d||0)-(keys.a||0),dy=(touchMode?0:edgeY)+(keys.s||0)-(keys.w||0)
  if(dx||dy)focusAt({x:cam.x+dx*dt*420/zoom,y:cam.y+dy*dt*520/zoom})
 }
 Art.start(ctx,cam.x,cam.y,field.width,field.height,t/1000,g)
 const blend=S.clamp((t-snapshotAt)/100,0,1)
 let scene=g
 if(online&&previous&&!g.end){
  scene={...g,a:g.a.map(o=>{
   const a=previous.get(o.id)
   if(!a||!S.specs[o.k][4])return o
   return {...o,x:a.x+(o.x-a.x)*blend,y:a.y+(o.y-a.y)*blend}
  })}
 }
 if(!home&&!paused)audioEvents(t)
 visualUnits=online?new Map(scene.a.map(o=>[o.id,o])):null
 Art.paint(scene,selectionDraft??sel,aim>=0?preview():build?{...world(pointer.x,pointer.y),k:build,i:me}:null,home,g.t+(g.end||paused?0:online?blend*.1:acc),compact)
 if(!home&&(t-lastLabels>(touchMode?90:32))){labels();lastLabels=t}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
setInterval(()=>{if(!home)refresh()},160)
function preview(){
 const point=world(pointer.x,pointer.y)
 return {...point,r:S.radius(mine(),aim),...S.aimInfo(g,me,aim,point)}
}
// Unit hit regions follow the rendered sprite rather than only its ground anchor.
function rendered(o){return visualUnits?.get(o.id)||o}
function hitBox(o,rect=viewRect(),touch=false){
 const q=project(rendered(o),rect),sx=rect.width/field.width,sy=rect.height/field.height
 const mobile=!!S.specs[o.k][4],large=o.k==='tank',hq=o.k==='hq'
 const half=Math.max(touch?10:7,(mobile?(large?20:15):hq?47:32)*sx)
 const top=Math.max(touch?16:9,(mobile?(large?31:23):hq?91:59)*sy)
 const bottom=Math.max(4,(mobile?8:19)*sy)
 return {left:q.x-half,right:q.x+half,top:q.y-top,bottom:q.y+bottom,cx:q.x,cy:q.y-top*.43}
}
function hitPoint(o,point,rect,touch){const h=hitBox(o,rect,touch);return point.x>=h.left&&point.x<=h.right&&point.y>=h.top&&point.y<=h.bottom}
function closestUnit(point,predicate,touch=false){
 const rect=viewRect()
 return g.a.filter(o=>o.h>0&&predicate(o)&&hitPoint(o,point,rect,touch)).sort((a,b)=>{
  const score=o=>{const h=hitBox(o,rect,touch);return Math.hypot(point.x-h.cx,point.y-h.cy)}
  return Number(!S.specs[a.k][4])-Number(!S.specs[b.k][4])||score(a)-score(b)
 })[0]
}
function withinBox(start,end,touch=false){
 const l=Math.min(start.x,end.x),r=Math.max(start.x,end.x),t=Math.min(start.y,end.y),b=Math.max(start.y,end.y),rect=viewRect()
 return g.a.filter(o=>{
  if(o.i!==me||o.h<=0||!S.specs[o.k][4])return false
  const h=hitBox(o,rect,touch)
  return h.left<=r&&h.right>=l&&h.top<=b&&h.bottom>=t
 }).map(o=>o.id)
}
function combined(ids,base,add){return [...new Set([...(add?base:[]),...ids])]}
function drawBox(start,end,base,add,touch){
 const b=$('selectBox');b.hidden=false
 Object.assign(b.style,{left:Math.min(start.x,end.x)+'px',top:Math.min(start.y,end.y)+'px',width:Math.abs(start.x-end.x)+'px',height:Math.abs(start.y-end.y)+'px'})
 selectionDraft=combined(withinBox(start,end,touch),base,add)
 $('selectCount').textContent=selectionDraft.length+'기'
}
function finishBox(start,end,base,add,touch){
 const ids=combined(withinBox(start,end,touch),base,add)
 cancel();sel=ids;selectionDraft=null
 if(ids.length)soundFx(470)
 toast(ids.length+'기 선택')
}
function command(p,point=null,touch=false){
 const ids=mobileIds(sel)
 if(!ids.length)return toast(touchMode?'전투 부대 또는 일꾼을 선택하세요':'F로 전투 부대 또는 C로 일꾼을 선택하세요')
 const e=point?closestUnit(point,o=>!S.allied(g,o.i,me),touch):g.a.filter(o=>!S.allied(g,o.i,me)&&Math.hypot(o.x-p.x,(o.y-p.y)*Y-9)<(S.specs[o.k][4]?16:31)).sort((a,b)=>S.dist(a,p)-S.dist(b,p))[0]
 const ore=g.mines.findIndex(m=>Math.hypot(m.x-p.x,(m.y-p.y)*Y-7)<27+(touch?7:0))
 const node=g.nodes.find(n=>Math.abs(n.x-p.x)<41&&p.y-n.y<45&&p.y-n.y>-100)
 if(send({k:'go',ids,x:e?.x??node?.x??p.x,y:e?.y??node?.y??p.y,target:e?.id,ore:e?-1:ore})){
  if(ore>=0&&!e&&g.a.some(o=>o.k==='bot'&&ids.includes(o.id)))toast(ore%2===1?'고순도 광맥 채굴 지시':'광맥 채굴 지시')
  soundFx(760);const pos=project(e||node||p),mark=document.createElement('div')
  mark.style.cssText='position:absolute;pointer-events:none;border-radius:50%;border:2px solid #deffff;width:36px;height:19px;left:'+(pos.x-18)+'px;top:'+(pos.y-9)+'px'
  document.body.append(mark);mark.animate?.([{transform:'scale(1.5)'},{transform:'scale(.4)',opacity:0}],400);setTimeout(()=>mark.remove(),400)
 }
}
field.oncontextmenu=$('mini').oncontextmenu=e=>e.preventDefault()
$('mini').onpointerdown=e=>{
 if(home||screenName||g.end)return
 e.preventDefault()
 const r=$('mini').getBoundingClientRect(),p={x:((e.clientX-r.left)/r.width*360-180)/.28*g.z,y:((e.clientY-r.top)/r.height*156-78)/.19*g.z}
 if(e.button===2||mapOrder){
  if(aim>=0||build)cancel()
  else command(p)
  setMapOrder()
 }else focusAt(p)
}
function zoomTo(value,x=innerWidth/2,y=innerHeight/2){
 if(home||screenName||drag||g.end)return
 const p=world(x,y),next=S.clamp(value,minZoom(),2.25)
 if(next===zoom)return
 zoom=next;size()
 const after=world(x,y)
 focusAt({x:cam.x+p.x-after.x,y:cam.y+p.y-after.y})
}
$('out').onclick=()=>zoomTo(zoom/1.25)
$('in').onclick=()=>zoomTo(zoom*1.25)
$('zoom').onclick=()=>zoomTo(1)
document.addEventListener('wheel',e=>{
 if(home||screenName||g.end||e.target.closest('#detail')||!e.deltaY)return
 e.preventDefault()
 pointer={x:e.clientX,y:e.clientY}
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
 zoomTo(zoom*Math.exp(-S.clamp(delta,-200,200)*.0019),pointer.x,pointer.y)
},{passive:false})
// Shared drag selection, pointer capture and gesture lifecycle.
const touches=new Map()
const HOLD_MS=280,TOUCH_SLOP=7
let gesture=null,targetPending=false,holdTimer=null
function clearHold(){clearTimeout(holdTimer);holdTimer=null;$('holdIndicator').hidden=true}
function resetTouch(){clearHold();touches.clear();gesture=null;selectionDraft=null;$('selectBox').hidden=true}
function abortInput(){drag=null;resetTouch()}
const touchPoint=e=>({x:e.clientX,y:e.clientY})
const touchDistance=(a,b)=>Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))
const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
function capture(e){try{field.setPointerCapture(e.pointerId)}catch{}}
function panBy(from,to){
 const r=viewRect()
 focusAt({x:cam.x+(from.x-to.x)*field.width/r.width,y:cam.y+(from.y-to.y)*field.height/r.height/Y})
}
function armSelection(active){
 if(!active||gesture!==active||active.mode!=='pending'||active.moved||touches.size!==1||home||screenName||g.end||!active.canSelect)return false
 clearHold();active.mode='box'
 const ring=$('holdIndicator');ring.hidden=false
 ring.style.left=active.start.x+'px';ring.style.top=active.start.y+'px'
 soundFx(680,.06,.018)
 return true
}
function touchDown(e){
 if(home||screenName||g.end)return
 e.preventDefault();capture(e);$('tip').hidden=true;hover=-1
 const point=touchPoint(e);touches.set(e.pointerId,point);pointer=point
 if(touches.size===1){
  const active=gesture={start:point,last:point,started:performance.now(),moved:false,base:sel.slice(),add:addMode,mode:'pending',canSelect:aim<0&&!build&&!mapOrder}
  if(active.canSelect)holdTimer=setTimeout(()=>armSelection(active),HOLD_MS)
 }else{
  clearHold()
  const [a,b]=touches.values()
  gesture={mode:'pinch',distance:touchDistance(a,b),mid:midpoint(a,b)}
  selectionDraft=null;$('selectBox').hidden=true
 }
}
function touchMove(e){
 if(!touches.has(e.pointerId)||!gesture)return
 const point=touchPoint(e);touches.set(e.pointerId,point);pointer=point
 if(touches.size>=2){
  clearHold()
  const [a,b]=touches.values(),mid=midpoint(a,b),distance=touchDistance(a,b)
  if(gesture.mode!=='pinch'){gesture={mode:'pinch',distance,mid};return}
  const anchor=world(gesture.mid.x,gesture.mid.y)
  zoomTo(zoom*distance/gesture.distance,mid.x,mid.y)
  const after=world(mid.x,mid.y)
  focusAt({x:cam.x+anchor.x-after.x,y:cam.y+anchor.y-after.y})
  gesture.distance=distance;gesture.mid=mid
  return
 }
 if(gesture.mode==='pinch'||gesture.mode==='blocked')return
 const moved=Math.hypot(point.x-gesture.start.x,point.y-gesture.start.y)>TOUCH_SLOP
 if(!gesture.moved&&!moved)return
 if(gesture.mode==='pending'){
  // A delayed timer must not turn an already moving finger into a box drag.
  if(performance.now()-gesture.started>=HOLD_MS)armSelection(gesture)
  if(gesture.mode==='pending'){clearHold();gesture.mode='pan'}
 }
 gesture.moved=true;clearHold()
 if(gesture.mode==='box')drawBox(gesture.start,point,gesture.base,gesture.add,true)
 else panBy(gesture.last,point)
 gesture.last=point
}
function targetAt(point){
 if(targetPending)return
 const p=world(point.x,point.y)
 let order
 if(aim>=0){
  const {error}=S.aimInfo(g,me,aim,p)
  if(error)return toast(error)
  order={k:'cast',j:aim,...p}
 }else if(build)order={k:build,...p}
 else return
 if(!online){if(send(order))cancel();return}
 const rev=selectionRevision
 targetPending=true
 request('order',{...session,order}).then(()=>{if(rev===selectionRevision)cancel()}).catch(e=>toast(e.message)).finally(()=>{targetPending=false})
}
function selectOne(hit,add=false){
 if(!hit){if(!add){cancel();sel=[]}return}
 if(add&&!S.specs[hit.k][4])return
 const next=combined([hit.id],sel,add)
 if(!S.specs[hit.k][4]){if(tab!==0)setTab(0);sel=next}
 else{cancel();sel=next;soundFx(470)}
}
function touchTap(point,add=addMode){
 if(aim>=0||build)return targetAt(point)
 if(mapOrder){command(world(point.x,point.y),point,true);setMapOrder();return}
 const hit=closestUnit(point,o=>o.i===me,true)
 // Prefer an explicit enemy target over a nearby friendly tap hit region.
 const enemy=closestUnit(point,o=>!S.allied(g,o.i,me),true)
 if(enemy&&mobileIds(sel).length&&!hit&&!add)return command(world(point.x,point.y),point,true)
 if(hit)return selectOne(hit,add)
 if(mobileIds(sel).length&&!add)return command(world(point.x,point.y),point,true)
 if(!add){cancel();sel=[]}
}
function touchUp(e){
 if(!touches.has(e.pointerId))return
 const point=touchPoint(e),done=gesture
 // Account for a hold even if the browser delayed the timer until release.
 if(done?.mode==='pending'&&performance.now()-done.started>=HOLD_MS)armSelection(done)
 touches.delete(e.pointerId);clearHold()
 if(touches.size){
  if(touches.size>=2){const [a,b]=touches.values();gesture={mode:'pinch',distance:touchDistance(a,b),mid:midpoint(a,b)}}
  else gesture={mode:'blocked'}
  return
 }
 resetTouch()
 if(!done||screenName||g.end||done.mode==='pinch'||done.mode==='blocked')return
 const moved=done.moved||Math.hypot(point.x-done.start.x,point.y-done.start.y)>TOUCH_SLOP
 if(done.mode==='box'){
  if(moved)finishBox(done.start,point,done.base,done.add,true)
  else {const hit=closestUnit(point,o=>o.i===me,true);if(hit)selectOne(hit,done.add)}
 }else if(!moved&&done.mode==='pending')touchTap(point,done.add)
}
field.onpointerdown=e=>{
 if(e.pointerType==='touch'||e.pointerType==='pen')return touchDown(e)
 if(home||screenName||g.end||drag)return
 const point=touchPoint(e);pointer=point
 if(e.button===2){
  if(aim>=0||build)return cancel()
  return command(world(point.x,point.y),point)
 }
 if(e.button!==0&&e.button!==1)return
 e.preventDefault();capture(e)
 const pan=e.button===1||e.altKey
 drag={id:e.pointerId,start:point,last:point,mode:pan?'pan':aim>=0||build?'target':'box',base:sel.slice(),add:!!e.shiftKey,moved:false}
}
field.onpointermove=e=>{
 if(e.pointerType==='touch'||e.pointerType==='pen')return touchMove(e)
 const point=touchPoint(e);pointer=point
 if(!drag||drag.id!==e.pointerId)return
 if(Math.hypot(point.x-drag.start.x,point.y-drag.start.y)>4)drag.moved=true
 if(!drag.moved)return
 if(drag.mode==='pan')panBy(drag.last,point)
 else if(drag.mode==='box')drawBox(drag.start,point,drag.base,drag.add,false)
 drag.last=point
}
field.onpointercancel=abortInput
field.onlostpointercapture=e=>{if(touches.has(e.pointerId)||drag?.id===e.pointerId)abortInput()}
field.onpointerup=e=>{
 if(e.pointerType==='touch'||e.pointerType==='pen')return touchUp(e)
 if(!drag||drag.id!==e.pointerId)return
 const d=drag,point=touchPoint(e)
 abortInput()
 if(home||screenName||g.end||d.mode==='pan')return
 const moved=d.moved||Math.hypot(point.x-d.start.x,point.y-d.start.y)>4
 if(d.mode==='target'){if(!moved)targetAt(point);return}
 if(moved)finishBox(d.start,point,d.base,d.add||e.shiftKey,false)
 else selectOne(closestUnit(point,o=>o.i===me),d.add||e.shiftKey)
}
setMapOrder(false);setAdd(false)
const keyOf=e=>e.code?.startsWith('Key')?e.code.slice(3).toLowerCase():e.key.toLowerCase()
onkeydown=e=>{
 const k=keyOf(e)
 if(e.isComposing||e.keyCode===229)return
 if(k==='escape'&&!$('chatPanel').hidden){closeChat();e.preventDefault();return}
 if(k==='escape'){
  if(screenName==='result')return
  if(screenName==='waiting'||screenName==='lobby')return menu()
  if(screenName)return closeModal()
  if(build||aim>=0||tab>=0||groupOpen||mapOrder||!$('detail').hidden){abortInput();return cancel()}
  return pause()
 }
 if(e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return
 if(home||screenName||g.end)return
 if(k==='enter'&&online){e.preventDefault();if(!e.repeat)openChat(e.shiftKey?'all':g.duo?'team':'all',true);return}
 if(e.metaKey||e.altKey||e.ctrlKey&&!/^[1-9x]$/.test(k))return
 if(k===' '){e.preventDefault();base()}
 keys[k]=1
 if(e.repeat)return
 if(/^[5-9]$/.test(k)){
  e.preventDefault();if(e.ctrlKey)saveGroup(k);else recallGroup(k)
 }
 if(k==='t')stopUnits()
 if(k==='h')base()
 if(k==='f')army()
 if(k==='c')selectBots()
 if(k==='b')setTab(1)
 if(k==='p')setTab(0)
 if(k==='k')detail()
 if(hot.includes(k)&&k){
  e.preventDefault()
  if(e.ctrlKey)send({k:'learn',j:hot.indexOf(k)})
  else use(hot.indexOf(k))
 }

}
onkeyup=e=>keys[keyOf(e)]=0
onmousemove=e=>{
 if(touchMode||touches.size||document.activeElement===$('chatInput')){edgeX=edgeY=0;return}
 edgeX=e.clientX<7?-1:e.clientX>innerWidth-7?1:0
 edgeY=e.clientY<7?-1:e.clientY>innerHeight-7?1:0
}
document.addEventListener('mouseleave',()=>{edgeX=edgeY=0})
onblur=()=>{edgeX=edgeY=0;keys={};abortInput();if(!home&&!online&&!screenName)pause()}

// Rooms use the same simulation as offline play. Only orders leave the client.
let session=null,stream=null
let chatChannel='all',chatBuffer={all:[],team:[]},chatUnread={all:0,team:0},chatMuted=false,chatSending=false
function refreshChatBadge(){
 const count=chatUnread.all+chatUnread.team
 $('chatToggle').textContent='채팅'+(count?' '+Math.min(count,99):'')
 $('chatAll').textContent='전체'+(chatUnread.all?' '+Math.min(chatUnread.all,99):'')
 $('chatTeam').textContent='팀'+(chatUnread.team?' '+Math.min(chatUnread.team,99):'')
 $('chatAll').setAttribute('aria-pressed',String(chatChannel==='all'))
 $('chatTeam').setAttribute('aria-pressed',String(chatChannel==='team'))
}
function closeChat(){
 $('chatInput').blur?.();$('chatPanel').hidden=true
 $('chatToggle').setAttribute('aria-expanded','false')
}
function resetChat(visible=online){
 closeChat();chatBuffer={all:[],team:[]};chatUnread={all:0,team:0}
 chatChannel=g.duo?'team':'all';chatMuted=false;chatSending=false
 $('chatToggle').hidden=!visible;$('chatTeam').hidden=!g.duo
 $('chatInput').value='';$('chatStatus').textContent='개인정보는 공유하지 마세요.'
 $('chatMute').setAttribute('aria-pressed','false');$('chatMute').textContent='차단'
 $('chatSend').disabled=false;$('chatLog').textContent=''
 refreshChatBadge()
}
function renderChat(){
 const log=$('chatLog');log.textContent=''
 const messages=chatBuffer[chatChannel]
 if(!messages.length)log.textContent=chatMuted?'다른 플레이어의 채팅을 숨겼습니다.':chatChannel==='team'?'아군에게만 보이는 채팅입니다.':'모든 참가자에게 보이는 채팅입니다.'
 for(const m of messages){
  const row=document.createElement('div'),name=document.createElement('b'),body=document.createElement('span')
  name.textContent=(m.i===me?'나 · ':g.duo&&S.allied(g,me,m.i)?'아군 · ':'')+S.civs[g.p[m.i].c][0]+' '+(m.i+1)+'P '
  name.style.color=colors[S.palette(g,m.i)];body.textContent=m.text
  row.append(name,body);log.append(row)
 }
 log.scrollTop=log.scrollHeight
}
function openChat(channel=chatChannel,focus=false){
 if(!online||home||g.end||screenName)return
 chatChannel=channel==='team'&&g.duo?'team':'all'
 $('chatPanel').hidden=false;$('chatToggle').setAttribute('aria-expanded','true')
 chatUnread[chatChannel]=0;refreshChatBadge();renderChat()
 if(focus){keys={};edgeX=edgeY=0;$('chatInput').focus?.()}
}
function receiveChat(m){
 if(!g.p[m.i]||!['all','team'].includes(m.channel)||typeof m.text!=='string')return
 if(m.channel==='team'&&(!g.duo||!S.allied(g,me,m.i)))return
 if(chatMuted&&m.i!==me)return
 const list=chatBuffer[m.channel];list.push(m);if(list.length>50)list.shift()
 if(!$('chatPanel').hidden&&m.channel===chatChannel)renderChat()
 else if(m.i!==me)chatUnread[m.channel]++
 refreshChatBadge()
}
async function sendChat(){
 if(chatSending||!session||!online||home||g.end)return
 const input=$('chatInput'),message=input.value.trim()
 if(!message)return
 const current=session;chatSending=true;$('chatSend').disabled=true
 try{
  await request('chat',{...current,channel:chatChannel,text:message})
  if(session===current){if(input.value.trim()===message)input.value='';$('chatStatus').textContent='개인정보는 공유하지 마세요.'}
 }catch(e){if(session===current)$('chatStatus').textContent=e.message}
 finally{if(session===current){chatSending=false;$('chatSend').disabled=false}}
}
$('chatToggle').onclick=()=>{if($('chatPanel').hidden)openChat();else closeChat()}
$('chatClose').onclick=closeChat
$('chatAll').onclick=()=>openChat('all')
$('chatTeam').onclick=()=>openChat('team')
$('chatMute').onclick=()=>{
 chatMuted=!chatMuted
 $('chatMute').textContent=chatMuted?'차단 해제':'차단';$('chatMute').setAttribute('aria-pressed',String(chatMuted))
 if(chatMuted)for(const channel of ['all','team']){chatBuffer[channel]=chatBuffer[channel].filter(m=>m.i===me);chatUnread[channel]=0}
 refreshChatBadge();renderChat()
}
$('chatSend').onclick=sendChat
$('chatInput').onfocus=()=>{keys={};edgeX=edgeY=0}
$('chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();sendChat()}}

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
 $('quick').disabled=$('create').disabled=$('join').disabled=true
 try{
  const data=await request(action,{code,c:choice,...mode()})
  if(screenName!=='lobby'){request('leave',data).catch(()=>{});return}
  session=data
  if(data.count===4)Art.prepare({z:2})
  const quick=data.quick===true
  const title=quick?'빠른 대전 · 상대 찾는 중':data.duo?'2 vs 2 · '+(data.i<2?'A팀':'B팀')+' 대기 중':'상대 대기 중'
  const body=quick?'<div id="matchPulse" aria-hidden="true">◈</div><p>같은 경기 방식을 선택한 플레이어를 찾고 있습니다.<br>인원이 모이면 자동으로 시작합니다.</p><p id="members" aria-live="polite"></p><button id="cancel">매칭 취소</button>':'<p>같은 서버의 친구에게 아래 코드를 알려주세요.</p><p id="members"></p><div id="code">'+data.code+'</div><button id="copy">코드 복사</button><button id="cancel">방 나가기</button>'
  modal(title,body,'waiting')
  if(!quick)$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(data.code);toast('코드 복사 완료')}catch{toast('코드를 직접 선택해 복사하세요')}}
  $('cancel').onclick=menu
  const channel=stream=new EventSource('/api/events?'+new URLSearchParams({code:data.code,token:data.token}))
  let retry
  channel.onerror=()=>{
   if(stream!==channel||g.end)return
   toast('연결 복구 중')
   retry??=setTimeout(()=>{if(stream===channel){menu();toast('서버 연결이 끊어졌습니다')}},16000)
  }
  channel.onopen=()=>{clearTimeout(retry);retry=null}
  channel.addEventListener('seat',evt=>{if(channel===stream){const seat=JSON.parse(evt.data);if(Number.isInteger(seat)){data.i=seat;if(session)session.i=seat}}})
  channel.addEventListener('chat',evt=>{if(stream===channel&&!home){try{receiveChat(JSON.parse(evt.data))}catch{}}})
 channel.onmessage=evt=>{
   if(channel!==stream)return
   const state=JSON.parse(evt.data)
   if(state.lobby){
    if(Number.isInteger(state.seat)){data.i=state.seat;if(session)session.i=state.seat}
    if($('members'))$('members').textContent=state.quick?
     state.lobby.length+' / '+state.count+'명 매칭 중 · '+(state.duo?'2대2 팀전':state.count===2?'1대1':'4인 개인전'):
     state.lobby.length+' / '+state.count+'명　'+state.lobby.map((c,i)=>(state.duo?(i<2?'A ':'B '):'')+S.civs[c][0]).join(' · ')
    return
   }
   if(state.expired){menu();toast('대기 시간이 만료되었습니다');return}
   if(home)start(state,data.i,true)
   else {previous=new Map(g.a.map(o=>[o.id,o]));snapshotAt=performance.now();g=state}
   if(g.end){channel.close();refresh()}
  }
 }catch(e){toast(e.message);if($('create'))$('quick').disabled=$('create').disabled=$('join').disabled=false}
}
$('multi').onclick=()=>{
 if(location.protocol==='file:'){
  modal('멀티플레이','<p>온라인 경기는 모든 플레이어가 같은 NEXUS 서버에 접속해야 합니다. 프로젝트 폴더에서 <b>npm start</b>를 실행하면 서버가 열립니다. 단일 파일에서는 싱글 플레이를 이용할 수 있습니다.</p><button id="back">돌아가기</button>','lobby')
  $('back').onclick=menu
 }else setup(true)
}
