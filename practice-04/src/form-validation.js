const ALLOWED_PRIORITIES=new Set(["low","medium","high"]);
export function validateTaskDraft(draft,tasks,editingId=null){
 const errors={},idRaw=draft?.id;
 let id;
 if(editingId!==null){id=editingId;if(!Number.isSafeInteger(id)||id<=0||!tasks.some(t=>t.id===id))errors.id="Задача для редактирования не найдена.";}
 else {id=Number(idRaw);if(!Number.isSafeInteger(id)||id<=0||String(idRaw).trim()===""||!Number.isSafeInteger(id))errors.id="ID должен быть положительным целым числом.";else if(tasks.some(t=>t.id===id))errors.id="Задача с таким ID уже существует.";}
 const title=typeof draft?.title==="string"?draft.title.trim():"";if(!title||title.length>100)errors.title="Название должно содержать от 1 до 100 символов.";
 const priority=draft?.priority;if(!ALLOWED_PRIORITIES.has(priority))errors.priority="Выберите допустимый приоритет.";
 if(Object.keys(errors).length)return {ok:false,errors};
 return {ok:true,value:{id,title,priority}};
}
