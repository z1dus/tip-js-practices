import {ApiError} from "./api-client.js";
const ALLOWED_PRIORITIES=new Set(["low","medium","high"]), ALLOWED_FILTERS=new Set(["completed","priority","categoryId","q"]);
function invalidResponse(m){return new ApiError(m,{kind:"invalid-response"});}
function pos(v){return Number.isSafeInteger(v)&&v>0;}
export function isTask(v){return !!v&&typeof v==="object"&&pos(v.id)&&typeof v.title==="string"&&v.title.trim().length>0&&v.title.trim().length<=100&&typeof v.completed==="boolean"&&ALLOWED_PRIORITIES.has(v.priority)&&pos(v.categoryId);}
export function isCategory(v){return !!v&&typeof v==="object"&&pos(v.id)&&typeof v.name==="string"&&v.name.trim().length>0&&v.name.trim().length<=100;}
export function createTaskApi(client){
 if(!client||typeof client.requestJson!=="function")throw new TypeError("client.requestJson required");
 function normalize(filters={}){if(!filters||typeof filters!=="object"||Array.isArray(filters))throw new TypeError("filters invalid");const q={};for(const k of Object.keys(filters))if(!ALLOWED_FILTERS.has(k))throw new TypeError("Unknown filter");if("completed"in filters){if(typeof filters.completed!=="boolean")throw new TypeError("completed invalid");q.completed=filters.completed;}if("priority"in filters){if(!ALLOWED_PRIORITIES.has(filters.priority))throw new TypeError("priority invalid");q.priority=filters.priority;}if("categoryId"in filters){if(!pos(filters.categoryId))throw new TypeError("categoryId invalid");q.categoryId=filters.categoryId;}if("q"in filters){if(typeof filters.q!=="string"||filters.q.trim().length>100)throw new TypeError("q invalid");if(filters.q.trim())q.q=filters.q.trim();}return q;}
 function collection(p){if(!p||!Array.isArray(p.data)||!p.meta||!Number.isSafeInteger(p.meta.total)||p.meta.total!==p.data.length||!p.meta.filters||typeof p.meta.filters!=="object"||!p.data.every(isTask)||new Set(p.data.map(x=>x.id)).size!==p.data.length)throw invalidResponse("Некорректная коллекция задач");return {tasks:p.data,meta:p.meta};}
 function checkTask(p){if(!p||!isTask(p.data))throw invalidResponse("Некорректная задача");return p.data;}
 function checkCategories(p){if(!p||!Array.isArray(p.data)||!p.data.every(isCategory)||new Set(p.data.map(x=>x.id)).size!==p.data.length||!p.meta||p.meta.total!==p.data.length)throw invalidResponse("Некорректные категории");return p.data;}
 return {
  async getTasks(filters={},options){return collection(await client.requestJson("/tasks",{query:normalize(filters),signal:options?.signal}));},
  async getTaskById(id,options){if(!pos(id))throw new TypeError("id invalid");return checkTask(await client.requestJson(`/tasks/${id}`,{signal:options?.signal}));},
  async getCategories(options){return checkCategories(await client.requestJson("/categories",{signal:options?.signal}));},
  async loadInitialData(filters={},options){const [t,c]=await Promise.all([this.getTasks(filters,options),this.getCategories(options)]);return {tasks:t.tasks,categories:c,meta:t.meta};},
  async createTask(draft,options){return checkTask(await client.requestJson("/tasks",{method:"POST",body:draft,signal:options?.signal}));},
  async updateTask(id,changes,options){if(!pos(id))throw new TypeError("id invalid");return checkTask(await client.requestJson(`/tasks/${id}`,{method:"PATCH",body:changes,signal:options?.signal}));},
  async setTaskCompleted(id,value,options){if(typeof value!=="boolean")throw new TypeError("completed invalid");return this.updateTask(id,{completed:value},options);},
  async deleteTask(id,options){if(!pos(id))throw new TypeError("id invalid");const result=await client.requestJson(`/tasks/${id}`,{method:"DELETE",signal:options?.signal});if(result!==null)throw invalidResponse("DELETE должен вернуть 204");return result;},
  async resetDemoData(options){const p=await client.requestJson("/debug/reset",{method:"POST",signal:options?.signal});if(!p||!p.data||p.data.reset!==true)throw invalidResponse("Некорректный сброс");return p.data;}
 };
}
