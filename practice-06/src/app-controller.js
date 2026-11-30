import {ApiError} from "./api-client.js";
import {validateTaskDraft} from "./form-validation.js";
export function messageForError(error){
 if(!(error instanceof ApiError))return "Не удалось выполнить операцию.";
 if(error.kind==="timeout")return "Сервер не ответил вовремя. Попробуйте ещё раз.";
 if(error.kind==="network")return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
 if(error.kind==="invalid-response")return "Сервер вернул ответ неожиданного формата.";
 if(error.kind==="http"&&error.status===404)return "Запись уже отсутствует на сервере. Обновите список.";
 if(error.kind==="http")return error.message||`Сервер вернул ошибку ${error.status}.`;
 return "Не удалось выполнить операцию.";
}
export function createAppController({api,view,validateDraft=validateTaskDraft}={}){
 if(!api||!view||typeof api.loadInitialData!=="function"||typeof api.getTasks!=="function"||typeof view.setListState!=="function")throw new TypeError("api and view required");
 let tasks=[],categories=[],filters={},editingId=null,loadController=null,loadVersion=0,mutating=false,hasCategories=false;
 function display(){view.setTasks(tasks,categories);view.setTotal(tasks.length);}
 async function load(initial=false,nextFilters=filters){
  loadController?.abort();const ctl=new AbortController();loadController=ctl;const version=++loadVersion;filters={...nextFilters};view.setListState("loading");
  try{
   let result;
   if(initial||!hasCategories){result=await api.loadInitialData(filters,{signal:ctl.signal});categories=result.categories;hasCategories=true;view.setCategories(categories);}
   else result=await api.getTasks(filters,{signal:ctl.signal});
   if(ctl.signal.aborted||version!==loadVersion)return;
   tasks=result.tasks;display();view.setListState(tasks.length?"ready":"empty");
  }catch(e){if(ctl.signal.aborted||e?.kind==="aborted"||version!==loadVersion)return;view.setListState("error",messageForError(e));}
 }
 async function start(initialFilters={}){return load(true,initialFilters);}
 async function refresh(){return load(false,filters);}
 async function applyFilters(next){return load(false,next);}
 function cancelEdit(){editingId=null;view.setFormTask(null);view.showFormErrors({});}
 function beginEdit(id){const t=tasks.find(x=>x.id===id);if(!t)return;editingId=id;view.setFormTask(t);view.showFormErrors({});}
 async function mutate(action){
  if(mutating)return;mutating=true;view.setMutationPending(true);
  try{await action();view.notify("Изменения сохранены.","success");await load(false,filters);}
  catch(e){if(e?.kind!=="aborted")view.notify(messageForError(e),"error");}
  finally{mutating=false;view.setMutationPending(false);}
 }
 async function submit(draft){
  if(mutating)return;
  const valid=validateDraft(draft,categories);view.showFormErrors(valid.errors);if(!valid.valid)return;
  const id=editingId;
  await mutate(async()=>{
   if(id!==null)await api.updateTask(id,valid.value);
   else await api.createTask(valid.value);
   editingId=null;view.setFormTask(null);view.showFormErrors({});
  });
 }
 async function toggleTask(id){const t=tasks.find(x=>x.id===id);if(!t)return;await mutate(()=>api.setTaskCompleted(id,!t.completed));}
 async function deleteTask(id){await mutate(async()=>{await api.deleteTask(id);if(editingId===id){editingId=null;view.setFormTask(null);}});}
 async function resetData(){await mutate(async()=>{await api.resetDemoData();editingId=null;view.setFormTask(null);});}
 return {start,applyFilters,refresh,submit,beginEdit,cancelEdit,toggleTask,deleteTask,resetData,destroy(){loadController?.abort();}};
}
