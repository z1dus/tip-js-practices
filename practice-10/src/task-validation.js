import { ApiError } from './errors.js';
// Добавить импорт ApiError. categoryIds — Set существующих id категорий.
// Возвращает НОВЫЙ объект только с нормализованными разрешёнными полями.
// partial=false: title, priority, categoryId обязательны; completed/id запрещены.
// partial=true: хотя бы одно из title, priority, categoryId, completed; id запрещён.
// Ошибка: ApiError(400, 'VALIDATION_ERROR', сообщение, details).
// Для неизвестных имён безопасно использовать Object.create(null) в details.
export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const fail = details => { throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте поля задачи.', details); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail({ body: 'Ожидается JSON-объект.' });
  const allowed = new Set(['title', 'priority', 'categoryId', 'completed']);
  const details = Object.create(null);
  for (const key of Object.keys(value)) if (!allowed.has(key) || key === 'id') details[key] = 'Поле не разрешено.';
  const required = partial ? [] : ['title', 'priority', 'categoryId'];
  for (const key of required) if (!Object.hasOwn(value, key)) details[key] = 'Обязательное поле.';
  if (partial && !['title','priority','categoryId','completed'].some(k => Object.hasOwn(value,k))) details.body = 'Нужно передать хотя бы одно поле.';
  if (Object.hasOwn(value,'title') && (typeof value.title !== 'string' || value.title.trim().length < 1 || value.title.trim().length > 120)) details.title = 'Название должно содержать от 1 до 120 символов.';
  if (Object.hasOwn(value,'priority') && !['low','medium','high'].includes(value.priority)) details.priority = 'Допустимы low, medium, high.';
  if (Object.hasOwn(value,'categoryId') && (!Number.isInteger(value.categoryId) || !categoryIds?.has(value.categoryId))) details.categoryId = 'Укажите существующую категорию.';
  if (Object.hasOwn(value,'completed') && typeof value.completed !== 'boolean') details.completed = 'Ожидается boolean.';
  if (Object.keys(details).length) fail(details);
  const result = {};
  for (const key of ['title','priority','categoryId','completed']) if (Object.hasOwn(value,key)) result[key] = key === 'title' ? value[key].trim() : value[key];
  return result;
}
