import {extension} from '../supabase/functions/upload/validate.ts';
Deno.test('private documents and media signatures',async()=>{
 const encode=(s:string)=>new TextEncoder().encode(s);
 for(const x of ['<svg onload="alert(1)"></svg>','%PDF-1.7 /OpenAction %%EOF','%PDF-1.7 /JS %%EOF','%PDF-1.7 /EmbeddedFile %%EOF','%PDF-1.7 bad trailer']){
  if(extension(encode(x),'application/pdf','rb-private'))throw Error('accepted invalid PDF');
 }
 const valid=encode('%PDF-1.7\n1 0 obj\nendobj\n%%EOF');
 if(extension(valid,'application/pdf','rb-private')!=='pdf')throw Error('rejected signature');
 const png=await Deno.readFile('assets/platform/icon192.png');
 if(extension(png,'image/png','rb-private')||extension(png,'image/png','rb-media')!=='png'||extension(new Uint8Array(5300000),'image/png','rb-media'))throw Error('media policy');
});
