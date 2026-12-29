/** MIT / original S12 dynamic extension. No source pixels or recovered CG solver.
 * GPU analytic cloth, deterministic constrained cloth, and Canvas mesh fallback.
 * Host supplies Three. Existing Fabric14 API remains untouched. */
export const productionAllowed=false;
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
export function createFabricMotion(){throw Object.assign(new Error('FABRIC_ROUTE_RETIRED: advanced-20261023 cloth renderer rejected. Read S12 manifest.fabric_production; no approved true cloth-motion replacement.'),{code:'FABRIC_ROUTE_RETIRED'});}
