// Original pixel landscape. Static terrain and vegetation are cached at sprite resolution.
const Art=(()=>{
 const W=2200,H=1240,Y=.63
 let c,seed=135,now=0
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function line(x,y,u,v,col,w=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))))
  for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,col)
 }
 function oval(x,y,w,h,col){
  for(let j=-h;j<=h;j++){let d=Math.round(w*Math.sqrt(1-j*j/(h*h)));box(x-d,y+j,2*d+1,1,col)}
 }
 function tri(x,y,w,h,col){
  for(let j=0;j<h;j++){let d=Math.floor(w*j/h);box(x-d,y+j,d*2+1,1,col)}
 }
 function ring(x,y,w,h,col,l=1){
  for(let j=0;j<Math.ceil(6.29*w);j++)box(x+Math.cos(j/w)*w,y+Math.sin(j/w)*h,l,l,col)
 }
 function glow(x,y,r,col){
  const gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'transparent')
  box(x-r,y-r,2*r,2*r,gr)
 }
 const dark='#13263b',shade='#20354a',iron='#475d73',steel='#879cad',white='#e8eee4',light='#fffad8',cyan='#59fff8',gold='#ffbb40'
 const colors=[['#1952a4','#258cf4','#5ce5ff'],['#aa3042','#f4513b','#ffb87d'],['#563782','#ae66ed','#e9baff'],['#08704c','#2db768','#a4ffb4'],['#855527','#de8b26','#ffe380']]
 function tree(x,y,size){
  const n=Math.round(size)
  oval(x+3,y+1,n*.7,3,'#1b493b59')
  box(x-1,y-7,3,8,'#69432c')
  const pal=pick([['#143c39','#17614b','#318656','#79b951'],['#174449','#176456','#258953','#54ab56'],['#214a36','#417431','#81a832','#cdd740']])
  for(let j=0;j<3;j++){
   const r=Math.floor(n*(.53-j*.105)),t=y-n*.78-4-j*n*.31
   tri(x,t,r,n*.75,pal[0]);tri(x-1,t-1,r*.89,n*.63,pal[1]);tri(x-2,t,r*.61,n*.49,pal[2]);tri(x-1,t-1,r*.29,n*.29,pal[3])
   for(let k=0;k<r;k++)box(x-rnd()*r*.8,t+rnd()*n*.32+n*.23,2,1,pick(pal.slice(1)))
  }
 }
 function surface(){
  const b=document.createElement('canvas');b.width=W;b.height=H;c=b.getContext('2d',{alpha:false});c.translate(W/2,H/2)
  const sea=['#07304b','#093956','#0a4560','#09506b','#09647a','#087d8f','#0f99a0','#37bbad','#7dd9be']
  box(-1100,-620,W,H,sea[0])
  const coast=[]
  for(let x=-900;x<=900;x++){
   const base=Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/631,3)),1/2.4)*246
   const rough=5*Math.sin(x*.077)+2*Math.sin(x*.31)+1.5*Math.sin(x*.52)+8*Math.sin(x*.018)
   for(let d of [-1,1]){
    const top=base?Math.round(base+rough*d+Math.sin(x*.041)*5+1):0
    for(let j=0;j<400;j+=2){
     const h=Math.max(0,Math.abs(x)-631)
     const q=Math.hypot(h*.82,j+Math.max(0,top)-base)+2*Math.sin(x/8+j)+rnd()*4
     const index=q<10?8:q<22?7:q<33?6:q<52?5:q<76?4:q<110?3:q<150?2:q<188?1:0
     box(x,d>0?Math.max(0,top)+j:-Math.max(0,top)-j-1,1,2,sea[index])
    }
   }
   if(base>0)coast.push([x,Math.round(-base+rough),Math.round(base+rough)])
  }
  for(let j=0;j<18000;j++){
   let x=rnd()*1850-925,y=rnd()*850-425
   box(x,y,1+rnd()*9,1,pick(['#62ddde30','#8dffed24','#07274727']))
   if(rnd()<.045)box(x,y,2+rnd()*4,1,'#beffed9a')
  }
  for(let [x,t,b] of coast){
   const cliff=Math.floor(11+9*Math.cos(x*.063)+rnd()*3),tone=Math.sin(Math.floor(x/4)*41)+Math.sin(x*.18)
   box(x,b,1,cliff+5,'#b2f3cf')
   box(x,b-2,1,cliff+4,'#437879')
   box(x,b-4,1,cliff+4,tone>.7?'#98735c':tone<-.3?'#4e4850':'#70554a')
   box(x,b-5,1,Math.floor(cliff*.64)+5,tone>.7?'#dfaa70':tone<-.3?'#805649':'#ad7250')
   box(x,t-3,1,5,'#f2d688')
   box(x,t,1,b-t+1,'#6a873b')
   box(x,t+1,1,b-t-4,'#a3c650')
   for(let y=t+4;y<b-6;y+=2){
    let val=Math.sin(.025*x+.014*y)+Math.cos(.078*y-.016*x)+.52*Math.cos(.092*x+.045*y)+rnd()*.55+.31*Math.sin(y*.25+x*.05)
    box(x,y,1,2,val>2?'#b0c756':val>1?'#9ebf51':val>0?'#90b84c':val>-.95?'#82b04b':'#73a44a')
   }
  }
  // Worn paths and inset utility conduits.
  for(let d of [-1,1]){
   for(const [u,v,m,n] of [[0,0,420,0],[0,0,0,154],[0,154,257,154],[257,154,420,0],[420,0,502,-43],[420,0,398,68]]){
    const len=Math.hypot(u-m,v-n)
    for(let j=0;j<len;j++){
     const x=d*(u+(m-u)*j/len),y=d*(v+(n-v)*j/len)
     oval(x,y,9+rnd()*3,6,'#a4af56');oval(x,y,8,5,'#cfb769')
    }
    for(let j=0;j<len;j++){
     box(d*(u+(m-u)*j/len)+rnd()*12-6,d*(v+(n-v)*j/len)+rnd()*8-4,2+rnd()*4,1,pick(['#e6ce87','#bd9e5f']))
    }
   }
  }
  for(let j=0;j<17000;j++){
   const x=rnd()*1240-620,y=rnd()*460-230
   if(!Sim.land(x,y/Y))continue
   box(x,y,1+rnd()*3,1,pick(['#53763a50','#fff78955','#fdf09b50']))
   if(rnd()<.13){
    box(x,y-1,1,2,'#568b42');box(x+2,y-2,1,2,'#69a044')
    if(rnd()<.22)box(x,y-2,2,1,pick(['#fff8b1','#f58d3f','#ffffff']))
   }
  }
  const forest=[],initial=Sim.create().mines
  for(let j=0;j<185;j++){
   let a=rnd()*Math.PI*2,x=582*Math.cos(a),y=213*Math.sin(a)
   if(Math.abs(x)<90||Math.abs(x)>534&&Math.abs(y)<66)continue
   for(let k=0;k<6;k++){
    const u=x+rnd()*56-28,v=y+rnd()*30-15
    if(Sim.land(u,v/Y)&&!initial.some(m=>Math.hypot(m.x-u,m.y*Y-v)<39))forest.push([u,v,8+rnd()*17])
   }
  }
  for(let j=0;j<95;j++){
   let x=rnd()*1030-515,y=rnd()*330-165
   if(Math.abs(y)<53||Math.abs(x)<90||Math.abs(x)>280||initial.some(m=>Math.hypot(m.x-x,m.y*Y-y)<52))continue
   for(let z=0;z<4;z++)forest.push([x+rnd()*28,y+rnd()*13,6+rnd()*10])
  }
  forest.sort((a,b)=>a[1]-b[1]).forEach(t=>tree(...t))
  return b
 }
 function crystals(mines){
  seed=179
  for(const m of mines){
   let x=m.x,y=m.y*Y
   oval(x,y,27,13,'#5a743e');oval(x,y-2,24,12,'#84785a')
   for(let j=0;j<18;j++){
    const u=x+rnd()*40-20,v=y+rnd()*16-8,h=rnd()*15+6
    oval(u,v,5,3,'#414854');box(u-3,v-h,7,h,'#a75d17')
    tri(u,v-h-5,5,6,'#fff2a1');box(u-2,v-h,4,h-2,'#ffbf38');box(u-2,v-h,1,h-5,'#fffedb')
   }
  }
 }
 const map=surface()
 const sprites=new Map()
 let bounds
 // Cache animated sprite frames and skip off-camera objects.

 function platform(w,h,z,top,front){
  for(let j=0;j<=z;j++)oval(0,-j,w,h,j===0?dark:j===z?top:j===z-1?white:front)
 }
 function pod(x,y,w,h,col){
  box(x-w,y-h,w*2,h,dark)
  box(x-w+2,y-h+1,w*2-4,h-3,iron);box(x-w+3,y-h+1,w*1.2,h-4,steel)
  oval(x,y-h,w,Math.floor(w*.43),dark)
  oval(x,y-h-1,w-1,Math.floor(w*.38),white)
  box(x-w+1,y-h+3,2*w-2,3,col)
  box(x-w+3,y-h+3,w-3,1,light)
  box(x+w-5,y-h+7,2,h-9,shade)
 }
 function beacon(x,y,h,col){
  box(x-1,y-h,2,h,shade);box(x,y-h,1,h,white)
  box(x-1,y-h-1,3,3,col);glow(x,y-h,6,col+'99')
 }
 function flag(x,y,h,col){
  beacon(x,y,h,gold)
  for(let j=0;j<18;j++)box(x+j,y-h+2+Math.sin(now*4+j*.34)*1.6,1,10-j*.15,j<3?white:j<14?col:dark)
 }
 function turbine(x,y){
  box(x-2,y-27,5,27,iron);box(x-1,y-27,3,27,white)
  for(let j=0;j<3;j++){
   const t=now*1.1+j*2.094
   for(let l=1;l<19;l++)box(x+l*Math.sin(t),y-27+l*Math.cos(t),l>14?1:2,2,l>15?gold:white)
  }
  oval(x,y-27,3,2,shade);box(x-1,y-28,3,2,gold)
 }
 function sprite(k,i,age=0,civ=0){
  const [lo,col,hi]=colors[i]||colors[2],b=Math.round(Math.sin(now*3)*1.7)
  if(Sim.troops.includes(k)){
   const heavy=k==='tank',r=heavy?13:9
   oval(2,1,r+2,5,'#21344065')
   c.translate(0,heavy?0:b-3)
   for(const d of [-1,1]){
    const x=d*(r-2)
    box(x-3,-9,6,11,dark);box(x-2,-9,4,8,iron);box(x-2,-9,3,4,white);box(x-2,-4,4,3,col)
    if(!heavy)box(x-1,0,2,2,cyan)
   }
   oval(0,-6,r-2,6,dark);oval(0,-8,r-3,5,white);oval(0,-8,r-4,4,col)
   box(-4,-7,8,3,shade);box(-3,-7,5,1,cyan)
   if(heavy||k==='ray')line(0,-11,i?-13:13,-14,shade,3)
   if(k==='medic'){box(-1,-14,3,8,light);box(-3,-12,7,3,light)}
   if(k==='bot'){box(-4,-13,8,4,gold);box(0,-15,2,3,cyan)}
   if(k==='ray')box(-2,-18,4,7,'#ed9bff')
   return
  }
  const big=k==='hq',core=k==='core',w=big?49:core?40:28
  oval(5,2,w+4,Math.round(w*.51),'#24394960')
  platform(w,Math.floor(w*.47),6,steel,shade)
  ring(0,-6,w-4,Math.floor(w*.42),white)
  ring(0,-6,w-7,Math.floor(w*.38),iron)
  for(let j=0;j<8;j++){
   const a=j*.785
   box(Math.cos(a)*(w-3)-2,Math.sin(a)*(w*.45)-7,5,3,shade)
   box(Math.cos(a)*(w-3)-1,Math.sin(a)*(w*.45)-7,3,1,hi)
  }
  if(big){
   const accent=Sim.civs[civ][3],stone=['#f6d88a','#e2a16b','#db9468','#ac3b2d'][civ]
   const h=27+age*8
   if(civ===0){
    for(let j=0;j<h;j++){
     const a=Math.round(38*j/h)
     box(-a,-h+j,2*a+1,1,j%6===0?'#b08442':stone)
     box(1,-h+j,a,1,j%6===0?'#814d32':'#c79545')
    }
    tri(0,-h-2,8,10,gold);oval(0,-h-9,6,6,gold);oval(-1,-h-10,4,4,light)
   }else if(civ===1){
    for(let j=0;j<age+3;j++){
     let w=38-j*5,t=-8*j
     box(-w,t-9,w*2,10,'#924c36');box(-w,t-9,w*1.5,8,stone);box(-w,t-9,w*2,2,light)
     for(let x=-w+4;x<w-3;x+=7)box(x,t-6,3,5,shade)
    }
    ring(0,-h-4,12,6,gold,2);oval(0,-h-4,4,4,hi)
   }else if(civ===2){
    for(let j of [-1,1,0]){
     let u=j*24,t=-h+Math.abs(j)*14
     box(u-12,t,25,-t,stone);box(u+6,t,7,-t,'#a44e38')
     oval(u,t,13,9,'#087775');oval(u-3,t-3,8,5,accent);box(u-14,t,28,3,light)
     for(let l=-1;l<2;l++)box(u+7*l-2,t+6,4,7,shade)
    }
    for(let j of [-1,1])line(12*j,-8,32*j,6,cyan,3)
   }else{
    for(let j=0;j<2+Math.floor(age*.75);j++){
     let w=39-j*5,t=-j*12
     box(-w+6,t-12,w*2-12,14,stone)
     for(let x=-w+9;x<w-7;x+=8)box(x,t-10,3,8,gold)
     tri(0,t-22,w,13,'#0c4d50');box(-w,t-11,w*2,3,'#229688')
     for(const d of [-1,1])line(w*d,t-15,(w-6)*d,t-10,gold,2)
    }
   }
   for(const d of [-1,1]){
    const x=d*37
    box(x-4,-12-age*6,9,18+age*6,iron);box(x-4,-14-age*6,9,4,accent)
    if(age>=1)beacon(x,-13-age*6,7+age*3,age>=3?cyan:gold)
    if(age>=2)box(x-2,-10-age*5,4,9+age*4,age>=3?cyan:col)
   }
   box(-10,-14,21,17,shade);box(-8,-12,17,14,col);box(-5,-10,11,13,dark)
   for(let l=0;l<8;l++)box(-9-l,4+l,19+2*l,1,l%2?iron:white)
   flag(23,-h+12,19,col)
   if(age===4){ring(0,-h-10+b,27,9,accent,2);glow(0,-h-12,28,accent+'99')}
  }else if(k==='mine'||k==='bay'){
   for(const j of [-1,1]){
    pod(j*12,-9,6,30+j*5,gold)
    for(let t=0;t<4;t++){
     const f=(now*.55+t*.25)%1
     oval(j*12+f*8,-39-j*5-f*20,Math.round(3+f*5),4,'rgba(242,247,230,'+(.65-.65*f)+')')
    }
   }
   pod(0,-3,20,18,col);box(-12,-15,24,16,dark)
   for(let j=0;j<4;j++)box(-10,-13+j*3,20,2,k==='mine'?iron:gold)
   if(k==='bay')flag(14,-25,24,col)
   else box(-8,-11,16,2,cyan)
  }else if(k==='lab'){
   pod(0,-2,19,17,col);oval(0,-24,15,13,lo);oval(0,-26,13,11,col)
   oval(-3,-29,8,7,hi);oval(-5,-32,4,2,light);ring(0,-23,17,6,white)
   beacon(19,-9,30,gold)
  }else if(k==='turret'){
   pod(0,-6,13,21,col)
   for(let j=0;j<2;j++)line(-3,-30+j*5,i?-24:22,-38+j*5,dark,4)
   pod(0,-22,10,11,col)
  }else{
   const h=core?24:13
   pod(0,-5,core?22:15,12,col)
   for(let j of [-1,1]){pod(j*(core?25:18),-4,5,core?38:23,col);beacon(j*(core?25:18),core?-42:-27,6,hi)}
   const y=-h-25+b
   glow(0,y,45,hi+'ac')
   for(let j=-h;j<=h;j++){let r=Math.floor((h-Math.abs(j))*.64);box(-r,y+j,2*r+1,1,j>0?lo:col);box(-r,y+j,r+1,1,j>0?col:hi);box(-r,y+j,1,1,light)}
   ring(0,y+8,h+5,6,hi)
  }
 }
 function start(ctx,x,y,w,h,t,g){
  now=t;c=ctx;bounds={x,y:y*Y,w:w/2+65,h:h/2+105}
  c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false
  box(0,0,w,h,'#07304b')
  c.translate(Math.round(w/2-x),Math.round(h/2-y*Y))
  c.drawImage(map,-W*g.z/2,-H*g.z/2,W*g.z,H*g.z)
  crystals(g.mines)
  for(let j=0;j<1300;j++){
   let u=Math.sin(j*173)*850*g.z,v=Math.sin(j*41)*440*g.z
   if(Math.pow(Math.abs(u)/656/g.z,3)+Math.pow(Math.abs(v)/278/g.z,2.4)<1)continue
   let p=Math.sin(t*2+j)
   if(p>.4)box(u+p*3,v,p*6,1,'#d6fffc80')
   if(p>.98&&j%3===0)box(u+5,v-2,1,5,white)
  }
 }
 function draw(x,y,k,i,age=0,alpha=1,civ=0){
  const phase=Math.floor(now*12)%72
  const key=[k,i,age,phase,civ].join('/')
  if(!sprites.has(key)){
   const old=c,cv=document.createElement('canvas')
   cv.width=118;cv.height=124;c=cv.getContext('2d')
   c.translate(58,94);sprite(k,i,age,civ)
   sprites.set(key,cv);c=old
   if(sprites.size>720)sprites.delete(sprites.keys().next().value)
  }
  c.globalAlpha=alpha;c.drawImage(sprites.get(key),Math.round(x)-58,Math.round(y*Y)-94);c.globalAlpha=1
 }
 function paint(g,sel,ghost,menu){
  for(const z of g.zones){
   const x=z.x,y=z.y*Y,t=g.t-z.start,r=z.r||97,col=Sim.civs[g.p[z.i].c][3]
   const a=z.type%5
   c.save()
   c.globalAlpha=.18;oval(x,y,r,Math.round(r*Y),col)
   c.globalAlpha=.85;ring(x,y,r,r*Y,col,2)
   if(a===0||a===4)ring(x,y,r*((t*1.35)%1),r*Y*((t*1.35)%1),light)
   for(let l=0;l<24;l++){
    const arc=l*.2618+now*(a===1?2:.5),u=x+Math.sin(arc)*r,v=y+Math.cos(arc)*r*Y
    if(z.type===8||a===3)line(u,v,u,v-16,col,3)
    else box(u,v-6-6*Math.cos(now*4+l),3,3,light)
   }
   if(z.type===0&&t>1)line(x,y,x,y-200,light,10)
   if(a===4){glow(x,y-40,62,col);ring(x,y-40,23,23,light)}
   c.restore()
  }
  const objects=[...g.a,...g.nodes.map(n=>({...n,k:n.core?'core':'post',i:n.own<0?4:n.own}))]
  if(menu)objects.push({x:-533,y:54,k:'lab',i:0},{x:-292,y:-110,k:'bay',i:0},{x:-372,y:-191,k:'turret',i:0})
  if(g.drop)objects.push({...g.drop,k:'cargo',i:2})
  for(const o of objects.sort((a,b)=>a.y-b.y)){
   const x=Math.round(o.x),y=Math.round(o.y*Y),s=Sim.specs[o.k],u=s&&s[4]
   if(Math.abs(x-bounds.x)>bounds.w||Math.abs(y-bounds.y)>bounds.h)continue
   const active=sel.includes(o.id)
   if(o.k==='cargo'){
    ring(x,y,33,19,gold);box(x-9,y-15,19,16,dark);box(x-8,y-14,17,13,gold);box(x-1,y-14,3,13,white)
    glow(x,y-11,26,gold+'88');continue
   }
   if(!s&&!menu)ring(x,y,65,41,colors[o.i][2])
   if(o.k==='hq'&&!menu){
    box(x-22,y-89,45,5,dark);box(x-21,y-88,43*o.h/s[3],3,colors[o.i][2])
   }
   if(o.shield>0)ring(x,y-6,19,15,cyan)
   if(o.k==='hq'&&g.t-g.p[o.i].evolved<2){
    const r=35+35*(g.t-g.p[o.i].evolved)
    ring(x,y,r,r*Y,gold,2);glow(x,y-30,72,'#fff4ad99')
   }
   if(active){
    ring(x,y,u?15:36,u?8:19,cyan,2)
    if(o.goal)line(x,y,o.goal.x,o.goal.y*Y,'#edfffd80')
   }
   draw(x,o.y,o.k,o.i,g.p[o.i]?.age,o.build ? .55 : 1,g.p[o.i]?.c)
   if(!menu&&s&&o.k!=='hq'&&(active||o.h<s[3]||o.build)){
    const w=u?22:49,t=y-(u?24:o.k==='hq'?93:57)
    box(x-w/2-1,t-1,w+2,5,dark);box(x-w/2,t,w*(o.build?1-o.build/s[7]:o.h/s[3]),3,o.build?gold:colors[o.i][2])
   }
   if(o.ore!=null&&Sim.dist(o,g.mines[o.ore])<40&&Math.sin(now*6+o.id)>0)line(x,y-8,g.mines[o.ore].x,g.mines[o.ore].y*Y-10,cyan)
  }
  for(const f of g.fx){
   const d=g.t-f.t
   if(d<.2)line(f.x,f.y*Y-10,f.u,f.v*Y-9,f.heal?'#65ff7c':colors[f.i][2],2)
   glow(f.u,f.v*Y-9,f.dead?27:10,f.heal?'#78ffaf':gold)
   if(f.dead)ring(f.u,f.v*Y-9,5+d*52,4+d*24,gold)
  }
  if(ghost){
   const {i,x,y,k}=ghost
   if(ghost.r!=null){const r=ghost.r||80;ring(x,y*Y,r,r*Y,light,2);return}
   draw(x,y,k,i,0,.65);ring(x,y*Y,37,22,Sim.place(g,i,x,y)?cyan:'#ff5544',2)
  }
 }
 function icon(cv,k,i){
  const old=c;c=cv.getContext('2d');c.save();c.translate(36,55)
  if(Sim.troops.includes(k)){c.translate(0,-2);c.scale(2.4,2.4)}
  sprite(k,i);c.restore();c=old
 }
 return {start,paint,icon,Y}
})()
