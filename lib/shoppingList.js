export const emptyShoppingList = { categories: [], products: [], totals: {} };

export const formatShoppingAmount = new Intl.NumberFormat('es-CL', {
  style: 'currency', currency: 'CLP'
}).format;

export function updateShoppingList(list, action) {
  const category = list.categories.find(item => item.id === action.categoryId);
  switch (action.type) {
    case 'save-category': {
      const { id, name, reference } = action;
      if (!name.trim() || !Number.isSafeInteger(reference) || reference < 0) return list;
      const exists = list.categories.some(item => item.id === id);
      const fields = { id, name: name.trim(), reference };
      return { ...list, categories: exists
        ? list.categories.map(item => item.id === id ? { ...item, ...fields } : item)
        : [...list.categories, { ...fields, templates: [] }] };
    }
    case 'remove-category': {
      if (!category) return list;
      const totals = { ...list.totals };
      delete totals[category.id];
      return {
        categories: list.categories.filter(item => item.id !== category.id),
        products: list.products.filter(item => item.categoryId !== category.id),
        totals
      };
    }
    case 'save-template': {
      if (!category || !action.name.trim()) return list;
      const template = { id: action.id, name: action.name.trim() };
      const templates = category.templates.some(item => item.id === template.id)
        ? category.templates.map(item => item.id === template.id ? template : item)
        : [...category.templates, template];
      return { ...list, categories: list.categories.map(item => item.id === category.id ? { ...item, templates } : item) };
    }
    case 'remove-template':
      if (!category) return list;
      return { ...list, categories: list.categories.map(item => item.id === category.id
        ? { ...item, templates: item.templates.filter(template => template.id !== action.id) } : item) };
    case 'add-product': {
      if (!category) return list;
      const template = category.templates.find(item => item.id === action.templateId);
      const name = action.templateId ? template?.name : action.name?.trim();
      if (!name || (template && list.products.some(item => item.templateId === template.id))) return list;
      return { ...list, products: [...list.products, {
        id: action.id, categoryId: category.id, templateId: template?.id ?? null, name, checked: false
      }] };
    }
    case 'toggle-product':
      return { ...list, products: list.products.map(item => item.id === action.id ? { ...item, checked: !item.checked } : item) };
    case 'add-expense': {
      if (!category || !Number.isSafeInteger(action.amount) || action.amount <= 0) return list;
      const categoryTotal = (list.totals[category.id] ?? 0) + action.amount;
      return { ...list, totals: { ...list.totals, [category.id]: categoryTotal } };
    }
    case 'reset':
      return { ...list, products: [], totals: {} };
    default:
      return list;
  }
}
