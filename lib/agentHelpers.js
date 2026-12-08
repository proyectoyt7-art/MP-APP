import { getStorageKey } from './storage';
import { readLocalSession } from './localAccount';

const DEFAULT_CATEGORIES = [
  { id: 'cat_1', name: 'Vivienda', budget: 100000, icon: '🏠', sortOrder: 0, effectType: 'expense' },
  { id: 'cat_2', name: 'Gastos básicos', budget: 100000, icon: '💡', sortOrder: 1, effectType: 'expense' },
  { id: 'cat_3', name: 'Comidas', budget: 100000, icon: '🍽️', sortOrder: 2, effectType: 'expense' },
  { id: 'cat_4', name: 'Transporte', budget: 100000, icon: '🚗', sortOrder: 3, effectType: 'expense' },
  { id: 'cat_5', name: 'Hobbies', budget: 100000, icon: '🎨', sortOrder: 4, effectType: 'expense' },
  { id: 'cat_6', name: 'Gastos personales', budget: 100000, icon: '👤', sortOrder: 5, effectType: 'expense' },
];

const DEFAULT_SUBCATEGORIES = [
  { id: 'sub_1', categoryId: 'cat_1', name: 'Arriendo', sortOrder: 0 },
  { id: 'sub_2', categoryId: 'cat_2', name: 'Luz', sortOrder: 0 },
  { id: 'sub_3', categoryId: 'cat_2', name: 'Agua', sortOrder: 1 },
  { id: 'sub_4', categoryId: 'cat_2', name: 'Gas', sortOrder: 2 },
  { id: 'sub_5', categoryId: 'cat_3', name: 'Mercaderías', sortOrder: 0 },
  { id: 'sub_6', categoryId: 'cat_3', name: 'Frutas y verduras', sortOrder: 1 },
  { id: 'sub_7', categoryId: 'cat_4', name: 'Locomoción', sortOrder: 0 },
  { id: 'sub_8', categoryId: 'cat_5', name: 'Hobby', sortOrder: 0 },
  { id: 'sub_9', categoryId: 'cat_6', name: 'Personal', sortOrder: 0 },
];

const agendaDefaults = { agendaItems: [], goals: [], goalCheckpoints: [] };

function readLocalData(key) {
  if (!readLocalSession()) throw new Error('Sesión local requerida');
  const raw = localStorage.getItem(getStorageKey(key));
  if (raw === null) return {};
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Datos locales inválidos');
  return data;
}

function saveLocalData(key, fields) {
  const existing = readLocalData(key);
  localStorage.setItem(getStorageKey(key), JSON.stringify({ ...existing, ...fields }));
}

export function readAgendaData() {
  return { ...agendaDefaults, ...readLocalData('agenda_data') };
}

export function saveAgendaData(data) {
  saveLocalData('agenda_data', data);
}

export function writeAgendaItem(item) {
  const { agendaItems, itemTypes } = readAgendaData();
  const hasRemovedType = itemTypes?.length
    && ['task', 'appointment'].includes(item.itemType)
    && !itemTypes.some(type => type.id === item.itemType);
  const entry = hasRemovedType
    ? { ...item, itemType: itemTypes.find(type => type.id === 'task')?.id ?? itemTypes[0].id }
    : item;
  saveAgendaData({ agendaItems: [...agendaItems, entry] });
}

export function readFinanzasData() {
  return {
    categories: DEFAULT_CATEGORIES,
    subcategories: DEFAULT_SUBCATEGORIES,
    entries: [],
    incomeSources: [],
    savingsItems: [],
    monthlyNotes: [],
    monthlyAnotaciones: [],
    monthlyAdjustments: [],
    fixedPayments: [],
    ...readLocalData('finanzas_data')
  };
}

export async function updateFinanzasData(update) {
  if (!readLocalSession()) throw new Error('Sesión local requerida');
  const key = getStorageKey('finanzas_data');
  const save = () => {
    if (key !== getStorageKey('finanzas_data')) throw new Error('La cuenta local cambió');
    const previous = readFinanzasData();
    const changes = update(previous);
    const next = { ...previous, ...changes };
    if (Object.keys(changes).length) localStorage.setItem(key, JSON.stringify(next));
    return next;
  };
  // Serialize updates from windows under the same local account when supported.
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(key, save) : save();
}

export function readFinanceAnnotation(data) {
  if (typeof data.financeAnnotation === 'string') return data.financeAnnotation;
  const notes = (data.monthlyAnotaciones ?? [])
    .filter(item => typeof item.note === 'string' && item.note.trim())
    .sort((a, b) => b.year - a.year || b.month - a.month);
  if (notes.length <= 1) return notes[0]?.note ?? '';
  return notes.map(item => `${item.month + 1}/${item.year}\n${item.note}`).join('\n\n');
}

export function withMovementNames(entry, categories, subcategories) {
  return {
    ...entry,
    categoryName: categories.find(category => category.id === entry.categoryId)?.name,
    subcategoryName: subcategories.find(subcategory => subcategory.id === entry.subcategoryId)?.name
  };
}

export function writeFinanzasEntry(entry) {
  return updateFinanzasData(({ entries, categories, subcategories }) => ({
    entries: [...entries, withMovementNames(entry, categories, subcategories)]
  }));
}
