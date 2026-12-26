$('demo').onclick=async()=>{
 let q=document.createElement('canvas');q.width=640;q.height=360
 let d=q.getContext('2d'),arr=[]
 for(let i=0;i<3;i++){
 let fill=d.createLinearGradient(0,0,0,360)
 fill.addColorStop(0,['#192344','#88294b','#0f6264'][i]);fill.addColorStop(1,['#fa9666','#ffca77','#a8f3ce'][i]);d.fillStyle=fill;d.fillRect(0,0,640,360)
 d.fillStyle='#ffedc0';d.beginPath();d.arc(180+i*120,130,65,0,7);d.fill()
 for(let j=0;j<3;j++){d.fillStyle=['#25315677','#253156aa','#131933'][j];d.beginPath();d.moveTo(0,360);for(let x=0;x<=640;x+=4)d.lineTo(x,180+j*54+55*Math.sin(x/95+j+i)+7*Math.cos(x/17));d.lineTo(640,360);d.fill()}
 arr.push(new File([await new Promise(r=>q.toBlob(r))],'Horizon '+(i+1)+'.png',{type:'image/png'}))
 }
 add([...arr,arr[0]])
}
