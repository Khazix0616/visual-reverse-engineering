/** MIT. Original editable glyph layers and masks; no private font paths or source image.
 * Observed title26.02→26.86 and oversized-glyph29.69→30.19 provide event roles.
 * Exact paths/ease and the source motion blur are not recovered. */
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const segmenter=globalThis.Intl?.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
const glyphsOf=value=>segmenter?Array.from(segmenter.segment(String(value??'')),x=>x.segment):Array.from(String(value??''))
export const typographyDefaults={kind:'title',heading:'HOW WILL',title:'YOU CREATE?',subtitle:'INDEPENDENT IDEAS / ORIGINAL CONTENT',left:'NORTH',right:'SOUTH',color:'#3920dc',ink:'#f0f0e9',duration:3.2,direction:1,font:'S12Display, Impact, sans-serif',reducedMotion:false,onHandoff:null}
export function sampleType(time,p){const t=Math.max(0,time),duration=Math.max(.15,p.duration),progress=clamp(t/duration),reveal=clamp(t/.86)
 return {time:t,progress,reveal,kind:p.kind,cover:p.kind==='transition'?(progress>=.44&&progress<=.56?1:smooth(progress/.44)*(1-smooth((progress-.56)/.44))):0,handoff:progress>=.5,glyphs:glyphsOf(p.title).map((char,i,a)=>({id:`glyph-${i}`,char,phase:clamp((t-.43-i*.30/Math.max(1,a.length-1))/.18),index:i,count:a.length}))}}
