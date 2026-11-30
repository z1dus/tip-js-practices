import {getTaskStats} from "./task-service.js";
const PRIORITY_LABELS={low:"Низкий",medium:"Средний",high:"Высокий"};
export function createTaskElement(task){
 const li=document.createElement("li");li.className=`task-card${task.completed?" is-completed":""}`;li.dataset.taskId=String(task.id);
 const heading=document.createElement("h3");heading.className="task-title";heading.textContent=task.title;li.append(heading);
 const status=document.createElement("p");status.className="task-status";status.textContent=task.completed?"Выполнена":"В работе";li.append(status);
 const priority=document.createElement("p");priority.className="task-priority";priority.textContent=PRIORITY_LABELS[task.priority]??task.priority;li.append(priority);
 const actions=document.createElement("div");actions.className="task-actions";
 for(const [action,label] of [["toggle",task.completed?"Вернуть":"Выполнить"],["edit","Изменить"],["delete","Удалить"]]){
  const button=document.createElement("button");button.type="button";button.dataset.action=action;const span=document.createElement("span");span.className="action-label";span.textContent=label;button.append(span);actions.append(button);
 }li.append(actions);return li;
}
export function renderTaskList(listElement,tasks){listElement.replaceChildren(...tasks.map(createTaskElement));}
export function renderSummary(summaryElement,tasks,visibleCount){const s=getTaskStats(tasks);for(const [name,value] of Object.entries({total:s.total,completed:s.completed,pending:s.pending,progress:`${s.progress.toFixed(1)}%`,visible:visibleCount})){const node=summaryElement.querySelector(`[data-stat="${name}"]`);if(node)node.textContent=String(value);}}
export function renderEmptyState(messageElement,total,visibleCount){if(total===0){messageElement.hidden=false;messageElement.textContent="Список задач пуст.";}else if(visibleCount===0){messageElement.hidden=false;messageElement.textContent="Нет задач по выбранному фильтру.";}else{messageElement.hidden=true;messageElement.textContent="";}}
