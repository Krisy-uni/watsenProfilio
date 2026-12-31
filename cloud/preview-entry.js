import admin from './admin-entry.js'
import journal from '../journal.html'
import work from '../project.html'
import concepts from '../design-mediterranean-courtyard.html'
export default {...admin,fetch(req,env){
 return admin.fetch(req,{...env,templates:{journal,work,concepts}})
}}
