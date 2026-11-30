export class ApiError extends Error {
 constructor(message,{kind,status=null,code=null,details=null,url=null,cause}={}){super(message,cause===undefined?undefined:{cause});this.name="ApiError";this.kind=kind;this.status=status;this.code=code;this.details=details;this.url=url;}
}
export function buildUrl(baseUrl,path,query={}){const base=String(baseUrl).replace(/\/+$/,"");const p=String(path).replace(/^\/+/,"");const u=new URL(`${base}/${p}`);for(const[k,v]of Object.entries(query??{}))if(v!==undefined&&v!==null&&v!=="")u.searchParams.set(k,String(v));return u.href;}
export function createApiClient({baseUrl,fetchFn=globalThis.fetch,timeoutMs=3000}={}){
 let b;try{b=new URL(baseUrl)}catch{throw new TypeError("Некорректный baseUrl")}
 if(!baseUrl||!["http:","https:"].includes(b.protocol)||b.search||b.hash||typeof fetchFn!=="function"||!Number.isInteger(timeoutMs)||timeoutMs<=0)throw new TypeError("Некорректная конфигурация");
 const normalized=b.href.replace(/\/+$/,"");
 async function requestJson(path,{method="GET",query={},body,signal,timeoutMs:limit=timeoutMs}={}){
  method=String(method).toUpperCase();
  if(!["GET","POST","PATCH","DELETE"].includes(method))throw new TypeError("Метод не поддерживается");
  if(method==="GET"&&body!==undefined)throw new TypeError("GET не принимает body");
  if(!Number.isInteger(limit)||limit<=0)throw new TypeError("timeoutMs invalid");
  const url=buildUrl(normalized,path,query), ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(new DOMException("Timeout","TimeoutError")),limit);
  const merged=signal?AbortSignal.any([signal,ctl.signal]):ctl.signal;
  const headers={Accept:"application/json"};let serialized;
  if(body!==undefined){headers["Content-Type"]="application/json";serialized=JSON.stringify(body);}
  try{
   let response;
   try{response=await fetchFn(url,{method,headers,body:serialized,signal:merged});}
   catch(e){if(signal?.aborted)throw new ApiError("Запрос отменён",{kind:"aborted",url,cause:e});if(ctl.signal.aborted)throw new ApiError("Превышено время ожидания",{kind:"timeout",url,cause:e});throw new ApiError("Сетевая ошибка",{kind:"network",url,cause:e});}
   if(!(response instanceof Response))throw new ApiError("Fetch вернул не Response",{kind:"invalid-response",url});
   if(!response.ok){let payload=null;try{if(response.headers.get("content-type")?.includes("json"))payload=await response.json()}catch{}const err=payload?.error??{};throw new ApiError(err.message??`HTTP ${response.status}`,{kind:"http",status:response.status,code:err.code??null,details:err.details??null,url});}
   if(response.status===204)return null;
   if(!response.headers.get("content-type")?.toLowerCase().includes("application/json"))throw new ApiError("Ожидался JSON",{kind:"invalid-response",url});
   try{return await response.json()}catch(e){throw new ApiError("Некорректный JSON",{kind:"invalid-response",url,cause:e});}
  }catch(e){if(e instanceof ApiError)throw e;if(signal?.aborted)throw new ApiError("Запрос отменён",{kind:"aborted",url,cause:e});if(ctl.signal.aborted)throw new ApiError("Превышено время ожидания",{kind:"timeout",url,cause:e});throw new ApiError("Сетевая ошибка",{kind:"network",url,cause:e});}
  finally{clearTimeout(timer)}
 }
 return {requestJson};
}
