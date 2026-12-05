import { useState } from 'react';
import { Check, ChevronLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmModal } from '../layout/ConfirmModal';
import { agendaItemTypeStyle, agendaTypeColors } from './agendaItemTypes';

const emptyType = { name: '', emoji: '', color: '#2563eb' };
const emojiOptions = ['✅', '🩺', '👥', '🔔', '🛒', '📦', '📚', '📞', '💼', '🏠', '🚗', '⭐'];

export function AgendaTypesSettingsView({ types, items, onSave, onDelete, onBack }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(null);
  const replacement = types.find(type => type.id === 'task' && type.id !== deleting?.id)
    ?? types.find(type => type.id !== deleting?.id);
  const hasItems = deleting && items.some(item => (item.itemType || 'task') === deleting.id);

  function startEditing(type = emptyType) {
    setError('');
    setDraft({ ...type });
  }

  function save(event) {
    event.preventDefault();
    const name = draft.name.trim();
    const emoji = draft.emoji.trim();
    if (!name || !emoji) {
      setError('Escribe un nombre y elige un símbolo.');
      return;
    }
    if (types.some(type => type.id !== draft.id && type.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))) {
      setError('Ya existe un tipo con ese nombre.');
      return;
    }
    onSave({ ...draft, id: draft.id ?? crypto.randomUUID(), name, emoji });
    setDraft(null);
  }

  return (
    <div className="fade-in" style={{ maxWidth: '640px', marginInline: 'auto', padding: '1.5rem' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem' }}>
        <button type="button" aria-label="Volver a Agenda" onClick={onBack} style={iconButton}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 600 }}>Tipos de pendientes</h1>
      </header>
      {draft ? (
        <form onSubmit={save} style={{ ...card, display: 'grid', gap: '12px', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600 }}>{draft.id ? 'Editar tipo' : 'Nuevo tipo'}</h2>
          <label>Nombre
            <input value={draft.name} maxLength={36} onChange={event => setDraft({ ...draft, name: event.target.value })} style={fieldStyle} autoFocus />
          </label>
          <label>Emoji o símbolo
            <input value={draft.emoji} maxLength={24} onChange={event => setDraft({ ...draft, emoji: event.target.value })} style={fieldStyle} />
          </label>
          <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
            {emojiOptions.map(emoji => (
              <button key={emoji} type="button" aria-label={`Elegir ${emoji}`} aria-pressed={draft.emoji === emoji}
                style={{ ...button, padding: '5px 8px', ...(draft.emoji === emoji ? agendaItemTypeStyle(draft, true) : {}) }}
                onClick={() => setDraft({ ...draft, emoji })}>{emoji}</button>
            ))}
          </div>
          <fieldset style={{ border: 0 }}>
            <legend style={{ marginBottom: '6px' }}>Color</legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {agendaTypeColors.map(color => (
                <button key={color.value} type="button" aria-label={color.name} title={color.name}
                  aria-pressed={draft.color === color.value}
                  onClick={() => setDraft({ ...draft, color: color.value })}
                  style={{
                    width: '34px', height: '34px', borderRadius: '50%', border: '1px solid var(--border-color)',
                    backgroundColor: color.value, color: color.name === 'Amarillo' ? '#292524' : 'white',
                    display: 'grid', placeItems: 'center', cursor: 'pointer'
                  }}>
                  {draft.color === color.value && <Check size={19} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => setDraft(null)} style={button}>Cancelar</button>
            <button type="submit" style={{ ...button, backgroundColor: '#15803d', borderColor: '#15803d', color: 'white' }}>Guardar tipo</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => startEditing()} style={{ ...button, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
          <Plus size={17} aria-hidden="true" /> Añadir tipo
        </button>
      )}
      <ul style={{ listStyle: 'none', display: 'grid', gap: '8px' }}>
        {types.map(type => (
          <li key={type.id} style={{ ...card, ...agendaItemTypeStyle(type), display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ overflowWrap: 'anywhere' }}>{type.emoji} {type.name}</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button type="button" aria-label={`Editar tipo ${type.name}`} onClick={() => startEditing(type)} style={iconButton}>
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button type="button" aria-label={`Eliminar tipo ${type.name}`} disabled={types.length < 2}
                title={types.length < 2 ? 'Conserva al menos un tipo' : undefined}
                onClick={() => setDeleting(type)} style={{ ...iconButton, color: '#b91c1c', opacity: types.length < 2 ? 0.4 : 1 }}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmModal
        isOpen={Boolean(deleting)}
        title={`¿Eliminar ${deleting?.name}?`}
        message={hasItems
          ? `Sus pendientes pasarán al tipo «${replacement?.name}». Conservarán sus datos y su prioridad.`
          : 'El tipo dejará de aparecer al crear o editar pendientes.'}
        confirmText="Eliminar"
        cancelText="Cancelar"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting || !replacement) return;
          onDelete(deleting.id, replacement.id);
          if (draft?.id === deleting.id) setDraft(null);
          setDeleting(null);
        }}
      />
    </div>
  );
}

const card = { padding: '12px', border: '1px solid var(--border-color)', borderRadius: '12px', backgroundColor: 'var(--card-bg)' };
const button = { ...card, padding: '8px 12px', color: 'var(--text-main)', font: 'inherit', cursor: 'pointer' };
const iconButton = { display: 'flex', flexShrink: 0, padding: '6px', background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' };
const fieldStyle = { ...card, display: 'block', marginTop: '4px', width: '100%', color: 'var(--text-main)', font: 'inherit' };
