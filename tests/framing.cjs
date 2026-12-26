const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('assert')
let html=fs.readFileSync('dist/index.html','utf8'),c=createCanvas(720,1280),g=c.getContext('2d'),mode='align', $=id=>({value:id==='fit'?mode:''})
eval(fs.readFileSync('dist/moments.js','utf8')+'\n'+html.slice(html.indexOf('function draw('),html.indexOf('function refresh('))+';global.render=draw;global.focusOf=visualCenter')
for(mode of ['align','wide'])for(let [w,h] of [[1280,720],[720,1280],[640,480]])for(let rotation of [0,90,180,270])for(let pos of [0,.5,1]){
 let el=createCanvas(w,h),d=el.getContext('2d');el.videoWidth=w;el.videoHeight=h
 d.fillStyle='#168be1';d.fillRect(0,0,w,h)
 render({el,rotation,video:true,key:0,offsets:[pos]},0,0)
 for(let x of [0,359,719])for(let y of mode==='align'?[0,639,1279]:[439,640,841])assert(g.getImageData(x,y,1,1).data[2]>210)
}
let q=createCanvas(224,224),d=q.getContext('2d');d.fillStyle='black';d.fillRect(0,0,224,224);d.fillStyle='white';d.fillRect(165,80,36,64)
let focus=focusOf(d.getImageData(0,0,224,224).data);assert(focus[0]>.7);console.log('72 framing checks passed, right-side focal point',focus)
