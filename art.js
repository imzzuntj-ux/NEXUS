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
 function surface(scale){
  seed=135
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
  const roads=scale===2?
   [[0,0,317,135],[0,0,-317,135],[317,135,317,0],[-317,135,-317,0],
    [317,135,0,135],[-317,135,0,135],[0,0,0,135],[0,0,317,0]]:
   [[0,0,420,0],[0,0,0,154],[0,154,257,154],[257,154,420,0],[420,0,502,-43],[420,0,398,68]]
  for(let d of [-1,1]){
   for(const [u,v,m,n] of roads){
    const len=Math.hypot(u-m,v-n)
    for(let j=0;j<len;j++){
     const x=d*(u+(m-u)*j/len),y=d*(v+(n-v)*j/len)
     oval(x,y,Math.round((9+rnd()*3)/scale),Math.ceil(6/scale),'#a4af56');oval(x,y,8/scale,Math.ceil(5/scale),'#cfb769')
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
  forest.sort((a,b)=>a[1]-b[1]).forEach(t=>{
   if(scale===2&&Math.abs(t[0])<430&&Math.abs(t[1])<186)return
   tree(...t)
  })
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
 const maps=new Map([[1,surface(1)]])
 function prepare(g){
  if(!maps.has(g.z))maps.set(g.z,surface(g.z))
 }
 const ores=new Map()
 function drawOres(g){
  if(!ores.has(g.z)){
   const dest=c,cv=document.createElement('canvas')
   cv.width=1600;cv.height=760;c=cv.getContext('2d');c.translate(800,380)
   crystals(g.mines);c=dest;ores.set(g.z,cv)
  }
  c.drawImage(ores.get(g.z),-800,-380)
 }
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
  prepare(g);now=t;c=ctx;bounds={x,y:y*Y,w:w/2+65,h:h/2+105}
  c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false
  box(0,0,w,h,'#07304b')
  c.translate(Math.round(w/2-x),Math.round(h/2-y*Y))
  c.drawImage(maps.get(g.z),-W*g.z/2,-H*g.z/2,W*g.z,H*g.z)
  drawOres(g)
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
 // Procedural effects use the synchronized cast time. No particles are sent over the network.
 const tau=Math.PI*2, sin=Math.sin, cos=Math.cos
 const hash=n=>{let a=sin(n*13.371)*49753.1;return a-Math.floor(a)}
 const tint=['#ffbe37','#849eff','#4de9d2','#ff6445']
 function path(points,col,w=1,fill=false){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  if(fill){c.fillStyle=col;c.fill()}
  else{c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 }
 function arc(x,y,r,h,col,width=1,a=0,b=tau,rot=0){
  if(r<=0||h<=0)return
  c.beginPath();c.ellipse(x,y,r,h,rot,a,b)
  c.lineWidth=width;c.strokeStyle=col;c.stroke()
 }
 function facet(x,y,w,h,col){
  path([[x,y-h],[x+w,y],[x,y+h],[x-w,y]],col,0,true)
  path([[x,y-h],[x,y+h],[x-w,y]],'#ffffffa8',0,true)
 }
 function sparks(x,y,size,life,col,n,fall=0){
  const u=Math.max(0,Math.min(life,1))
  for(let j=0;j<n;j++){
   const a=j*2.4,rad=size*(.4+.6*hash(j))*u
   const x1=x+cos(a)*rad,y1=y+sin(a)*rad*.68+fall*u*u
   path([[x1,y1],[x1-cos(a)*7*(1-u),y1-sin(a)*6*(1-u)]],j%3===0?light:col,1.7)
  }
 }
 function bolt(x,y,u,v,col,t){
  const pts=[[x,y]]
  for(let j=1;j<10;j++){
   const f=j/10,k=Math.floor(t*20)*10+j
   pts.push([x+(u-x)*f+14*(hash(k)-.5),y+(v-y)*f+14*(hash(k+7)-.5)])
  }
  pts.push([u,v]);path(pts,col+'66',7);path(pts,col,3);path(pts,light,1.3)
 }
 function dragon(r,t,col){
  const point=f=>[r*cos(f),r*.52*sin(f)-48-10*sin(4*f+2*t)]
  const a=t*1.55
  for(let j=44;j>=0;j--){
   const f=a-j*.085,[x,y]=point(f),w=2+7*(1-j/44)
   oval(x,y,Math.ceil(w),Math.ceil(w),'#8a212b')
   oval(x,y-2,Math.ceil(w*.8),Math.ceil(w*.7),j%2?'#f55b27':col)
   if(j%2===0)facet(x,y-w,w*.5,w*.65,gold)
  }
  const [x,y]=point(a)
  c.save();c.translate(x,y);c.rotate(Math.atan2(cos(a)*.52,-sin(a)))
  for(const s of [-1,1]){
   path([[-18,s*17],[-10,s*4],[7,s*4],[-7,s*10]],gold,0,true)
   path([[8,s*4],[19,s*12],[7,s*18],[-8,s*15]],light,1)
  }
  path([[-10,-7],[4,-10],[16,0],[4,10],[-10,7],[0,0]],col,0,true)
  box(3,-6,5,3,light);box(3,3,5,3,light);glow(20,0,17,'#ffce6277');c.restore()
 }
 function zone(z,time,front,compact,g){
  const t=Math.max(0,time-z.start),r=z.r||96,k=z.type,cl=Math.floor(k/5),col=tint[cl]
  const ultimate=k%5===4,x=z.x,y=z.y*Y
  if(Math.abs(x-bounds.x)>bounds.w+r||Math.abs(y-bounds.y)>bounds.h+r+95)return
  c.save();c.translate(x,y)
  c.globalAlpha=Math.max(0,Math.min(1,(z.d-t)*3))*(compact?.67:1)
  const pulse=1-(1-Math.min(t/.65,1))**3
  if(!front){
   const gradient=c.createRadialGradient(0,0,r*.15,0,0,r)
   gradient.addColorStop(0,col+'08');gradient.addColorStop(.8,col+'38');gradient.addColorStop(1,col+'70')
   c.save();c.scale(1,Y);c.fillStyle=gradient;c.beginPath();c.arc(0,0,r,0,tau);c.fill();c.restore()
   arc(0,0,r,r*Y,'#182032ac',3)
   arc(0,0,r,r*Y,col,1.6)
   arc(0,0,r-5,(r-5)*Y,colors[Sim.palette(g,z.i)][2],1)
   const warn=k===0?1:k===16?.6:0
   if(t<warn){
    arc(0,0,r+2,(r+2)*Y,light,3,-Math.PI/2,tau*t/warn-Math.PI/2)
    arc(0,0,r*(1-t/warn),r*Y*(1-t/warn),gold,2)
   }
   if(k===0||k===3||k===4){
    for(let j=0;j<12;j++){
     const a=j*tau/12+t*.26
     path([[cos(a-.09)*r*.69,sin(a-.09)*r*.69*Y],[cos(a)*r*.91,sin(a)*r*.91*Y],[cos(a+.09)*r*.69,sin(a+.09)*r*.69*Y]],'#ffeb86',1.4)
    }
   }else if(k===5||k===6||k===7||k===9){
    for(let j=0;j<2;j++){
     const pts=Array.from({length:5},(_,l)=>[cos(j*.785+t*.28+l*1.571)*r*.91,sin(j*.785+t*.28+l*1.571)*r*.91*Y])
     path(pts,'#eee0ffb0',1.25)
    }
   }else if(k===12||k===13||k===14){
    for(let j=0;j<8;j++){
     const a=tau*j/8+t*.22
     c.save();c.scale(1,Y);c.rotate(a);c.beginPath();c.moveTo(0,0)
     c.bezierCurveTo(r*.2,-r*.3,r*.53,-r*.24,r*.86,0)
     c.bezierCurveTo(r*.53,r*.24,r*.2,r*.3,0,0)
     c.fillStyle='#2efee534';c.fill();c.strokeStyle='#b6ffe8cb';c.lineWidth=1.5;c.stroke();c.restore()
    }
   }else if(k>=15){
    for(let j=0;j<8;j++){
     const a=j*tau/8+t*.38
     arc(0,0,r*.78,r*.78*Y,'#ffde88',2,a,a+.49)
    }
   }
   if(k===5||k===10||k===15){
    for(let j=0;j<3;j++){
     const d=Math.max(1,r*pulse-j*8)
     arc(0,0,d,d*Y,j?col:light,j?3:1.5)
    }
   }
   if(k===1||k===6||k===11){
    for(let j=0;j<6;j++){
     const a=j*1.047+t*(k===6?-2:1.3),d=r*(.5+.07*j)
     arc(0,0,d,d*Y,k===1?'#ffe491':'#ddfffe',2,a,a+1.6)
    }
   }
  }else{
   if(k===0&&t>=1){
    const w=3+17*(1-(t-1)/.6)
    path([[-w*.6,-220],[w*.6,-220],[w,0],[-w,0]],'#ffac2cac',0,true)
    path([[0,-220],[0,0]],light,Math.max(1,w*.45));glow(0,0,64,'#ffbe30cc');sparks(0,0,r,(t-1)*1.8,col,24)
   }
   if(k===1||k===11||k===10){
    for(let j=0;j<(compact?15:48);j++){
     const a=hash(j)*tau+t*1.6,d=r*Math.sqrt(hash(j+31)),x1=cos(a)*d,y1=sin(a)*d*Y-24*hash(j+1)
     if(k===11)path([[x1,y1],[x1-3,y1+10]],'#ddfffab5')
     else box(x1,y1,k===10?3:6,2,k===1?'#ffdd8eb3':light)
    }
   }
   // Match the burst frames to the shared simulation clock.
   if(k===1){
    for(let j=0;j<3;j++){
     const a=t*2+j*tau/3
     arc(0,-10-j*6,r*(.64+j*.1),r*.44,'#ffb037c0',3,a,a+.9)
     facet(cos(a)*r*(.64+j*.1),sin(a)*r*.44-10-j*6,3,6,light)
    }
   }
   if(k===6&&t<2.55){
    const inner=.6*r
    if(t<2){
     arc(0,0,inner,inner*Y,'#fff2c8',1.6,-Math.PI/2,Math.PI*t-Math.PI/2)
     arc(0,0,inner*(2-t),inner*Y*(2-t),'#b797ff90',2)
    }else{
     const life=(t-2)/.55
     glow(0,-10,inner,'#bb97ffbf');sparks(0,0,inner,life,light,20)
     arc(0,0,inner*life,inner*Y*life,light,5*(1-life))
    }
   }
   if(k===11||k===18){
    const u=k===11?t-1-2*Math.floor((t-1)/2):t
    if((k===18||t>=1&&t<6)&&u<.62){
     const d=r*(1-(1-u/.62)**3)
     arc(0,0,d,d*Y,k===11?'#ceffff':'#ffe78c',4*(1-u/.62))
     if(k===18)for(let j=0;j<6;j++)bolt(0,-15,cos(j*tau/6)*d,sin(j*tau/6)*d*Y,col,t)
    }
   }
   if(k===2||k===17||k===18){
    const hue=k===2?col:'#76ffcd'
    for(let j=0;j<6;j++){
     const a=j*tau/6+t*.6
     arc(0,-7,r*.96,r*.6,hue,2,a,a+.8)
     facet(cos(a)*r*.96,sin(a)*r*.6-9,4,8,hue)
    }
   }
   if(k===3){
    const h=-112,phase=[.8,2.3,3.8,5.3].map(v=>t-v).filter(v=>v>=0).pop()
    glow(0,-10,35,'#ffc13b99')
    path([[-24,1],[0,15],[24,1],[0,-12]],'#ac782f',1,true)
    path([[-13,0],[-10,h+18],[0,h],[0,8]],'#ba752c',1,true)
    path([[0,8],[0,h],[11,h+18],[13,0]],'#ffd563',1,true)
    path([[0,h],[11,h+18],[0,h+24],[-10,h+18]],'#fff3b5',1,true)
    path([[3,-10],[3,h+25]],light,2)
    glow(0,h+4,28,'#ffd65fbb')
    if(phase!==undefined&&phase<.65){
     const u=phase/.65,d=r*(1-(1-u)**3)
     arc(0,0,d,d*Y,light,4*(1-u));glow(0,h+4,78*(1-u),'#ffdc67cc');sparks(0,0,r,u,col,compact?12:28)
    }
   }
   if(k===4){
    const h=-93+sin(t*2)*6
    glow(0,h,72,'#ffab25da');arc(0,h,30,30,gold,3);oval(0,h,22,22,gold);oval(-3,h-4,16,16,'#fff3a0')
    for(let j=0;j<12;j++){
     const a=t+j*tau/12;path([[cos(a)*34,h+sin(a)*34],[cos(a)*43,h+sin(a)*43]],light,2)
    }
   }
   if(k===6||k===9){
    const h=k===9?-81:-44
    glow(0,h,52,'#6343ffe6');oval(0,h,14,14,'#251748');arc(0,h,14,14,light,2)
    for(let j=0;j<3;j++){
     const a=t*.52+j*1.047
     arc(0,h,42,13,'#b5eaff',1.5,0,tau,a)
     facet(cos(a)*42,h+sin(a)*42,3,5,light)
    }
   }
   if(k===5||k===7){
    for(let j=0;j<8;j++){
     const a=t*.8+j*tau/8
     facet(r*.7*cos(a),r*.7*Y*sin(a)-10,3,7,k===7?gold:col)
    }
   }
   if(k===8){
    for(let j=0;j<20;j++){
     const point=a=>[cos(a)*r,sin(a)*r*Y],a=j*tau/20,[u,v]=point(a),[m,n]=point(a+.305)
     path([[u,v],[u,v-34],[m,n-34],[m,n]],'#444bc16b',0,true)
     path([[u,v],[u,v-34],[m,n-34]],'#ffc886',2)
     box(u-2,v-39,5,6,gold)
    }
   }
   if(k===16&&t>.59)bolt(-20,-195,0,0,col,t)
   if(k===19||k===15)dragon(k===19?r*.86:r*pulse,t*(k===19?1:3),col)
   if(!compact||ultimate){
    for(let j=0;j<(ultimate?23:11);j++){
     const f=(t*.56+hash(j))%1,a=t*.45+j*2.4,d=r*(.45+.5*hash(j+9))
     const u=cos(a)*d,v=sin(a)*d*Y-f*52
     if(k===12||k===13||k===14){box(u-2,v,6,2,light);box(u,v-2,2,6,light)}
     else facet(u,v,2,4,col)
    }
   }
  }
  c.restore()
 }
 function impact(f,time,g){
  const t=Math.max(0,time-f.t),x=f.u,y=f.v*Y-9
  if(Math.abs(x-bounds.x)>bounds.w+120||Math.abs(y-bounds.y)>bounds.h+120)return
  const col=f.guard?cyan:typeof f.kind==='number'?tint[Math.floor(f.kind/5)]:colors[Sim.palette(g,f.i)][2]
  c.save()
  c.globalAlpha=Math.max(0,1-t/.54)
  const a=f.x,b=f.y*Y-11
  if(t<.27){
   if(f.kind===16)bolt(a,b,x,y,col,t)
   else if(f.kind===3)bolt(a,b-108,x,y,'#ffce60',t)
   else if(typeof f.kind==='string'){
    const u=Math.min(1,t/.13),v=Math.max(0,u-.38),lift=f.kind==='tank'?28:0
    const pt=q=>[a+(x-a)*q,b+(y-b)*q-4*q*(1-q)*lift]
    if(f.kind==='ray'){
     path([[a,b],[x,y]],col+'80',5);path([[a,b],[x,y]],light,1.2)
    }else{
     path([pt(v),pt((v+u)/2),pt(u)],col,2.3)
     const [px,py]=pt(u);box(px-1,py-1,3,3,light)
    }
    glow(a,b,9,col+'b0')
   }
  }
  if(f.dead){
   glow(x,y,41,'#ff7324d8');arc(x,y,7+t*57,4+t*32,gold,2)
   sparks(x,y,46,t/.54,gold,15,14)
  }else{
   glow(x,y,16,col+'cc');sparks(x,y,18,t/.54,col,6)
  }
  c.restore()
 }

 function paint(g,sel,ghost,menu,time=g.t,compact=false){
  const visible=g.zones.filter(z=>Math.abs(z.x-bounds.x)<bounds.w+z.r+100&&Math.abs(z.y*Y-bounds.y)<bounds.h+z.r+160)
  compact=compact||visible.length>4
  for(const z of visible)zone(z,time,false,compact,g)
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
   if(!s&&!menu){
    arc(x,y,65,41,colors[Sim.palette(g,o.i)][2],1.8)
    if(o.v&&o.v<65)arc(x,y,69,44,colors[Sim.palette(g,o.by)][2],3,-Math.PI/2,-Math.PI/2+tau*o.v/65)
    if(o.core&&g.t>=g.duration*2/3){
     glow(x,y-42,69,colors[Sim.palette(g,o.i)][2]+'66')
     for(let j=0;j<4;j++)arc(x,y,73,46,light,2,time+j*1.57,time+j*1.57+.68)
    }
   }
   if(o.k==='hq'&&!menu){
    box(x-22,y-89,45,5,dark);box(x-21,y-88,43*o.h/s[3],3,colors[Sim.palette(g,o.i)][2])
   }
   if(o.shield>0){arc(x,y-6,19,15,cyan,1.5);arc(x,y-6,16,13,light,2,3.4,4.4)}
   if(o.markEnd>g.t)facet(x,y-29,3,5,'#ff4527')
   if(o.k==='hq'&&g.t-g.p[o.i].evolved<2){
    const t=time-g.p[o.i].evolved,r=35+35*t,col=tint[g.p[o.i].c]
    c.save();c.globalAlpha=Math.max(0,1-t/2)
    arc(x,y,r,r*Y,col,3);glow(x,y-30,72,'#fff4ad99')
    for(let j=0;j<16;j++){
     const a=j*tau/16+t,dx=x+cos(a)*45,dy=y+sin(a)*30
     path([[dx,dy],[dx,dy-80*t]],col+'7a',2)
     facet(dx,dy-80*t,3,7,light)
    }
    c.restore()
   }
   if(active){
    ring(x,y,u?15:36,u?8:19,cyan,2)
    if(o.goal)line(x,y,o.goal.x,o.goal.y*Y,'#edfffd80')
   }
   draw(x,o.y,o.k,Sim.palette(g,o.i),g.p[o.i]?.age,o.build ? .55 : 1,g.p[o.i]?.c)
   if(!menu&&s&&o.k!=='hq'&&(active||o.h<s[3]||o.build)){
    const w=u?22:49,t=y-(u?24:o.k==='hq'?93:57)
    box(x-w/2-1,t-1,w+2,5,dark);box(x-w/2,t,w*(o.build?1-o.build/s[7]:o.h/s[3]),3,o.build?gold:colors[Sim.palette(g,o.i)][2])
   }
   if(o.ore!=null&&Sim.dist(o,g.mines[o.ore])<40&&Math.sin(now*6+o.id)>0)line(x,y-8,g.mines[o.ore].x,g.mines[o.ore].y*Y-10,cyan)
  }
  for(const z of visible)zone(z,time,true,compact,g)
  for(const f of g.fx.slice(compact?-48:-96))impact(f,time,g)
  if(ghost){
   const {i,x,y,k}=ghost
   if(ghost.r!=null){
    const r=ghost.r||80,src=ghost.source,color=ghost.error?'#ff695f':'#84fff2'
    c.save()
    if(src){
     const a=src.x,b=src.y*Y
     arc(a,b,Sim.castRange,Sim.castRange*Y,'#071f3a88',3)
     c.setLineDash([7,5])
     arc(a,b,Sim.castRange,Sim.castRange*Y,'#c9fffb',1.6)
     path([[a,b],[x,y*Y]],color,1.7)
     c.setLineDash([])
     arc(a,b,17,10,light,2)
    }
    arc(x,y*Y,r,r*Y,'#0c253fbe',4)
    c.fillStyle=color+'34';c.fill()
    arc(x,y*Y,r,r*Y,color,2)
    for(let n=0;n<4;n++){
     const a=n*tau/4
     path([[x+cos(a)*6,y*Y+sin(a)*6],[x+cos(a)*14,y*Y+sin(a)*14]],color,2)
    }
    c.restore();return
   }
   draw(x,y,k,Sim.palette(g,i),0,.65);ring(x,y*Y,37,22,Sim.place(g,i,x,y)?cyan:'#ff5544',2)
  }
 }
 function icon(cv,k,i){
  const old=c;c=cv.getContext('2d');c.save();c.translate(36,55)
  if(Sim.troops.includes(k)){c.translate(0,-2);c.scale(2.4,2.4)}
  sprite(k,i);c.restore();c=old
 }
 return {start,paint,icon,Y,prepare}
})()
