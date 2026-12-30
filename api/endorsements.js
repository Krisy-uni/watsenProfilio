// Vercel Node function. Never use a service-role or secret key here.
const relationships = new Set(['Client','Colleague','Friend','Former manager / supervisor','Collaborator','Other']);
module.exports = async function endorsements(req,res) {
  res.setHeader('Cache-Control','no-store');
  const fail = (status,error) => res.status(status).json({error});
  if (!['GET','POST'].includes(req.method)) {
    res.setHeader('Allow','GET, POST');
    return fail(405,'method');
  }
  const posting = req.method === 'POST';
  let payload;
  if (posting) {
    if (req.headers['sec-fetch-site']==='cross-site') return fail(403,'origin');
    if (req.headers['content-type']?.split(';')[0].trim()!=='application/json') return fail(415,'format');
    const data = req.body;
    if (!data || typeof data.name!=='string'||typeof data.message!=='string'||
        !relationships.has(data.relationship)||data.consent!==true) return fail(400,'invalid');
    const name=data.name.trim(), message=data.message.trim();
    if (!name||!message||name.length>80||message.length>2000||/[\x00-\x1F\x7F]/.test(name)||message.includes('\0'))
      return fail(400,'invalid');
    payload={p_name:name,p_relationship:data.relationship,p_message:message,p_consent:true};
  }
  const url=(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL||'').replace(/\/$/,'');
  const key=process.env.SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key?.startsWith('sb_publishable_'))
    return fail(503,'unavailable');
  try {
    const result=await fetch(url+'/rest/v1/rpc/'+(posting?'watsen_submit':'watsen_public'),{
      method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
      body:JSON.stringify(payload||{}),signal:AbortSignal.timeout(8000),redirect:'error'
    });
    if(!result.ok)return fail(result.status===429?429:503,'unavailable');
    if(posting)return res.status(202).json({status:'pending'});
    const rows=await result.json();
    return res.status(200).json(rows.map(({display_name,relationship,message})=>({name:display_name,relationship,message})));
  } catch {return fail(503,'unavailable')}
};
