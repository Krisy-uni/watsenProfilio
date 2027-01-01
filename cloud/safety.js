let initialized
export async function init(db){
 if(initialized===db)return
 await db.batch([
  "CREATE TABLE IF NOT EXISTS page_intro(page TEXT PRIMARY KEY,data TEXT NOT NULL,revision INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS history (v INTEGER PRIMARY KEY, action TEXT, snapshot TEXT, stamp TEXT DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS events (actor TEXT, action TEXT, target TEXT, stamp TEXT DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS reservations(id TEXT PRIMARY KEY, bytes INTEGER, stamp TEXT DEFAULT CURRENT_TIMESTAMP)"
 ].map(q=>db.prepare(q)))
 await db.prepare("CREATE INDEX IF NOT EXISTS by_event ON events(action,stamp)").run()
 initialized=db
}
export async function inventory(bucket){
 let cursor,total=0,keys=[]
 do{
  const page=await bucket.list({cursor,limit:1000})
  for(const obj of page.objects){
   total+=obj.size
   if(obj.key.startsWith('original/'))keys.push(obj.key.slice(9))
  }
  cursor=page.truncated?page.cursor:null
 }while(cursor)
 return {total,keys}
}
export async function scheduled(event,env){
 const db=env.DB
 await init(db)
 const results=await db.batch(['posts','reviews','page_intro'].map(name=>db.prepare('SELECT * FROM '+name)))
 const bytes=new TextEncoder().encode(JSON.stringify({created:new Date().toISOString(),posts:results[0].results,reviews:results[1].results,intros:results[2].results}))
 if((await inventory(env.PHOTOS)).total+bytes.length>9000000000)throw Error('Backup storage limit')
 await env.PHOTOS.put('backups/'+new Date().getUTCDay()+'.json',bytes)
 await db.batch(['history','events','reservations'].map((name,i)=>db.prepare("DELETE FROM "+name+" WHERE stamp < datetime('now',?)").bind(['-30 days','-90 days','-1 hour'][i])))
}
