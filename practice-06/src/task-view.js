const LABELS={low:"Низкий",medium:"Средний",high:"Высокий"};
export function createTaskElement(task,category){
 const li=document.createElement("li");li.className="task-card";li.dataset.taskId=String(task.id);
 const title=document.createElement("h3");title.textContent=task.title;li.append(title);
 const meta=document.createElement("p");meta.textContent=`${category?.name??"Без категории"} · ${LABELS[task.priority]??task.priority} · ${task.completed?"Выполнена":"В работе"}`;li.append(meta);
 const actions=document.createElement("div");actions.className="task-actions";
 for(const [action,label] of [["toggle",task.completed?"Вернуть":"Выполнить"],["edit","Редактировать"],["delete","Удалить"]]){
  const button=document.createElement("button");button.type="button";button.dataset.action=action;button.textContent=label;actions.append(button);
 }
 li.append(actions);return li;
}
export function renderTaskList(list,tasks,categories){
 const map=new Map(categories.map(c=>[c.id,c]));list.replaceChildren(...tasks.map(t=>createTaskElement(t,map.get(t.categoryId))));
}
