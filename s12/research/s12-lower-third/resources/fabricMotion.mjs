/** MIT / original S12 dynamic extension. No source pixels or recovered CG solver.
 * GPU analytic cloth, deterministic constrained cloth, and Canvas mesh fallback.
 * Host supplies Three. Existing Fabric14 API remains untouched. */
export const fabricPresets={
 black:{color:'#252526',amplitude:.32,frequency:2.4,direction:.42,secondary:.28,roughness:.86,lightAngle:1.2,loopDuration:8,motionIntensity:1,mode:'shader',format:'surface',text:'ORBIT / FIELD',seed:12},
 blue:{color:'#3322cf',amplitude:.24,frequency:3.2,direction:-.38,secondary:.22,roughness:.8,lightAngle:1.2,loopDuration:8,motionIntensity:.8,mode:'shader',format:'surface',text:'ORBIT / FIELD',seed:12},
 white:{color:'#dddcd5',amplitude:.27,frequency:4.3,direction:.22,secondary:.28,roughness:.9,lightAngle:1.3,loopDuration:8,motionIntensity:.65,mode:'shader',format:'surface',text:'INDEPENDENT / FIELD',seed:12},
 banner:{color:'#19191d',amplitude:.14,frequency:2.4,direction:-.25,secondary:.16,roughness:.92,lightAngle:1.4,loopDuration:8,motionIntensity:.45,mode:'shader',format:'ribbon',text:'INDEPENDENT / 26',seed:12},
 hero:{color:'#222224',amplitude:.2,frequency:2.8,direction:-.38,secondary:.2,roughness:.88,lightAngle:1.2,loopDuration:10,motionIntensity:.55,mode:'shader',format:'surface',text:'MAKE SPACE',seed:12},
 flag:{color:'#3f39a3',amplitude:.22,frequency:2.6,direction:.2,secondary:.18,roughness:.85,lightAngle:1.2,loopDuration:8,motionIntensity:1,mode:'physical',format:'flag',text:'ORBIT',seed:12,gravity:0,wind:12,damping:.025,tension:.88}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+x)?+x:a)),TAU=Math.PI*2
export function fromLegacyFabric(p={}){return {amplitude:p.foldDepth??.28,frequency:p.foldScaleMajor??3.2,direction:(p.flowDirection??-20)*Math.PI/180,motionIntensity:(p.motionAmount??.05)*10,roughness:p.fabricRoughness??.86,color:p.color??p.fabricColor??'#252526'}}
/** UV-domain surface: two integer temporal harmonics share a truly periodic clock.
 * Frequencies/amplitudes are reconstruction controls; monocular pixels are not metres. */
