import { ChevronLeft } from 'lucide-react';

const timeFormat = new Intl.DateTimeFormat('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function timestamp(entry) {
  return Date.parse(entry.createdAt || entry.created_at) || 0;
}

export function FinanzasMovementsView({ entries, categories, subcategories, currentMonth, formatCLP, onBack }) {
  const monthEntries = entries
    .filter(entry => /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(entry.date) && entry.date.slice(0, 7) === currentMonth)
    .sort((a, b) => b.date.localeCompare(a.date) || timestamp(b) - timestamp(a));
  const days = new Map();
  for (const entry of monthEntries) {
    if (!days.has(entry.date)) days.set(entry.date, []);
    days.get(entry.date).push(entry);
  }
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));
  const subcategoryNames = new Map(subcategories.map(subcategory => [subcategory.id, subcategory.name]));

  return (
    <section className="fade-in" style={{ maxWidth: '640px', marginInline: 'auto', padding: '1.5rem' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem' }}>
        <button type="button" onClick={onBack} aria-label="Volver a Finanzas" style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', display: 'flex' }}>
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: 600 }}>Historial de movimientos</h1>
      </header>
      {days.size === 0 && <p style={{ color: 'var(--text-muted)', marginTop: '1.25rem' }}>Todavía no hay movimientos en este mes.</p>}
      {[...days].map(([date, movements]) => {
        const [, month, day] = date.split('-').map(Number);
        return (
          <section key={date} style={{ marginTop: '1.25rem' }}>
            <h2 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
              <time dateTime={date}>{day}/{month}</time>
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {movements.map((entry, index) => {
                const category = entry.categoryName ?? categoryNames.get(entry.categoryId);
                const subcategory = entry.subcategoryName ?? subcategoryNames.get(entry.subcategoryId);
                const label = [category, subcategory].filter(Boolean).join(' → ') || 'Categoría no disponible';
                const recordedAt = timestamp(entry);
                const action = entry.kind === 'income'
                  ? (entry.reversed ? 'Se anuló el ingreso de' : 'Se recibió')
                  : entry.kind === 'fixed'
                    ? (entry.reversed ? 'Se anuló el pago de' : 'Se pagó')
                    : (entry.amount < 0 ? 'Se restó' : 'Se agregó');
                return (
                  <li key={entry.id ?? index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px', padding: '10px 0' }}>
                    <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                      <p style={{ fontSize: '15px', fontWeight: 600 }}>
                        {action} {formatCLP(Math.abs(entry.amount))}
                      </p>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{label}</p>
                    </div>
                    {recordedAt !== 0 && (
                      <time dateTime={new Date(recordedAt).toISOString()} style={{ flexShrink: 0, fontSize: '12px', color: 'var(--text-muted)' }}>
                        {timeFormat.format(recordedAt)}
                      </time>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
