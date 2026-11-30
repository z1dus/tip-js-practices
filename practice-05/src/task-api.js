import { ApiError } from "./api-client.js";
const ALLOWED_PRIORITIES=new Set(["low","medium","high"]);
const ALLOWED_FILTERS=new Set(["completed","priority","categoryId","q"]);
function invalidResponse(message){return new ApiError(message,{kind:"invalid-response"});}
function isPositiveSafeInteger(v){return Number.isSafeInteger(v)&&v>0;}
function isTask(v){return !!v&&typeof v==="object"&&isPositiveSafeInteger(v.id)&&typeof v.title==="string"&&v.title.trim().length>=1&&v.title.trim().length<=100&&typeof v.completed==="boolean"&&ALLOWED_PRIORITIES.has(v.priority)&&isPositiveSafeInteger(v.categoryId);}
function isCategory(v){return !!v&&typeof v==="object"&&isPositiveSafeInteger(v.id)&&typeof v.name==="string"&&v.name.trim().length>=1&&v.name.trim().length<=100;}
export function createTaskApi(client){
 if(!client||typeof client.requestJson!=="function") throw new TypeError("client.requestJson required");
 function normalizeFilters(filters={}){
  if(!filters||typeof filters!=="object"||Array.isArray(filters))throw new TypeError("filters must be object");
  for(const key of Object.keys(filters))if(!ALLOWED_FILTERS.has(key))throw new TypeError(`Unknown filter: ${key}`);
  const q={};
  if("completed" in filters){if(typeof filters.completed!=="boolean")throw new TypeError("completed must boolean");q.completed=filters.completed;}
  if("priority" in filters){if(!ALLOWED_PRIORITIES.has(filters.priority))throw new TypeError("priority invalid");q.priority=filters.priority;}
  if("categoryId" in filters){if(!isPositiveSafeInteger(filters.categoryId))throw new TypeError("categoryId invalid");q.categoryId=filters.categoryId;}
  if("q" in filters){if(typeof filters.q!=="string"||filters.q.trim().length>100)throw new TypeError("q invalid");if(filters.q.trim())q.q=filters.q.trim();}
  return q;
 }
 function validateTaskCollection(payload){
  if(!payload||!Array.isArray(payload.data)||!payload.meta||!Number.isSafeInteger(payload.meta.total)||payload.meta.total!==payload.data.length||!payload.meta.filters||typeof payload.meta.filters!=="object")throw invalidResponse("Некорректная коллекция задач");
  if(!payload.data.every(isTask)||new Set(payload.data.map(t=>t.id)).size!==payload.data.length)throw invalidResponse("Некорректные задачи");
  return {tasks:payload.data,meta:payload.meta};
 }
 return {
  async getTasks(filters={}){const query=normalizeFilters(filters);return validateTaskCollection(await client.requestJson("/tasks",{query}));},
  async getTaskById(id){if(!isPositiveSafeInteger(id))throw new TypeError("id invalid");const p=await client.requestJson(`/tasks/${id}`);if(!p||!isTask(p.data))throw invalidResponse("Некорректная задача");return p.data;},
  async getCategories(){const p=await client.requestJson("/categories");if(!p||!Array.isArray(p.data)||!p.data.every(isCategory)||new Set(p.data.map(c=>c.id)).size!==p.data.length||!p.meta||p.meta.total!==p.data.length)throw invalidResponse("Некорректные категории");return p.data;},
  async loadInitialData(filters={}){const [taskResult,categories]=await Promise.all([this.getTasks(filters),this.getCategories()]);return {tasks:taskResult.tasks,categories,meta:taskResult.meta};}
 };
}
