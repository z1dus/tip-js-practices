const priorities=new Set(["low","medium","high"]);
function validId(id){return Number.isSafeInteger(id)&&id>0}
function validTitle(title){return typeof title==="string"&&title.trim().length>0&&title.trim().length<=100}
function err(message){return {ok:false,error:message}}
export function createTask(id,title,priority="medium"){if(!validId(id))return err("Некорректный id");if(!validTitle(title))return err("Название должно содержать от 1 до 100 символов");if(!priorities.has(priority))return err("Некорректный приоритет");return {ok:true,task:{id,title:title.trim(),completed:false,priority}}}
export function findTaskById(tasks,id){return Array.isArray(tasks)?tasks.find(t=>t.id===id):undefined}
export function getPendingTasks(tasks){return Array.isArray(tasks)?tasks.filter(t=>!t.completed):[]}
export function getTaskTitles(tasks){return Array.isArray(tasks)?tasks.map(t=>t.title):[]}
export function getTaskStats(tasks){const total=tasks.length,completed=tasks.filter(t=>t.completed).length,pending=total-completed;return {total,completed,pending,progress:total?completed/total*100:0}}
export function addTask(tasks,id,title,priority="medium"){const result=createTask(id,title,priority);if(!result.ok)return result;if(findTaskById(tasks,id))return err("Задача с таким id уже существует");return {ok:true,tasks:[...tasks,result.task]}}
export function setTaskCompleted(tasks,id,completed){if(!validId(id))return err("Некорректный id");if(typeof completed!=="boolean")return err("completed должен быть boolean");const task=findTaskById(tasks,id);if(!task)return err("Задача не найдена");return {ok:true,tasks:tasks.map(t=>t.id===id?{...t,completed}:t)}}
export function renameTask(tasks,id,title){if(!validId(id))return err("Некорректный id");if(!validTitle(title))return err("Некорректное название");if(!findTaskById(tasks,id))return err("Задача не найдена");return {ok:true,tasks:tasks.map(t=>t.id===id?{...t,title:title.trim()}:t)}}
export function removeTask(tasks,id){if(!validId(id))return err("Некорректный id");if(!findTaskById(tasks,id))return err("Задача не найдена");return {ok:true,tasks:tasks.filter(t=>t.id!==id)}}
export function updateTask(tasks,id,title,priority){if(!validId(id))return err("Некорректный id");if(!findTaskById(tasks,id))return err("Задача не найдена");if(!validTitle(title))return err("Некорректное название");if(!priorities.has(priority))return err("Некорректный приоритет");return {ok:true,tasks:tasks.map(t=>t.id===id?{...t,title:title.trim(),priority}:t)}}
