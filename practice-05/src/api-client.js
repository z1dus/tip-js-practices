export class ApiError extends Error {
  constructor(message, { kind, status=null, code=null, details=null, url=null, cause }={}) {
    super(message, cause === undefined ? undefined : { cause });
    this.name="ApiError"; this.kind=kind; this.status=status; this.code=code; this.details=details; this.url=url;
  }
}
export function buildUrl(baseUrl,path,query={}) {
  const base=String(baseUrl).replace(/\/+$/,"");
  const p=String(path).replace(/^\/+/,"");
  const url=new URL(`${base}/${p}`);
  for (const [k,v] of Object.entries(query ?? {})) if(v!==undefined&&v!==null&&v!=="") url.searchParams.set(k,String(v));
  return url.href;
}
export function createApiClient({baseUrl,fetchFn=globalThis.fetch,timeoutMs=2000}={}) {
  let base;
  try { base=new URL(baseUrl); } catch { throw new TypeError("Некорректный baseUrl"); }
  if(!["http:","https:"].includes(base.protocol)||base.search||base.hash||!baseUrl) throw new TypeError("Некорректный baseUrl");
  if(typeof fetchFn!=="function"||!Number.isInteger(timeoutMs)||timeoutMs<=0) throw new TypeError("Некорректная конфигурация клиента");
  const normalized=base.href.replace(/\/+$/,"");
  async function requestJson(path,{query={},signal,timeoutMs:limit=timeoutMs}={}) {
    if(!Number.isInteger(limit)||limit<=0) throw new TypeError("timeoutMs должен быть положительным целым");
    const url=buildUrl(normalized,path,query);
    const timeoutController=new AbortController();
    const timer=setTimeout(()=>timeoutController.abort(new DOMException("Timeout","TimeoutError")),limit);
    const combined=signal?AbortSignal.any([signal,timeoutController.signal]):timeoutController.signal;
    try {
      let response;
      try { response=await fetchFn(url,{method:"GET",headers:{Accept:"application/json"},signal:combined}); }
      catch(error) {
        if(signal?.aborted) throw new ApiError("Запрос отменён",{kind:"aborted",url,cause:error});
        if(timeoutController.signal.aborted) throw new ApiError("Превышено время ожидания",{kind:"timeout",url,cause:error});
        throw new ApiError("Сетевая ошибка",{kind:"network",url,cause:error});
      }
      if(!(response instanceof Response)) throw new ApiError("Fetch вернул не Response",{kind:"invalid-response",url});
      if(!response.ok) {
        let payload=null; try { if(response.headers.get("content-type")?.includes("json")) payload=await response.json(); } catch {}
        const e=payload?.error ?? {};
        throw new ApiError(e.message ?? `HTTP ${response.status}`,{kind:"http",status:response.status,code:e.code??null,details:e.details??null,url});
      }
      if(response.status===204) return null;
      if(!response.headers.get("content-type")?.toLowerCase().includes("application/json")) throw new ApiError("Ожидался JSON",{kind:"invalid-response",url});
      try { return await response.json(); } catch(error) { throw new ApiError("Некорректный JSON",{kind:"invalid-response",url,cause:error}); }
    } catch(error) {
      if(error instanceof ApiError) throw error;
      if(signal?.aborted) throw new ApiError("Запрос отменён",{kind:"aborted",url,cause:error});
      if(timeoutController.signal.aborted) throw new ApiError("Превышено время ожидания",{kind:"timeout",url,cause:error});
      throw new ApiError("Сетевая ошибка",{kind:"network",url,cause:error});
    } finally { clearTimeout(timer); }
  }
  return {requestJson};
}
