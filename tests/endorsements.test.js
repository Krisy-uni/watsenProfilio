const test=require('node:test'),assert=require('node:assert/strict');
const handler=require('../api/endorsements');
const valid={name:' Demo ',relationship:'Friend',message:' Sample note ',consent:true};
async function run(method,body,headers={}){
 const res={setHeader(){},status(n){this.code=n;return this},json(v){this.data=v}};
 await handler({method,body,headers:{'content-type':'application/json',...headers}},res);
 return res;
}
test('reject unconfigured or disallowed requests',async()=>{
 process.env.SUPABASE_URL='https://example.supabase.co';
 process.env.SUPABASE_PUBLISHABLE_KEY='sb_secret_invalid';
 assert.equal((await run('POST',valid)).code,503);
 assert.equal((await run('PATCH',valid)).code,405);
 assert.equal((await run('POST',valid,{'content-type':'text/plain'})).code,415);
 assert.equal((await run('POST',valid,{'sec-fetch-site':'cross-site'})).code,403);
});
test('validate every required field',async()=>{
 for(const change of [{name:' '},{message:' '},{name:'A'.repeat(81)},{message:'A'.repeat(2001)},{relationship:'Admin'},{consent:false},{consent:'true'}])
 assert.equal((await run('POST',{...valid,...change})).code,400);
});
test('submission cannot supply approval or arbitrary database fields',async()=>{
 process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';
 global.fetch=async(url,options)=>{
   assert.ok(url.endsWith('/watsen_submit'));
   assert.deepEqual(JSON.parse(options.body),{p_name:'Demo',p_relationship:'Friend',p_message:'Sample note',p_consent:true});
   return new Response(null,{status:204});
 };
 const result=await run('POST',{...valid,status:'approved',id:'unexpected'});
 assert.equal(result.code,202);assert.deepEqual(result.data,{status:'pending'});
});
test('only public fields returned',async()=>{
 global.fetch=async url=>{
   assert.ok(url.endsWith('/watsen_public'));
   return Response.json([{display_name:'Demo',relationship:'Friend',message:'Hello',id:'private',consent_at:'private'}]);
 };
 assert.deepEqual((await run('GET')).data,[{name:'Demo',relationship:'Friend',message:'Hello'}]);
});
test('database failure never confirms submission',async()=>{
 global.fetch=async()=>new Response(null,{status:429});
 assert.equal((await run('POST',valid)).code,429);
 global.fetch=async()=>{throw Error('private error')};
 const result=await run('POST',valid);
 assert.equal(result.code,503);assert.equal(result.data.error,'unavailable');
});
