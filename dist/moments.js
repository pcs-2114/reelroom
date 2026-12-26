function distance(a,b){
 let sum=0
 for(let i=0;i<a.hash.length;i++) sum+=Math.abs(a.hash[i]-b.hash[i])
 return sum/192
}
function highlights(frames,duration){
 const step=duration/frames.length
 let scenes=[],scene=[]
 frames.forEach((s,i)=>{
  let delta=i?distance(frames[i-1],s):0
  if(delta>48){scenes.push(scene);scene=[];delta=0}
  scene.push({...s,movement:delta})
 })
 scenes.push(scene)
 let options=[]
 for(let group of scenes){
  let lo=Math.max(0,group[0].time-step/2),hi=Math.min(duration,group.at(-1).time+step/2)
  if(hi-lo<1.15&&scenes.some(g=>g.length*step>=1.15))continue
  group.forEach((s,i)=>{
   let near=group.filter(f=>Math.abs(f.time-s.time)<=Math.max(step,1.1))
   let motion=near.reduce((n,f)=>n+Math.min(1,f.movement/12),0)/near.length
   let q=near.reduce((n,f)=>n+f.quality,0)/near.length
   let rank=.43*s.quality+.45*q+motion*22+Math.min(1,s.confidence)*8+Math.min(4,hi-lo)*2-(s.movement>36?12:0)
   let length=Math.min(hi-lo,3.1+motion*2.7+Math.min(1.5,(hi-lo)/12))
   let start=Math.max(lo,Math.min(hi-length,s.time-length*.45))
   options.push({...s,lo,hi,rank,start,length})
  })
 }
 let picks=[]
 for(let f of options.sort((a,b)=>b.rank-a.rank)){
  if(picks.length&&f.rank<picks[0].rank*.65)break
  if(picks.some(p=>p.start<f.start+f.length+.25&&f.start<p.start+p.length+.25||distance(p,f)<12))continue
  picks.push(f)
  if(picks.length>=Math.min(5,Math.max(1,Math.floor(duration/6))))break
 }
 return picks
}
function arrange(items,limit,pace,smart){
 let base=smart?engine.choose(items,Math.ceil(limit/(pace||1))):items
 let shots=[],left=limit
 for(let j=0;j<(smart&&!pace?5:1);j++)for(let a of base){
  let m=smart?(a.best.moments||[a.best])[j]:null
  if(j&&!m)continue
  let duration=a.video?a.el.duration:Infinity
  let target=pace||(a.video?m?.length||5:3)
  if(left<Math.min(1.2,target,duration))continue
  let d=Math.min(left,duration,target),start=a.video?Math.max(0,Math.min(duration-d,(m?.time??duration/2)-d*.45)):0
  if(!pace&&m?.length)start=Math.min(m.hi-d,Math.max(m.lo,m.time-d*.45))
  shots.push({...a,start:Math.max(0,start),d,key:j,focus:m?.focus,peak:m?.time})
  left-=d
 }
 return shots.sort((a,b)=>items.indexOf(items.find(x=>x.file===a.file))-items.indexOf(items.find(x=>x.file===b.file))||a.start-b.start)
}

// Estimate the visual center using the strongest edges in each grid cell.
function visualCenter(data){
 let grid=new Float32Array(28*28)
 for(let y=2;y<222;y+=2)for(let x=2;x<222;x+=2){
  let i=4*(y*224+x),delta=0
  for(let c=0;c<3;c++)delta+=Math.abs(data[i+c]-data[i+c-8])+Math.abs(data[i+c]-data[i+c-1792])
  grid[(y>>3)*28+(x>>3)]+=Math.min(100,Math.max(0,delta/3-12))
 }
 let total=600,cx=300,cy=300
 for(let i=0;i<grid.length;i++){
  let x=(i%28+.5)/28,y=(Math.floor(i/28)+.5)/28
  let weight=Math.min(grid[i],550)*(1-.85*((x-.5)**2+(y-.5)**2))
  cx+=weight*x;cy+=weight*y;total+=weight
 }
 return [cx/total,cy/total]
}
function framing(a,w,h){
 const x=a.el.videoWidth||a.el.naturalWidth,y=a.el.videoHeight||a.el.naturalHeight
 let r=a.rotation||0,X=r%180?y:x,Y=r%180?x:y
 let k=Math.max(w/X,h/Y),dx=Math.max(0,X*k-w),dy=Math.max(0,Y*k-h)
 let [u,v]=a.focus||[.5,.5]
 for(let j=0;j<r;j+=90)[u,v]=[1-v,u]
 let horizontal=dx>=dy,extra=horizontal?dx:dy
 let auto=extra>.001?Math.min(1,Math.max(0,((horizontal?u:v)*(extra+(horizontal?w:h))-(horizontal?w:h)/2)/extra)):.5
 let pos=a.offsets?.[a.key]??auto
 return {horizontal,extra,pos,xShift:dx*(.5-pos),yShift:dy*(.5-pos)}
}
