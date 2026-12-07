import { get,put,list,BlobPreconditionFailedError } from "@vercel/blob";
import { addSample,emptyUsageDay,usageDaySchema,type UsageDay,type UsageSample } from "./anonymous-usage";
import { indiaDay } from "./website-analytics";
const prefix="anonymous-usage/";
const cache=new Map<string,number>();
function path(day:string){return prefix+day+".json";}
async function getDay(day:string):Promise<{data:UsageDay;etag:string}|null>{
 const result=await get(path(day),{access:"private",useCache:false});
 if(!result)return null;
 if(result.statusCode!==200||!result.stream)throw new Error("Unexpected usage storage result");
 const data=usageDaySchema.parse(await new Response(result.stream).json());
 if(data.day!==day)throw new Error("Usage storage day mismatch");
 return {data,etag:result.blob.etag};
}
export async function saveAnonymousUsage(sample:UsageSample,now=Date.now()){
 if(!process.env.BLOB_READ_WRITE_TOKEN)throw new Error("Usage storage unavailable");
 const day=indiaDay(now);
 if((cache.get(day)||0)>now)return false;
 for(let attempt=0;attempt<3;attempt++){
  const old=await getDay(day);
  const next=addSample(old?.data||emptyUsageDay(day),sample,now);
  if(!next){cache.clear();cache.set(day,now+300000);return false;}
  try{
   await put(path(day),JSON.stringify(next),{access:"private",addRandomSuffix:false,contentType:"application/json",ttlDays:60,cacheControlMaxAge:60,...(old?{ifMatch:old.etag}:{allowOverwrite:false})});
   return true;
  }catch(error){
   // Compare-and-swap ensures a concurrent update never overwrites another count.
   // If a new day was created concurrently, retry with the newly created blob's ETag.
   if(!(error instanceof BlobPreconditionFailedError)&&!(old===null&&error instanceof Error&&/already exists/i.test(error.message)))throw error;
  }
 }
 throw new Error("Concurrent usage rollup update");
}
export async function readAnonymousUsage(days:string[]){
 if(!process.env.BLOB_READ_WRITE_TOKEN)throw new Error("Usage storage unavailable");
 const available=await list({prefix,limit:1000});
 const names=new Set(available.blobs.map(blob=>blob.pathname));
 const results=await Promise.allSettled(days.filter(day=>names.has(path(day))).map(day=>getDay(day)));
 const rows:UsageDay[]=[];let failures=0;
 for(const r of results){if(r.status==="fulfilled"){if(r.value)rows.push(r.value.data);}else failures++;}
 return {rows,failures};
}
