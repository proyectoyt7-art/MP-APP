import { useId } from 'react';
import { Edit3 } from 'lucide-react';

export function FinanceAnnotations({ value, onChange }) {
  const id = useId();

  return (
    <section style={{ padding: '0 1.5rem 3rem' }}>
      <div style={{
        backgroundColor: 'var(--card-bg)', borderRadius: '20px', border: '1px solid var(--border-color)',
        padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
      }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
          <label htmlFor={id} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Edit3 size={18} aria-hidden="true" color="var(--text-muted)" />
            Anotaciones
          </label>
        </h3>
        <textarea
          id={id}
          value={value}
          onChange={event => onChange(event.target.value)}
          placeholder="Escribe recordatorios o notas libres aquí..."
          style={{
            width: '100%', minHeight: '100px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0',
            borderRadius: '12px', padding: '12px', fontSize: '14px', color: 'var(--text-main)',
            resize: 'vertical', fontFamily: 'inherit'
          }}
        />
      </div>
    </section>
  );
}
