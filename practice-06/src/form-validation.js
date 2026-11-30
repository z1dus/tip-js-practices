const ALLOWED_PRIORITIES=new Set(["low","medium","high"]);
export function validateTaskDraft(draft,categories){
 const errors={}, value={};
 const title=typeof draft?.title==="string"?draft.title.trim():"";
 if(!title||title.length>100)errors.title="Введите название от 1 до 100 символов.";else value.title=title;
 if(!ALLOWED_PRIORITIES.has(draft?.priority))errors.priority="Выберите допустимый приоритет.";else value.priority=draft.priority;
 const categoryId=Number(draft?.categoryId);
 if(!Number.isSafeInteger(categoryId)||categoryId<=0||!categories.some(c=>c.id===categoryId))errors.categoryId="Выберите существующую категорию.";else value.categoryId=categoryId;
 return Object.keys(errors).length?{valid:false,value:null,errors}:{valid:true,value,errors};
}
