import admin from './admin-entry.js'
import journal from '../journal.html'
import work from '../project.html'
import concepts from '../design-mediterranean-courtyard.html'
import index from '../index.html'
import workPage from '../work.html'
import designPage from '../concepts.html'
import contact from '../contact.html'
import recommendations from './recommendations.html'
import recommend from './recommend.html'
const intros={index,work:workPage,concepts:designPage,journal,contact,recommendations,recommend}
export default {...admin,fetch(req,env){
 return admin.fetch(req,{...env,templates:{intros,journal,work,concepts}})
}}