export function sampleSurface(u,v,t,p){
 const phase=TAU*((t%p.loopDuration+p.loopDuration)%p.loopDuration)/p.loopDuration,q=(v-.5)*Math.cos(p.direction)+(u-.5)*Math.sin(p.direction),gather=Math.exp(-(((u-.29)/.22)**2))*Math.max(0,v-.2),bend=.30*(u-.18)**2-.14*Math.sin(u*4.2)+.2*gather,s=TAU*((q+bend)*p.frequency+.17*Math.sin(u*5)+p.motionIntensity*.055*Math.sin(phase+u*4.2))
 const envelope=p.format==='flag'?Math.pow(u,.65):.7+.3*Math.sin(u*2.1+.2)
 const wave=k=>Math.sin(k)+p.secondary*Math.sin(2*k+.7)+.09*Math.sin(3*k-1)
 const stationary=wave(s),moving=wave(s-phase)+.08*Math.sin(2*s+phase*2+.7)
 const strain=.66+.30*Math.sin(u*2.8)+.18*Math.cos(v*3.6)+.12*Math.sin(u*8+v*4)
 const z=p.amplitude*envelope*strain*(stationary+(moving-stationary)*p.motionIntensity)+p.amplitude*.45*Math.sin(u*3.1+v*1.4)+.03*gather*Math.sin(s*6.4+u*11)
 const shift=p.amplitude*.34*((1-p.motionIntensity)*Math.cos(s)+p.motionIntensity*Math.cos(s-phase))
 return [(u-.5)*5.9+shift*Math.sin(p.direction),(v-.5)*(p.format==='ribbon'?1.25:3.7)+shift*Math.cos(p.direction),z]
}
export function createClothSolver(p,nx=32,ny=14){
 const count=(nx+1)*(ny+1),rest=new Float32Array(count*3),pos=new Float32Array(count*3),previous=new Float32Array(count*3),links=[];let step=0
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){const i=y*(nx+1)+x;rest.set([(x/nx-.5)*5.9,(.5-y/ny)*2.1,0],i*3);for(const [dx,dy,stiff]of [[1,0,1],[0,1,1],[1,1,.55],[2,0,.28],[0,2,.28]])if(x+dx<=nx&&y+dy<=ny){const j=(y+dy)*(nx+1)+x+dx;links.push([i,j,Math.hypot(dx/nx*5.9,dy/ny*2.1),stiff])}}
 function reset(){pos.set(rest);previous.set(rest);step=0}
 function advance(){const dt=1/60,t=step*dt
  for(let i=0;i<count;i++)if(i%(nx+1)!==0){const k=i*3,u=(i%(nx+1))/nx;for(let axis=0;axis<3;axis++){const old=pos[k+axis],force=axis===1?-(p.gravity??0):axis===2?(p.wind??12)*(p.amplitude/.22)*Math.sin(t*2.3+u*3.7+(i%(nx+1))*.13):.16;pos[k+axis]+=(pos[k+axis]-previous[k+axis])*(1-(p.damping??.025))+force*dt*dt;previous[k+axis]=old}}
  for(let iter=0;iter<4;iter++)for(const [a,b,len,stiff]of links){const k=a*3,j=b*3,dx=pos[j]-pos[k],dy=pos[j+1]-pos[k+1],dz=pos[j+2]-pos[k+2],dist=Math.hypot(dx,dy,dz)||1,delta=(dist-len)/dist*stiff*(p.tension??.88),wa=a%(nx+1)===0?0:1,wb=b%(nx+1)===0?0:1,total=wa+wb;if(!total)continue;for(let axis=0;axis<3;axis++){const d=[dx,dy,dz][axis]*delta;pos[k+axis]+=d*wa/total;pos[j+axis]-=d*wb/total}}
  step++
 }
 reset();return {sample(t){const target=Math.round(clamp(t,0,20)*60);if(target<step)reset();while(step<target)advance();return pos},reset,nx,ny,rest,info:()=>({step,vertices:count,links:links.length,pin:'entire left edge',selfCollision:false,solver:'original fixed-step Verlet + distance constraints, not C4D solver'})}
}
function texture(p){const c=document.createElement('canvas');c.width=1024;c.height=640;const x=c.getContext('2d');x.fillStyle='#eeeeee';x.fillRect(0,0,c.width,c.height);x.strokeStyle='#dedede';x.lineWidth=.7;for(let i=0;i<1024;i+=5){x.beginPath();x.moveTo(i,0);x.lineTo(i,640);x.stroke()}for(let i=0;i<640;i+=5){x.beginPath();x.moveTo(0,i);x.lineTo(1024,i);x.stroke()}x.fillStyle='#a4a4a4';x.font='900 86px Arial';x.translate(40,250);x.rotate(-.08);x.fillText(p.text,0,0);x.fillText(p.text,170,260);return c}
const shaderFunction=`float fold(vec2 q){float phase=6.2831853*mod(uTime,uLoop)/uLoop;float gather=exp(-pow((q.x-.29)/.22,2.))*max(0.,q.y-.2);float bend=.30*pow(q.x-.18,2.)-.14*sin(q.x*4.2)+.2*gather;float s=6.2831853*(((q.y-.5)*cos(uDirection)+(q.x-.5)*sin(uDirection)+bend)*uFrequency+.17*sin(q.x*5.)+uMotion*.055*sin(phase+q.x*4.2));float stationary=sin(s)+uSecondary*sin(2.*s+.7)+.09*sin(3.*s-1.);float k=s-phase;float moving=sin(k)+uSecondary*sin(2.*k+.7)+.09*sin(3.*k-1.)+.08*sin(2.*s+2.*phase+.7);float strain=.66+.30*sin(q.x*2.8)+.18*cos(q.y*3.6)+.12*sin(q.x*8.+q.y*4.);return uAmplitude*(.7+.3*sin(q.x*2.1+.2))*strain*(stationary+(moving-stationary)*uMotion)+uAmplitude*.45*sin(q.x*3.1+q.y*1.4)+.03*gather*sin(s*6.4+q.x*11.);}
vec3 clothPoint(vec2 q){float phase=6.2831853*mod(uTime,uLoop)/uLoop;float gather=exp(-pow((q.x-.29)/.22,2.))*max(0.,q.y-.2);float bend=.30*pow(q.x-.18,2.)-.14*sin(q.x*4.2)+.2*gather;float s=6.2831853*(((q.y-.5)*cos(uDirection)+(q.x-.5)*sin(uDirection)+bend)*uFrequency+.17*sin(q.x*5.)+uMotion*.055*sin(phase+q.x*4.2));float shift=uAmplitude*.34*((1.-uMotion)*cos(s)+uMotion*cos(s-phase));return vec3((q.x-.5)*5.9+shift*sin(uDirection),(q.y-.5)*uHeight+shift*cos(uDirection),fold(q));}`

