import { useId, useRef, useState } from 'react';
import { Check, ListPlus, Plus, RotateCcw, ShoppingBasket, X } from 'lucide-react';
import { ConfirmModal } from '../layout/ConfirmModal';
import { formatShoppingAmount } from '@/lib/shoppingList';

const card = { background: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '14px' };
export const shoppingButton = { padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '10px', background: 'var(--card-bg)', color: 'var(--text-main)', font: 'inherit', cursor: 'pointer' };
export const shoppingPrimary = { ...shoppingButton, background: '#15803d', borderColor: '#15803d', color: 'white' };
export const shoppingField = { ...shoppingButton, width: '100%', minWidth: 0, cursor: 'text' };

export function AgendaShoppingListView({ list, onChange, onSettings }) {
  const [product, setProduct] = useState(null);
  const [expense, setExpense] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const reuseDialog = useRef(null);
  const reuseTitle = useId();
  const total = Object.values(list.totals).reduce((sum, amount) => sum + amount, 0);
  const selectedCategory = list.categories.find(item => item.id === product?.categoryId);
  const preparedCategories = list.categories.filter(category => category.templates.length > 0);
  const hasActivePurchase = list.products.length > 0 || total > 0;

  function addProduct(event) {
    event.preventDefault();
    if (!product?.name.trim() || !selectedCategory) return;
    onChange({ type: 'add-product', id: crypto.randomUUID(), ...product });
    setProduct(null);
  }

  function addExpense(event) {
    event.preventDefault();
    const amount = Number(expense.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    onChange({ type: 'add-expense', categoryId: expense.categoryId, amount });
    setExpense(null);
  }

  return (
    <section aria-label="Lista de compras" style={{ maxWidth: '640px', marginInline: 'auto', padding: '1rem 1.5rem 0', display: 'grid', gap: '12px' }}>
      {list.categories.length === 0 && (
        <div style={{ ...card, textAlign: 'center', padding: '24px' }}>
          <ShoppingBasket size={26} aria-hidden="true" color="var(--text-muted)" />
          <p style={{ margin: '8px 0', fontSize: '14px' }}>Crea una categoría para empezar tu lista.</p>
          <button type="button" onClick={onSettings} style={shoppingButton}>Configurar categorías</button>
        </div>
      )}
      {list.categories.map(category => {
        const spent = list.totals[category.id] ?? 0;
        const products = list.products.filter(item => item.categoryId === category.id);
        const remaining = category.reference - spent;
        const isEnteringExpense = expense?.categoryId === category.id;
        return (
          <section key={category.id} style={card}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px' }}>
              <h2 style={{ fontSize: '16px', overflowWrap: 'anywhere' }}>{category.name}</h2>
              <strong style={{ fontSize: '16px', flexShrink: 0 }}>{formatShoppingAmount(spent)}</strong>
            </div>
            {category.reference > 0 && (
              <div style={{ marginTop: '7px' }}>
                <div style={{ height: '5px', borderRadius: '4px', background: '#edf2ef', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min(100, spent / category.reference * 100)}%`, background: remaining < 0 ? '#b45309' : '#22c55e' }} />
                </div>
                <p style={{ marginTop: '4px', fontSize: '12px', color: remaining < 0 ? '#92400e' : 'var(--text-muted)' }}>
                  Ref. {formatShoppingAmount(category.reference)} · {remaining < 0 ? 'Excedido' : 'Restante'} {formatShoppingAmount(Math.abs(remaining))}
                </p>
              </div>
            )}
            {products.length > 0 && (
              <ul style={{ listStyle: 'none', marginTop: '8px' }}>
                {products.map(item => (
                  <li key={item.id}>
                    <label style={{ display: 'flex', gap: '8px', alignItems: 'center', padding: '7px 0', cursor: 'pointer', fontSize: '14px' }}>
                      <input type="checkbox" checked={item.checked} onChange={() => onChange({ type: 'toggle-product', id: item.id })}
                        style={{ accentColor: '#15803d', width: '16px', height: '16px', flexShrink: 0 }} />
                      <span style={{ textDecoration: item.checked ? 'line-through' : 'none', overflowWrap: 'anywhere' }}>{item.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {isEnteringExpense ? (
              <form onSubmit={addExpense} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                <input type="number" min="1" step="1" required autoFocus aria-label={`Monto para ${category.name}`} placeholder="Monto en pesos"
                  value={expense.amount} onChange={event => setExpense({ ...expense, amount: event.target.value })}
                  style={{ ...shoppingField, flex: '1 1 100px' }} />
                <button type="button" onClick={() => setExpense(null)} style={shoppingButton}>Cancelar</button>
                <button type="submit" style={shoppingPrimary}>Sumar</button>
              </form>
            ) : (
              <button type="button" onClick={() => setExpense({ categoryId: category.id, amount: '' })}
                aria-label={`Agregar gasto a ${category.name}`}
                style={{ ...shoppingButton, display: 'block', margin: '10px auto 0', fontSize: '13px', background: '#eaf6ee', borderColor: '#d3ead9', color: '#24623a' }}>+ Gasto</button>
            )}
          </section>
        );
      })}
      {product && (
        <form onSubmit={addProduct} style={{ ...card, display: 'grid', gap: '8px' }}>
          <h2 style={{ fontSize: '16px' }}>Agregar producto</h2>
          <input required autoFocus maxLength={80} aria-label="Nombre del producto" placeholder="Ej. Arroz" value={product.name}
            onChange={event => setProduct({ ...product, name: event.target.value })} style={shoppingField} />
          <label style={{ fontSize: '14px' }}>Categoría
            <select required value={product.categoryId} onChange={event => setProduct({ ...product, categoryId: event.target.value })}
              style={{ ...shoppingField, display: 'block', marginTop: '4px' }}>
              {list.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setProduct(null)} style={shoppingButton}>Cerrar</button>
            <button type="submit" style={shoppingPrimary}>Agregar</button>
          </div>
        </form>
      )}
      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Total gastado</p>
        <p style={{ fontSize: '28px', fontWeight: 750, color: 'var(--text-main)' }} aria-live="polite">{formatShoppingAmount(total)}</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', justifyItems: 'center', marginTop: '4px' }}>
        <button type="button" aria-label="Reiniciar lista" title="Reiniciar lista" disabled={!hasActivePurchase}
          style={{ ...footerButton, opacity: hasActivePurchase ? 1 : 0.45 }}
          onClick={() => setConfirmReset(true)}><RotateCcw size={19} aria-hidden="true" /></button>
        <button type="button" aria-label="Agregar producto" title="Agregar producto" disabled={!list.categories.length}
          onClick={() => setProduct(current => current ?? { name: '', categoryId: list.categories[0].id })}
          style={{ ...footerButton, ...shoppingPrimary, display: 'grid', width: '54px', height: '54px', padding: 0, borderRadius: '16px', opacity: list.categories.length ? 1 : 0.45 }}>
          <Plus size={26} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Reutilizar productos" title="Reutilizar productos" aria-haspopup="dialog"
          style={footerButton} onClick={() => reuseDialog.current.showModal()}><ListPlus size={21} aria-hidden="true" /></button>
      </div>
      <dialog ref={reuseDialog} aria-labelledby={reuseTitle} style={{
        ...card, width: 'calc(100% - 3rem)', maxWidth: '440px', maxHeight: '75vh',
        margin: 'auto', color: 'var(--text-main)'
      }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h2 id={reuseTitle} style={{ fontSize: '17px' }}>Reutilizar productos</h2>
          <button type="button" aria-label="Cerrar productos guardados" onClick={() => reuseDialog.current.close()} style={footerButton}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {preparedCategories.length === 0 && (
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Agrega productos desde Configuración para reutilizarlos aquí.</p>
        )}
        {preparedCategories.map(category => (
          <section key={category.id} style={{ marginTop: '10px' }}>
            <h3 style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>{category.name}</h3>
            <ul style={{ listStyle: 'none', display: 'grid', gap: '4px' }}>
              {category.templates.map(template => {
                const added = list.products.some(item => item.templateId === template.id);
                return (
                  <li key={template.id}>
                    <button type="button" disabled={added}
                      onClick={() => onChange({ type: 'add-product', id: crypto.randomUUID(), categoryId: category.id, templateId: template.id })}
                      style={{ ...shoppingButton, width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', textAlign: 'left', background: added ? '#eaf6ee' : 'var(--card-bg)' }}>
                      {template.name}
                      {added ? <Check size={16} aria-label="Agregado" /> : <Plus size={16} aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </dialog>
      <ConfirmModal isOpen={confirmReset} title="¿Reiniciar lista?"
        message="Se vaciará la lista activa y el gasto quedará en cero. Las categorías, referencias y productos preparados se conservarán."
        confirmText="Reiniciar" cancelText="Cancelar"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onChange({ type: 'reset' });
          setProduct(null);
          setExpense(null);
          setConfirmReset(false);
        }} />
    </section>
  );
}

const footerButton = {
  ...shoppingButton, width: '40px', height: '40px', padding: 0, borderRadius: '12px',
  background: '#f0f4f1', color: '#52645a', display: 'grid', placeItems: 'center'
};
