/** MIT. 跨项目接入 workflow. */
import {mountWorkflow} from './workflows.mjs'
export const mount=(host,THREE,options={})=>mountWorkflow('s12-visual-integration',host,THREE,options)
