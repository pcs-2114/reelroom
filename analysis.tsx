import React from 'react'
import {createRoot} from 'react-dom/client'
const root=createRoot(document.getElementById('insights')!)
let session,labels,cv,db
const pause=()=>new Promise(r=>setTimeout(r,30))
async function init(){
 if(session)return
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmPaths=new URL('.',location.href).href
 cv=window.cv
 if(cv instanceof Promise)cv=await cv
 for(let i=0;i<500&&!cv?.Mat;i++)await pause()
 if(!cv?.Mat)throw Error('OpenCV unavailable')
 labels=(await (await fetch('./classes.txt')).text()).trim().split(/\r?\n/)
 if(labels.length!==1000)throw Error('Missing labels')
 session=await ort.InferenceSession.create('./model.onnx',{executionProviders:['wasm']})
}
function request(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function cache(action,key?,value?){
 if(!db){let r=indexedDB.open('reelroom-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('scores');db=await request(r)}
 let s=db.transaction('scores','readwrite').objectStore('scores')
 return request(action==='get'?s.get(key):action==='put'?s.put(value,key):s.clear())
}
async function fingerprint(file){
 let n=file.size,buf=await new Blob(['v3-'+String(n),...[0,Math.floor(n/2),Math.max(0,n-65536)].map(i=>file.slice(i,i+65536))]).arrayBuffer()
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf))).join('-')
}
let canvas=document.createElement('canvas');canvas.width=canvas.height=224
let ctx=canvas.getContext('2d',{willReadFrequently:true})
async function score(el,time){
 let frame
 try{if(window.VideoFrame&&el.videoWidth)frame=new VideoFrame(el,{timestamp:0})}catch{}
 ctx.drawImage(frame||el,0,0,224,224);frame?.close()
 let pixels=ctx.getImageData(0,0,224,224),src=cv.matFromImageData(pixels),gray=new cv.Mat(),lap=new cv.Mat(),small=new cv.Mat()
 let sharp=0,clip=0,hash=[]
 try{
 cv.cvtColor(src,gray,cv.COLOR_RGBA2GRAY)
 cv.Laplacian(gray,lap,cv.CV_16S)
 cv.resize(src,small,new cv.Size(8,8),0,0,cv.INTER_AREA)
 hash=Array.from(small.data)
 for(let i=0;i<50176;i++){sharp+=Math.abs(lap.data16S[i]);clip+=+(gray.data[i]<10||gray.data[i]>245)}
 }finally{[src,gray,lap,small].forEach(m=>m.delete())}
 let x=new Float32Array(150528)
 for(let j=0;j<3;j++)for(let i=0;i<50176;i++)x[j*50176+i]=(pixels.data[4*i+j]/255-[.485,.456,.406][j])/[.229,.224,.225][j]
 let pred=await session.run({data:new ort.Tensor('float32',x,[1,3,224,224])}),v=pred[session.outputNames[0]].data
 let max=Math.max(...v),index=v.indexOf(max),confidence=1/v.reduce((a,b)=>a+Math.exp(b-max),0)
 return {time,focus:window.visualCenter(pixels.data),hash,label:labels[index],confidence,quality:Math.round(60*Math.min(1,sharp/50176/24)+40*(1-clip/50176))}
}
async function analyze(items,notify,stop,remember){
 await init()
 let hits=0,warning=false
 for(let [i,a] of items.entries()){
 if(stop())break
 notify('Analyzing '+(i+1)+' of '+items.length)
 if(a.best)continue
 let key
 if(remember)try{key=await fingerprint(a.file);a.best=await cache('get',key);if(a.best){hits++;continue}}catch{warning=true}
 let frames=[]
 let count=a.video?Math.min(120,Math.max(3,Math.ceil(a.el.duration*2))):1
 for(let j=0;j<count;j++){
 if(stop())break
 let time=a.video?a.el.duration*(j+.5)/count:0
 if(a.video){
 notify('Clip '+(i+1)+' of '+items.length+' · scanning '+(j+1)+' / '+count)
 let seek=window.waitFor(a.el,'seeked');a.el.currentTime=time;await seek
 }
 frames.push(await score(a.el,time))
 }
 if(stop())break
 let moments=a.video?window.highlights(frames,a.el.duration):frames
 let best={...moments[0],moments}
 a.best=best
 if(key)try{await cache('put',key,best)}catch{warning=true}
 }
 return warning?'Storage unavailable · session only':hits?hits+' cached results reused':'Analysis complete'
}
function choose(items,n){
 let pool=items.filter(a=>a.best),chosen=[],seen=new Set()
 function rank(a){return a.best.quality+(a.best.confidence>.12&&!seen.has(a.best.label)?12:0)}
 while(pool.length&&chosen.length<n){
 pool.sort((a,b)=>rank(b)-rank(a))
 let a=pool.shift();chosen.push(a);seen.add(a.best.label)
 pool=pool.filter(b=>b.best.hash.reduce((s,x,i)=>s+Math.abs(x-a.best.hash[i]),0)/192>9)
 }
 return items.filter(a=>chosen.includes(a))
}
function show(items,shots){
 let rows=items.filter(a=>a.best)
 root.render(rows.length?<details open><summary>Shot analysis · {rows.length}</summary><div style={{maxHeight:145,overflow:'auto'}}>{rows.map((a,i)=><div key={i} className="row" style={{fontSize:13,padding:'6px 0'}}><span>{shots.some(s=>s.file===a.file)?'✓':'–'} {items.indexOf(a)+1} · {a.best.label} ({Math.round(a.best.confidence*100)}%)</span><small>{a.video?a.best.time.toFixed(1)+'s · ':''}Quality {a.best.quality}</small></div>)}</div><small>Labels are estimates. ✓ marks selected shots. Quality uses sharpness and exposure.</small></details>:null)
}
window.engine={analyze,choose,show,clear:()=>cache('clear')}