export function createFabricMotion(host,THREE,initial={}){
 let p={...fabricPresets.black,...initial},time=0,disposed=false,renderer,scene,camera,mesh,material,map,uniforms,solver,geometry,ctx,canvas
 const root=document.createElement('div');root.style.cssText='position:absolute;inset:0;overflow:hidden';root.dataset.fabric='original-dynamic';host.append(root)
 let route='canvas-mesh',error='',width=1,height=1
 function normalized(){for(const [k,a,b]of [['amplitude',0,.65],['frequency',.5,8],['secondary',0,.5],['roughness',.1,1],['loopDuration',1,30],['motionIntensity',0,1.5],['damping',0,.3],['tension',.1,1]])p[k]=clamp(p[k]??fabricPresets.flag[k]??0,a,b);if(p.mode==='physical'&&p.motionIntensity===0)time=0}
 function contextLost(event){event.preventDefault();if(disposed)return;error='WebGL context lost; Canvas mesh active until explicit update/retry';p={...p,forceFallback:true};textureCache=texture(p);setup();render(time)}
 function clear(){canvas?.removeEventListener('webglcontextlost',contextLost);mesh?.customDepthMaterial?.dispose();scene?.traverse(o=>{if(o.isLight)o.shadow?.map?.dispose()});geometry?.dispose();material?.dispose();map?.dispose();renderer?.dispose();renderer=geometry=material=map=uniforms=solver=null;root.replaceChildren()}
 function setup(){clear();normalized();canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block';canvas.setAttribute('aria-hidden','true');root.append(canvas)
  if(p.mode!=='lightweight'&&THREE&&!p.forceFallback)try{
   renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap
   scene=new THREE.Scene();scene.background=new THREE.Color('#09090b');camera=new THREE.OrthographicCamera(-3,3,1.7,-1.7,.1,30);camera.position.set(0,-.65,6);camera.lookAt(0,0,0)
   scene.add(new THREE.AmbientLight('#d9d9ed',.85));const key=new THREE.DirectionalLight('#fff5e8',2.6);key.position.set(3*Math.cos(p.lightAngle),3*Math.sin(p.lightAngle),2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4,right:4,top:3,bottom:-3,near:.1,far:15});key.shadow.bias=-.00015;key.shadow.normalBias=.005;scene.add(key);const rim=new THREE.DirectionalLight('#8383ff',.24);rim.position.set(-4,-1,2);scene.add(rim)
   map=new THREE.CanvasTexture(texture(p));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4
   const nx=p.mode==='physical'?32:120,ny=p.mode==='physical'?14:76;geometry=new THREE.PlaneGeometry(5.9,p.mode==='physical'?2.1:p.format==='ribbon'?1.25:3.7,nx,ny)
   material=new THREE.MeshStandardMaterial({color:p.color,roughness:p.roughness,metalness:0,map,bumpMap:map,bumpScale:.012,side:THREE.DoubleSide})
   if(p.mode==='physical'){solver=createClothSolver(p,nx,ny);route='physical-constrained-mesh'}else{route='gpu-displaced-mesh';uniforms={uTime:{value:0},uLoop:{value:p.loopDuration},uAmplitude:{value:p.amplitude},uDirection:{value:p.direction},uFrequency:{value:p.frequency},uSecondary:{value:p.secondary},uMotion:{value:p.motionIntensity}}
    uniforms.uHeight={value:p.format==='ribbon'?1.25:3.7}
    material.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader='uniform float uTime,uLoop,uAmplitude,uDirection,uFrequency,uSecondary,uMotion,uHeight;\n'+shaderFunction+'\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 center=clothPoint(uv);vec3 objectNormal=normalize(cross(clothPoint(uv+vec2(.001,0.))-center,clothPoint(uv+vec2(0.,.001))-center));');s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=clothPoint(uv);')};material.customProgramCacheKey=()=>`s12dynamic-spatial2-${p.format}`
   }
   mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true
   if(uniforms){const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,side:THREE.DoubleSide});depth.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);s.vertexShader='uniform float uTime,uLoop,uAmplitude,uDirection,uFrequency,uSecondary,uMotion,uHeight;\n'+shaderFunction+'\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=clothPoint(uv);')};mesh.customDepthMaterial=depth}
   scene.add(mesh);canvas.addEventListener('webglcontextlost',contextLost)
  }catch(e){error=String(e);renderer?.dispose();renderer=null;canvas.remove();canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%';root.append(canvas)}
  if(!renderer){ctx=canvas.getContext('2d');route='canvas-mesh'}
  root.dataset.route=route;resize()
 }
 function render(t=time){if(disposed)return;time=Math.max(0,+t||0);const active=p.reducedMotion?0:time
  if(renderer){if(solver){const a=geometry.attributes.position,aPos=solver.sample(active*p.motionIntensity);for(let i=0;i<a.count;i++)a.setXYZ(i,aPos[i*3],aPos[i*3+1],aPos[i*3+2]);a.needsUpdate=true;geometry.computeVertexNormals()}else uniforms.uTime.value=active;renderer.render(scene,camera)}
  else renderFallback(active)
  root.dataset.time=String(time)
 }
 function renderFallback(active){
  // Inverse-sample a continuous UV field: every output pixel is owned exactly once.
  // Neighbouring translated image patches otherwise expose the dark canvas behind them.
  const scale=Math.min(1,384/width,216/height)
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale))
  if(!fallbackLayer||fallbackLayer.width!==w||fallbackLayer.height!==h){
   fallbackLayer=document.createElement('canvas');fallbackLayer.width=w;fallbackLayer.height=h
   fallbackContext=fallbackLayer.getContext('2d');fallbackImage=fallbackContext.createImageData(w,h)
  }
  if(cachedTexture!==textureCache){
   cachedTexture=textureCache
   texels=textureCache.getContext('2d').getImageData(0,0,textureCache.width,textureCache.height).data
  }
  const columns=32,rows=16,stride=columns+1
  const heights=new Float32Array(stride*(rows+1)),lights=new Float32Array(heights.length)
  for(let gy=0;gy<=rows;gy++)for(let gx=0;gx<=columns;gx++){
   const u=gx/columns,v=gy/rows,k=gy*stride+gx,z=sampleSurface(u,v,active,p)[2]
   heights[k]=z
   lights[k]=1-clamp(.4-(sampleSurface(u,v+.01,active,p)[2]-z)*18,.05,.85)
  }
  // Canvas fillStyle normalizes supported CSS colors (including named colors) exactly as on the old route.
  if(cachedColor!==p.color){
   const swatch=document.createElement('canvas');swatch.width=swatch.height=1
   const paint=swatch.getContext('2d');paint.fillStyle=p.color;paint.fillRect(0,0,1,1)
   tint=paint.getImageData(0,0,1,1).data;cachedColor=p.color
  }
  const tw=textureCache.width,th=textureCache.height,out=fallbackImage.data
  for(let y=0;y<h;y++){
   const v=(y+.5)/h,gy=v*rows,iy=Math.floor(gy),fy=gy-iy
   for(let x=0;x<w;x++){
    const u=(x+.5)/w,gx=u*columns,ix=Math.floor(gx),fx=gx-ix,k=iy*stride+ix
    const a=(1-fx)*(1-fy),b=fx*(1-fy),c=(1-fx)*fy,d=fx*fy
    const z=a*heights[k]+b*heights[k+1]+c*heights[k+stride]+d*heights[k+stride+1]
    const light=a*lights[k]+b*lights[k+1]+c*lights[k+stride]+d*lights[k+stride+1]
    const tx=Math.min(tw-1,Math.max(0,Math.floor((u-z*.08)*tw)))
    const ty=Math.min(th-1,Math.max(0,Math.floor((v-z*.08)*th)))
    const t=(ty*tw+tx)*4,i=(y*w+x)*4
    for(let channel=0;channel<3;channel++)out[i+channel]=texels[t+channel]*light*tint[channel]/255
    out[i+3]=255
   }
  }
  fallbackContext.putImageData(fallbackImage,0,0)
  ctx.drawImage(fallbackLayer,0,0,width,height)
 }
 let fallbackLayer,fallbackContext,fallbackImage,cachedTexture,texels,cachedColor,tint
 let textureCache=texture(p)
 function resize(){if(disposed)return;const b=host.getBoundingClientRect();width=Math.max(1,Math.round(b.width));height=Math.max(1,Math.round(b.height));if(renderer){const aspect=width/height,span=p.format==='ribbon'?Math.min(1.8,3.1/aspect):1.8;camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();renderer.setSize(width,height,false)}else{canvas.width=width;canvas.height=height}render()}
 setup();const ro=new ResizeObserver(resize);ro.observe(host)
 return {root,render,seek:render,resize,update(next){if(disposed)return;p={...p,...next};textureCache=texture(p);setup();render(time)},getInfo:()=>({route,error,time,parameters:{...p},vertices:geometry?.attributes.position.count??(33*17),solver:solver?.info()??null,sourceAssets:0}),exportFrame:()=>canvas.toDataURL('image/png'),dispose(){if(disposed)return;disposed=true;ro.disconnect();clear();root.remove()}}
}
