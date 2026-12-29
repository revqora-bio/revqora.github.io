import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const headers={"Access-Control-Allow-Origin":"https://revqora-bio.github.io","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
Deno.serve(async req=>{
 const reply=(status:number)=>Response.json({success:status===200},{status,headers});
 if(req.method==='OPTIONS')return reply(200);
 if(req.method!=='POST')return reply(405);
 const endpoint=Deno.env.get("SUPABASE_URL")!;
 const auth=req.headers.get("authorization")||'';
 const client=createClient(endpoint,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}}});
 const {data:{user},error}=await client.auth.getUser(auth.replace(/^Bearer /i,''));
 if(error||!user||user.id!==(await req.json()).confirm)return reply(403);
 const {data:profile}=await client.from('profiles').select('id').eq('id',user.id).maybeSingle();
 const {data:account}=await client.from('accounts').select('role').eq('id',user.id).maybeSingle();
 if(!profile||account?.role!=='Student')return reply(403);
 const admin=createClient(endpoint,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
 for(const bucket of ['rb-private','rb-media']){
  for(let page=0;page<100;page++){
   const files=await admin.storage.from(bucket).list(user.id,{limit:100});
   if(files.error)return reply(500);
   if(!files.data.length)break;
   if((await admin.storage.from(bucket).remove(files.data.map(f=>user.id+'/'+f.name))).error)return reply(500);
  }
 }
 return reply((await admin.auth.admin.deleteUser(user.id)).error?500:200);
});
