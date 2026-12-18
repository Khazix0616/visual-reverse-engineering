// S13 screen-space reconstruction. Original field and probe coefficients, new spatial/time adapter.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
const hash=b=>createHash('sha256').update(b).digest('hex')
const [kind,name,target,config]=process.argv.slice(2)
const profiles={red:[[1,.027,.009],[.035,.04,.15],.7],gold:[[1,.56,.13],[.16,.28,.6],.46],amber:[[1,.24,.028],[.23,.085,.1],.56],
 blue:[[.042,.22,1],[.12,.36,.25],.91],cyan:[[.015,.83,.96],[.08,.15,.42],.50],purple:[[.44,.085,1],[.08,.2,.48],.80],
 silver:[[.75,.83,1],[.26,.38,.53],.44],'gold-silver':[[1,.50,.10],[.62,.80,1],.47],'blue-gold':[[.055,.19,1],[1,.50,.12],.85]}
if(kind==='list'){console.log(JSON.stringify(profiles));process.exit(0)}
const modes=['static','dynamic','particles','combined','key','fill','medium']
if(!modes.includes(kind)||!Object.hasOwn(profiles,name)||!target)throw Error('mode profile new-output [config.json]')
const source=fs.readFileSync(new URL('./embers.mjs',import.meta.url))
if(hash(source)!=='2e018a96bed519149c216874ea7d3cb87d04e2f3d65369db804a73e231e7fde8')throw Error('source drift')
const movie=['dynamic','combined'].includes(kind)
const constraints={seed:[23,1,999999],smoke:[1.35,0,2],count:[390,0,2000],speed:[.94,0,4],brightness:[1.25,0,3],aperture:[.72,0,3],shutter:[.055,0,.1],depth:[1,0,2],keyX:[-.065,-1,1],slope:[.32,-1,1],width:[.30,.05,1],intensity:[1,0,3],fillX:[.47,0,1],fillWidth:[.34,.05,1],fillPower:[.29,0,1],exposure:[profiles[name][2],.01,2],floor:[.00065,0,.01],rolloff:[1,.2,3],phase:[3,0,9],drift:[.024,0,.12],coverage:[.06,0,.3],pulse:[.13,0,.5],seconds:[1.75,0,4],occlusion:[.33,0,1]}
const c=Object.fromEntries(Object.entries(constraints).map(([k,v])=>[k,v[0]]))
for(const [k,v] of Object.entries(config?JSON.parse(fs.readFileSync(config)):{})){
 if(!Object.hasOwn(c,k)||!Number.isFinite(v)||v<constraints[k][1]||v>constraints[k][2]||(['count','seed'].includes(k)&&!Number.isInteger(v))) throw Error('invalid '+k)
 c[k]=v
}
const env=process.env
const {chromium}=await import(pathToFileURL(env.PLAYWRIGHT_ENTRY||path.join(env.VISUAL_CORE_ROOT,'lab/web-rebuild/node_modules/playwright/index.mjs')))
const browser=await chromium.launch({executablePath:env.VISUAL_EDGE_EXE,headless:true,args:movie?["--disable-accelerated-2d-canvas","--force-color-profile=srgb"]:[]})
try{
 const page=await browser.newPage()
 await page.goto(new URL("./blank.html",import.meta.url).href)
 await page.evaluate(async({src,kind,c,main,fill,movie})=>{
 const {EmberField}=await import('data:text/javascript;base64,'+src)
 const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const W=movie?1920:3840,H=W*9/16,out=canvas(W,H),ctx=out.getContext('2d')
 const cloud=new EmberField(canvas(480,270),{width:480,height:270,count:0,route:'cinematic',smoke:c.smoke,color:'#ff0000',seed:c.seed})
 const layer=new EmberField(canvas(1280,720),{...c,route:'cinematic',width:1280,height:720,background:'#000000',color:'#ff8729',smoke:0})
 const cache=new Map(),lut=Uint8Array.from({length:65536},(_,i)=>{let x=i/65535;x/=1+c.rolloff*x;return Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055))})
 const sample=i=>{if(!cache.has(i)){const f=cloud.smokeFrame(i/8);cache.set(i,f.getContext('2d').getImageData(0,0,160,90).data)}return cache.get(i)}
 const v=(d,i)=>d[i*4]/255
 window.draw=async frame=>{
 const samples=[]
 const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("")
 layer.onSample=arr=>samples.push(sha(new TextEncoder().encode(JSON.stringify(arr))))
 let t=movie?frame/60:c.seconds,a=t*Math.PI/2,mix=.5-.5*Math.cos(t*Math.PI/4)
 const tick=Math.floor(t*8),f=t*8-tick,D=new Float32Array(160*90)
 for(let i=0;i<D.length;i++)D[i]=(1-mix)*((1-f)*v(sample(tick+32),i)+f*v(sample(tick+33),i))+mix*((1-f)*v(sample(tick),i)+f*v(sample(tick+1),i))
 if(kind!=='particles'){
 const im=ctx.createImageData(W,H),p=im.data
 for(let y=0;y<H;y++){
 const Y=y/H,sy=Y*89,iy=Math.floor(sy),dy=sy-iy,phase=a+Y*c.phase
 const seam=c.keyX+c.slope*Y+.034*Math.sin(4*Y+.42*Math.sin(a))+c.drift*Math.cos(phase)
 const width=c.width*(1+c.coverage*Math.sin(a+.8))
 const z=Math.exp(-((Y-.31)**2)/.39)*(1+c.pulse*Math.cos(phase))
 for(let x=0;x<W;x++){
 const X=x/W,sx=X*159,l=Math.floor(sx),dx=sx-l,h=iy*160+l
 const d=(1-dy)*((1-dx)*D[h]+dx*D[h+1])+dy*((1-dx)*D[h+160]+dx*D[h+161])
 const occ=1-c.occlusion*(.5+.5*Math.sin(6*X-4*Y+d*3+.4*Math.cos(a)))
 const medium=(.018+.28*d+.29*d*d)*occ
 const key=kind==='fill'?0:c.intensity*z*Math.exp(-(((X-seam)/width)**2))*medium
 const rear=kind==='key'?0:c.fillPower*medium*Math.exp(-(((X-c.fillX)/c.fillWidth)**2+(Y-.43)**2/.27))
 const i=4*(y*W+x)
 for(let k=0;k<3;k++)p[i+k]=kind==='medium'?255*d:lut[Math.min(65535,Math.round(65535*(c.floor+c.exposure*(key*main[k]+rear*fill[k]))))]
 p[i+3]=255
 }}
 ctx.putImageData(im,0,0)
 }
 if(kind==='particles'||kind==='combined'){
 const q=layer.canvas.getContext('2d')
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(const [clock,weight] of [[t+4,1-mix],[t,mix]]){
 layer.seek(clock)
 const image=q.getImageData(0,0,1280,720),p=image.data
 for(let i=0;i<p.length;i+=4){const alpha=Math.max(p[i],p[i+1],p[i+2]);if(alpha)for(let k=0;k<3;k++)p[i+k]*=255/alpha;p[i+3]=alpha}
 q.putImageData(image,0,0);ctx.globalAlpha=Math.sin(weight*Math.PI/2);ctx.drawImage(layer.canvas,0,0,W,H)
 }ctx.restore()
 }
 return {rgba:await sha(ctx.getImageData(0,0,W,H).data),state:await Promise.all(samples),data:out.toDataURL('image/png').split(',')[1]}
 }
 },{src:source.toString('base64'),kind,c,main:profiles[name][0],fill:profiles[name][1],movie})
 const timeline=[]
 const draw=async n=>{
 const {rgba,state,data}=await page.evaluate(i=>window.draw(i),n)
 const buf=Buffer.from(data,'base64')
 timeline.push({n,rgba,state,png:hash(buf)})
 if(env.VPI_MASTER)fs.writeFileSync(path.join(env.VPI_MASTER,String(n).padStart(3,"0")+'.png'),buf,{flag:'wx'})
 return buf
 }
 const vf='format=gbrp,zscale=matrixin=gbr:transferin=iec61966-2-1:primariesin=bt709:rangein=full:matrix=bt709:transfer=bt709:primaries=bt709:range=limited:dither=none,format=yuv420p'
 const opts=['-vf',vf,'-an','-c:v','libx264','-crf','12','-preset','fast','-threads','4','-g','30','-keyint_min','30','-sc_threshold','0','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart']
 if(movie){
 if(fs.existsSync(target)||fs.existsSync(target+'.json'))throw Error('occupied output')
 const handles=target+'.handles.mp4'
 const frames=[]
 if(env.VPI_REUSE){
  const side=JSON.parse(fs.readFileSync(env.VPI_REUSE+'.mp4.json'))
  if(side.kind!==kind||side.name!==name||side.source!==hash(source)||side.host!==browser.version()||JSON.stringify(side.c)!==JSON.stringify(c)||side.adapter!=='5c2b4ba2146a56b35b058ac7229f76e173b83339175af42062f1b6009476076f')throw Error('incompatible master')
  for(let i=0;i<=240;i++){
   const bytes=fs.readFileSync(path.join(env.VPI_REUSE,String(i).padStart(3,'0')+'.png'))
   if(hash(bytes)!==side.timeline[i].png||side.timeline[i].n!==i)throw Error('invalid master frame')
   frames.push(bytes);timeline.push(side.timeline[i])
  }
 }else for(let i=0;i<=240;i++)frames.push(await draw(i))
 if(timeline[0].rgba!==timeline[240].rgba)throw Error('open source loop')
 const ff=spawn(env.FFMPEG,['-loglevel','error','-n','-filter_threads','2','-f','image2pipe','-framerate','60','-i','pipe:0',...opts,handles],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 try{for(let i=-30;i<270;i++){if(!ff.stdin.write(frames[(240+i)%240]))await once(ff.stdin,'drain')}}
 finally{ff.stdin.end()}
 if((await done)[0])throw Error('encoder')
 execFileSync(env.FFMPEG,['-v','error','-n','-ss','0.5','-i',handles,'-map','0:v','-c','copy','-frames:v','240','-movflags','+faststart',target],{windowsHide:true})
 }else fs.writeFileSync(target,await draw(0),{flag:'wx'})
 fs.writeFileSync(target+'.json',JSON.stringify({timeline,master:movie&&env.VPI_REUSE?hash(fs.readFileSync(env.VPI_REUSE+".mp4.json")):null,handles:movie?30:null,encoder:movie?opts:null,ffmpeg:movie?hash(fs.readFileSync(env.FFMPEG)):null,kind,name,c,constraints,profile:profiles[name],host:browser.version(),source:hash(source),adapter:hash(fs.readFileSync(new URL(import.meta.url))),output:hash(fs.readFileSync(target)),composition:'screen space linear contributions + display additive particles',sourceDensity:[160,90,8],fps:movie?60:null,frames:movie?240:1},null,2),{flag:'wx'})
}finally{await browser.close()}
