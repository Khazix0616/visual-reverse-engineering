/** MIT. Nine independently callable workflows over one maintained implementation. */
import {createAdvancedScene} from './sceneController.mjs'
export const workflows={
 's12-fabric-motion':{preset:'black',kind:'hero',heading:'',title:'',fabric:{mode:'shader'}},
 's12-procedural-cloth':{preset:'flag',kind:'hero',heading:'',title:'',fabric:{mode:'physical',wind:12}},
 's12-fabric-banner':{preset:'banner',kind:'banner',title:'OPEN STUDIO',subtitle:'FRIDAY / INDEPENDENT IDEAS'},
 's12-cinematic-typography':{preset:'blue',kind:'hero',heading:'MAKE SPACE',title:'NEW IDEAS'},
 's12-title-card':{preset:'black',kind:'title',heading:'HOW WILL',title:'YOU CREATE?'},
 's12-pickem-transition':{preset:'black',kind:'transition',title:'NEW IDEAS',typography:{duration:.6}},
 's12-lower-third':{preset:'black',kind:'lower-third',title:'ALEX / DESIGNER',subtitle:'INDEPENDENT STUDIO / LIVE'},
 's12-motion-grammar':{preset:'black',kind:'title',heading:'ORBIT',title:'OPEN STUDIO',duration:8},
 's12-visual-integration':{preset:'hero',kind:'hero',heading:'A LOCAL STUDY',title:'MADE HERE'}
}
export function mountWorkflow(name,host,THREE,options={}){
 if(['s12-fabric-motion','s12-procedural-cloth','s12-fabric-banner'].includes(name))throw Object.assign(new Error('FABRIC_ROUTE_RETIRED: read S12 manifest.fabric_production; true cloth motion unavailable'),{code:'FABRIC_ROUTE_RETIRED'});
 const preset=workflows[name];if(!preset)throw Error(`Unknown S12 workflow: ${name}`)
 const runtime=createAdvancedScene(host,THREE,{...preset,...options,fabric:{...preset.fabric,...options.fabric},typography:{...preset.typography,...options.typography}})
 if(name==='s12-motion-grammar'){
  runtime.seek(2);runtime.transitionTo({kind:'matchup',title:'NORTH / SOUTH'},.6)
  runtime.seek(5);runtime.transitionTo({kind:'finals',title:'MAKE SPACE'},.6);runtime.seek(0)
 }
 return runtime
}
