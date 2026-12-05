import { useState } from 'react';
import { ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatShoppingAmount } from '@/lib/shoppingList';
import { ConfirmModal } from '../layout/ConfirmModal';
import { shoppingButton, shoppingField, shoppingPrimary } from './AgendaShoppingListView';

const card = { background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '14px', display: 'grid', gap: '8px' };
const actions = { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' };
const icon = { ...shoppingButton, display: 'flex', padding: '6px' };

export function AgendaShoppingSettingsView({ categories, onChange, onBack }) {
  const [categoryDraft, setCategoryDraft] = useState(null);
  const [templateDraft, setTemplateDraft] = useState(null);
  const [removeTemplate, setRemoveTemplate] = useState(null);
  const [removeCategory, setRemoveCategory] = useState(null);

  function saveCategory(event) {
    event.preventDefault();
    const reference = Number(categoryDraft.reference);
    if (!categoryDraft.name.trim() || !Number.isSafeInteger(reference) || reference < 0) return;
    onChange({ type: 'save-category', id: categoryDraft.id ?? crypto.randomUUID(), name: categoryDraft.name, reference });
    setCategoryDraft(null);
  }

  function saveTemplate(event) {
    event.preventDefault();
    if (!templateDraft.name.trim()) return;
    onChange({ ...templateDraft, type: 'save-template', id: templateDraft.id ?? crypto.randomUUID() });
    setTemplateDraft(null);
  }

  return (
    <section className="fade-in" style={{ maxWidth: '640px', marginInline: 'auto', padding: '1.5rem', display: 'grid', gap: '12px' }}>
      <header style={actions}>
        <button type="button" aria-label="Volver a Listas" onClick={onBack} style={icon}><ChevronLeft size={20} aria-hidden="true" /></button>
        <h1 style={{ fontSize: '20px' }}>Configuración de Listas</h1>
      </header>
      {!categoryDraft && (
        <button type="button" style={{ ...shoppingPrimary, ...actions, justifySelf: 'start' }}
          onClick={() => setCategoryDraft({ name: '', reference: '' })}><Plus size={16} aria-hidden="true" /> Añadir categoría</button>
      )}
      {categoryDraft && (
        <form onSubmit={saveCategory} style={card}>
          <h2 style={{ fontSize: '16px' }}>{categoryDraft.id ? 'Editar categoría' : 'Nueva categoría'}</h2>
          <label>Nombre
            <input required autoFocus maxLength={60} value={categoryDraft.name} placeholder="Ej. Frutas"
              onChange={event => setCategoryDraft({ ...categoryDraft, name: event.target.value })} style={shoppingField} />
          </label>
          <label>Monto referencial (opcional)
            <input type="number" min="0" step="1" value={categoryDraft.reference} placeholder="Ej. 10000"
              onChange={event => setCategoryDraft({ ...categoryDraft, reference: event.target.value })} style={shoppingField} />
          </label>
          <div style={{ ...actions, justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setCategoryDraft(null)} style={shoppingButton}>Cancelar</button>
            <button type="submit" style={shoppingPrimary}>Guardar categoría</button>
          </div>
        </form>
      )}
      {categories.map(category => (
        <section key={category.id} style={card}>
          <div style={{ ...actions, flexWrap: 'nowrap', justifyContent: 'space-between' }}>
            <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <h2 style={{ fontSize: '16px' }}>{category.name}</h2>
              {category.reference > 0 && <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Ref. {formatShoppingAmount(category.reference)}</p>}
            </div>
            <div style={{ ...actions, flexWrap: 'nowrap' }}>
              <button type="button" aria-label={`Editar categoría ${category.name}`} style={icon}
                onClick={() => setCategoryDraft({ id: category.id, name: category.name, reference: category.reference || '' })}>
                <Pencil size={15} aria-hidden="true" />
              </button>
              <button type="button" aria-label={`Eliminar categoría ${category.name}`} style={icon}
                onClick={() => setRemoveCategory(category)}>
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
          <h3 style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Productos</h3>
          {category.templates.map(template => (
            <div key={template.id} style={{ ...actions, flexWrap: 'nowrap', justifyContent: 'space-between' }}>
              <span style={{ overflowWrap: 'anywhere', fontSize: '14px' }}>{template.name}</span>
              <div style={{ ...actions, flexWrap: 'nowrap' }}>
                <button type="button" aria-label={`Editar producto preparado ${template.name}`} style={icon}
                  onClick={() => setTemplateDraft({ ...template, categoryId: category.id })}><Pencil size={14} aria-hidden="true" /></button>
                <button type="button" aria-label={`Quitar producto preparado ${template.name}`} style={icon}
                  onClick={() => setRemoveTemplate({ ...template, categoryId: category.id })}><Trash2 size={14} aria-hidden="true" /></button>
              </div>
            </div>
          ))}
          {templateDraft?.categoryId === category.id ? (
            <form onSubmit={saveTemplate} style={actions}>
              <input required autoFocus aria-label="Nombre del producto" placeholder="Ej. Manzanas" maxLength={80}
                value={templateDraft.name} onChange={event => setTemplateDraft({ ...templateDraft, name: event.target.value })}
                style={{ ...shoppingField, flex: '1 1 120px' }} />
              <button type="button" style={shoppingButton} onClick={() => setTemplateDraft(null)}>Cancelar</button>
              <button type="submit" style={shoppingPrimary}>Guardar producto</button>
            </form>
          ) : (
            <button type="button" style={{ ...shoppingButton, justifySelf: 'start' }}
              aria-label={`Añadir producto en ${category.name}`}
              onClick={() => setTemplateDraft({ categoryId: category.id, name: '' })}>+ Producto</button>
          )}
        </section>
      ))}
      <ConfirmModal isOpen={Boolean(removeCategory)} title={`¿Eliminar ${removeCategory?.name}?`}
        message="Se eliminarán esta categoría, sus productos guardados y activos, y el gasto acumulado de esa categoría."
        confirmText="Eliminar" cancelText="Cancelar" onCancel={() => setRemoveCategory(null)}
        onConfirm={() => {
          if (categoryDraft?.id === removeCategory.id) setCategoryDraft(null);
          if (templateDraft?.categoryId === removeCategory.id) setTemplateDraft(null);
          onChange({ type: 'remove-category', categoryId: removeCategory.id });
          setRemoveCategory(null);
        }} />
      <ConfirmModal isOpen={Boolean(removeTemplate)} title="¿Quitar producto preparado?"
        message="El producto dejará de aparecer como opción al agregar. Si ya está en la lista activa, seguirá ahí."
        confirmText="Quitar" cancelText="Cancelar" onCancel={() => setRemoveTemplate(null)}
        onConfirm={() => {
          onChange({ ...removeTemplate, type: 'remove-template' });
          if (templateDraft?.id === removeTemplate.id) setTemplateDraft(null);
          setRemoveTemplate(null);
        }} />
    </section>
  );
}
