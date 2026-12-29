/** MIT. One clock for Fabric + typography; host retains navigation, data and scrolling. */
import {createFabricMotion,fabricPresets,fromLegacyFabric} from './fabricMotion.mjs'
import {createTypographyMotion} from './typographyMotion.mjs'
export {fabricPresets,fromLegacyFabric}
export function createAdvancedScene(host,THREE,initial={}){
 if(initial.fabricEnabled===true || (initial.fabric && Object.keys(initial.fabric).length))createFabricMotion();
 let options={preset:'black',kind:'title',title:'YOU CREATE?',heading:'HOW WILL',duration:8,loop:true,rate:1,reducedMotion:false,...initial},time=0,playing=false,raf=0,last=0,disposed=false,cues=[],cueId=0,drawKey='',presentedKind=options.kind,wipeActive=false
 const root=document.createElement('section');root.style.cssText='position:absolute;inset:0;isolation:isolate;overflow:hidden;background:transparent';root.setAttribute('aria-label','Original S12 advanced motion study');host.append(root)
 const fabric=options.fabricEnabled===true?createFabricMotion(root,THREE,{...fabricPresets[options.preset],...options.fabric}):{render(){},update(){},dispose(){},getInfo:()=>({route:"no-material",parameters:{},production_allowed:false}),root:document.createElement("div"),exportFrame:()=>null},type=createTypographyMotion(root,{...options,...options.typography}),wipe=createTypographyMotion(root,{...options,kind:'transition'})
 const mq=matchMedia('(prefers-reduced-motion: reduce)'),reduced=()=>options.reducedMotion||mq.matches
 function sceneAt(t){let scene={kind:options.kind,title:options.title,heading:options.heading,subtitle:options.subtitle};for(const cue of cues){if(t+1e-9<cue.at+cue.duration/2)break;scene={...scene,...cue.to}}return scene}
 function render(){if(disposed)return;const t=reduced()?0:time;fabric.render(t)
  const current=sceneAt(time),key=JSON.stringify(current);if(key!==drawKey){type.update({...current,reducedMotion:reduced()});drawKey=key}presentedKind=current.kind;type.render(time)
  const cue=cues.find(c=>time>=c.at&&time<c.at+c.duration)
  if(cue&&!reduced()){wipeActive=true;wipe.canvas.style.visibility='visible';wipe.update({kind:'transition',title:current.title,duration:cue.duration,direction:cue.direction,reducedMotion:false});wipe.render(time-cue.at)}else{if(wipeActive){wipe.canvas.width=wipe.canvas.width;wipeActive=false}wipe.canvas.style.visibility='hidden';wipe.render(0)}
  root.dataset.time=String(time);root.dataset.reduced=String(reduced())
 }
 function seek(seconds){if(disposed)return;time=Math.max(0,Math.min(options.duration,Number(seconds)||0));last=performance.now();render();return getState()}
 function pause(){playing=false;cancelAnimationFrame(raf);raf=0}
 function tick(stamp){if(!playing||disposed)return;if(reduced()){change();return}const delta=Math.max(0,stamp-last)/1000;last=stamp;if(delta<.3)time+=delta*options.rate
  if(time>options.duration||time<0){if(options.loop)time=(time%options.duration+options.duration)%options.duration;else{time=Math.max(0,Math.min(options.duration,time));pause()}}
  render();if(playing)raf=requestAnimationFrame(tick)
 }
 function play(){if(disposed||reduced())return;if(playing)return;playing=true;last=performance.now();raf=requestAnimationFrame(tick)}
 function change(){
  const active=reduced()
  if(active){pause();time=options.duration}
  // Reapplying an identical preference recreates even a healthy fabric canvas.
  // Read material state so an explicit preset change or recovery still works.
  if(fabric.getInfo().parameters.reducedMotion!==active)fabric.update({reducedMotion:active})
  type.update({reducedMotion:active});drawKey='';render()
 }
 function visibility(){if(document.hidden)pause()}
 mq.addEventListener('change',change);document.addEventListener('visibilitychange',visibility)
 function getState(){return {time,duration:options.duration,playing,disposed,reduced:reduced(),rate:options.rate,fabric:fabric.getInfo(),typography:type.sample(),kind:presentedKind,cues:cues.map(c=>({...c})),transitionCover:cues.some(c=>time>=c.at&&time<c.at+c.duration)?wipe.sample().cover:0}}
 change()
 return {root,fabric,type,play,pause,seek,getState,reverse(){options.rate=-Math.abs(options.rate||1);play()},transitionTo(next,duration=.6,direction=1){if(disposed)return;duration=Math.max(.15,Math.min(3,duration));const active=cues.find(c=>time>=c.at&&time<c.at+c.duration);if(active&&time<active.at+active.duration/2){active.to={...active.to,...next}}else{const at=active?active.at+active.duration:time;cues=cues.filter(c=>c.at<=time);cues.push({id:++cueId,at,duration,direction,to:{...sceneAt(time),...next}})}render()},update(next){if(disposed)return;if(next.fabric && Object.keys(next.fabric).length)createFabricMotion();options={...options,...next,fabric:{...options.fabric,...next.fabric},typography:{...options.typography,...next.typography}};cues=[];if(next.preset||next.fabric)fabric.update({...fabricPresets[options.preset],...options.fabric});type.update({...options,...options.typography});change()},exportFrame(){const c=document.createElement('canvas');c.width=type.canvas.width;c.height=type.canvas.height;const ctx=c.getContext('2d');for(const layer of [fabric.root.querySelector('canvas'),type.canvas,wipe.canvas])if(layer)ctx.drawImage(layer,0,0,c.width,c.height);return {png:c.toDataURL('image/png'),fabric:fabric.exportFrame(),typography:type.exportFrame(),transition:wipe.exportFrame(),state:getState()}},dispose(){if(disposed)return;pause();disposed=true;mq.removeEventListener('change',change);document.removeEventListener('visibilitychange',visibility);fabric.dispose();type.dispose();wipe.dispose();root.remove()}}
}