export function createTypographyMotion(host,initial={}){
 let p={...typographyDefaults,...initial},time=0,width=1,height=1,disposed=false,lastHandoff=false
 function normalizeText(){for(const key of ['title','heading','subtitle','left','right'])p[key]=String(p[key]??'')}
 normalizeText()
 const canvas=document.createElement('canvas');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';canvas.setAttribute('aria-hidden','true');host.append(canvas);const c=canvas.getContext('2d')
 const label=document.createElement('span');label.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';host.append(label)
 function fit(text,targetW,targetH){c.font=`${targetH}px ${p.font}`;return targetH*Math.min(1,targetW/Math.max(1,c.measureText(text).width))}
 function text(text,x,y,w,h,color=p.ink){const size=fit(text,w,h);c.fillStyle=color;c.font=`${size}px ${p.font}`;c.textBaseline='top';c.fillText(text,x,y);return {width:c.measureText(text).width,height:size}}
 function mark(x,y,size,progress=1){c.save();c.translate(x,y);c.strokeStyle=p.ink;c.lineWidth=size*.065;c.beginPath();c.moveTo(0,-size*.48);c.lineTo(size*.48,0);c.lineTo(0,size*.48);c.lineTo(-size*.48,0);c.closePath();c.setLineDash([size*2*progress,size*2*(1-progress)]);c.stroke();c.setLineDash([]);c.fillStyle=p.ink;c.fillRect(-size*.06,-size*.06,size*.12,size*.12);c.restore()}
 function title(s,blue=false){
  if(blue){c.fillStyle='rgba(30,25,125,.16)';c.fillRect(0,0,width,height)}
  const shift=smooth((time-.12)/.28),headerSize=mix(height*.16,height*.052,shift),headerX=mix(width*.23,width*.15,shift),headerY=mix(height*.36,height*.15,shift)
  const headerW=Math.min(width*.64,c.measureText(p.heading).width)
  if(p.heading&&time<.38&&!p.reducedMotion){c.fillStyle='#f1f0e9';c.fillRect(headerX-5,headerY-4,width*.55,headerSize*1.2);text(p.heading,headerX,headerY,width*.53,headerSize,p.color)}else text(p.heading,width*.15,height*.14,width*.7,height*.055)
  const fs=fit(p.title,width*.72,height*.49),chars=glyphsOf(p.title);c.font=`${fs}px ${p.font}`;const widths=chars.map(ch=>c.measureText(ch).width),full=widths.reduce((a,b)=>a+b,0);let x=width*.15
  for(const [i,char]of chars.entries()){const g=p.reducedMotion?1:smooth(s.glyphs[i].phase),w=widths[i];c.save();c.beginPath();c.rect(x,height*.29,w+1,height*.57);c.clip();if(g>0&&g<1){c.fillStyle=p.color;c.fillRect(x+w*g,height*.29,w*(1-g),fs*.94)}c.translate(x+(1-g)*w*.7,height*.29+(1-g)*height*.05);c.scale(1,1+(1-g)*.15);c.fillStyle=g<.7?p.color:p.ink;if(g>0)c.fillText(char,0,0);c.restore();x+=w}
  if(p.title&&(s.reveal>.7||p.reducedMotion))mark(width*.15+full*.52,Math.min(height*.91,height*.29+fs*1.08+height*.06),height*.075,s.reveal)
 }
 function transition(s){const d=p.direction===-1?-1:1,q=p.reducedMotion?1:s.progress
  if(q<=0||q>=1)return
  // Large independent glyphs behind a separately clipped center strip.
  const chars=glyphsOf(p.title.replace(/\s/g,''));const count=Math.min(6,chars.length)
  for(let layer=0;layer<3;layer++){
   const phase=clamp((q-layer*.035)/.88),slide=mix(width*1.2,-width*.9,smooth(phase))*d
   c.save();c.beginPath();c.rect(0,layer*height/3,width,height/3+1);c.clip();c.translate(slide,0);c.fillStyle=layer%2?p.color:'#d9d5ff';c.font=`${height*1.55}px ${p.font}`;c.textBaseline='middle'
   let x=-width*.6;for(let i=0;i<count;i++){const g=chars[(i+layer)%chars.length];c.save();c.translate(x,height*.5);c.scale(1,.85+layer*.13);c.fillText(g,0,0);c.restore();x+=width*.36}c.restore()
  }
  const band=width*clamp(Math.sin(q*Math.PI)*1.35),bx=width*.5-band*.5
  c.save();c.beginPath();c.rect(bx,height*.28,band,height*.44);c.clip();c.fillStyle=q<.5?'#f0efe8':p.color;c.fillRect(0,height*.28,width,height*.44);c.translate((.5-q)*width*1.8*d,0);text(p.title,width*.12,height*.26,width*.9,height*.45,q<.5?'#19191c':'#f0efe8');c.restore()
  if(s.cover===1){c.fillStyle=p.color;c.fillRect(0,0,width,height)}
 }
 function lower(s){const narrow=p.kind==='banner'&&width/height>3,r=p.reducedMotion?1:Math.min(smooth(time/.42),smooth((p.duration-time)/.35)),x=width*(narrow?.06:.08),y=height*(narrow?.16:.73),w=width*(narrow?.88:.65),h=height*(narrow?.68:.17)
  c.save();c.beginPath();c.rect(x,y,w*r,h);c.clip();c.fillStyle='#181a1a';c.fillRect(x,y,w,h);c.fillStyle=p.color;c.fillRect(x,y,w*r,h*.22)
  const name=p.reducedMotion?1:smooth((time-.38)/.3),sub=p.reducedMotion?1:smooth((time-.65)/.24)
  c.save();c.beginPath();c.rect(x,y,w*.82*name,h);c.clip();text(p.title,x+w*.03,y+h*.18,w*.75,h*.45);c.restore();c.save();c.globalAlpha=sub;c.font=`${Math.max(height*.025,narrow?12:0)}px Arial,sans-serif`;c.fillStyle=p.ink;c.fillText(p.subtitle,x+w*.03,y+h*.76);c.restore();mark(x+w*(.15+.76*r),y+h*.5,h*.55,r);c.restore()
  if(p.kind==='banner'&&time>.08&&time<1.1&&!p.reducedMotion){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=time<.5?p.color:p.ink;c.fillRect(x,y,w,h);text(p.title,x+w*(1-time*1.25),y-h*.1,w*1.9,h*1.3,time<.5?p.ink:p.color);c.restore()}
 }
 function render(t=time){if(disposed)return;time=Math.max(0,+t||0);const actual=p.reducedMotion?p.duration:time;const s=sampleType(actual,p);label.textContent=`${p.heading} ${p.title} ${p.subtitle}`;c.clearRect(0,0,width,height);c.textBaseline='top';
  if(p.kind==='transition')transition(s);else if(p.kind==='lower-third'||p.kind==='banner')lower(s);else if(p.kind==='matchup'){text(`${p.left} / ${p.right}`,width*.1,height*.32,width*.8,height*.28);text(p.subtitle,width*.1,height*.65,width*.8,height*.06)}else if(p.kind==='finals'&&actual<.8)mark(width*.5,height*.5,height*.23,smooth(actual/.8));else title(s,p.kind==='finals')
  if(s.handoff&&!lastHandoff&&p.kind==='transition')p.onHandoff?.({time:actual,cover:s.cover});lastHandoff=s.handoff;canvas.dataset.cover=String(s.cover);canvas.dataset.time=String(time);return s
 }
 function resize(){const b=host.getBoundingClientRect();width=Math.max(1,Math.round(b.width));height=Math.max(1,Math.round(b.height));canvas.width=width;canvas.height=height;render()}
 const ro=new ResizeObserver(resize);ro.observe(host);resize()
 return {canvas,render,seek:render,resize,update(next){p={...p,...next};normalizeText();render(time)},sample:()=>sampleType(p.reducedMotion?p.duration:time,p),getOptions:()=>({...p}),exportFrame:()=>canvas.toDataURL('image/png'),dispose(){if(disposed)return;disposed=true;ro.disconnect();canvas.remove();label.remove()}}
}
