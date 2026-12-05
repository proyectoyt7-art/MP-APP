import { useState } from 'react';
import { Settings, ChevronRight, PiggyBank, Calendar, History, Check, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { FinanceAnnotations } from './FinanceAnnotations';

// ─── Icon map ─────────────────────────────────────────────────
const CATEGORY_ICONS = {
  '🍽️': { bg: '#e8f5e9', icon: '🍽️' },
  '🚗': { bg: '#e3f2fd', icon: '🚗' },
  '🩺': { bg: '#fce4ec', icon: '🩺' },
  '🎬': { bg: '#f3e5f5', icon: '🎬' },
  '📁': { bg: '#f5f5f5', icon: '📁' },
  '🏠': { bg: '#fff3e0', icon: '🏠' },
  '📚': { bg: '#e8eaf6', icon: '📚' },
  '👕': { bg: '#fbe9e7', icon: '👕' },
  '💡': { bg: '#fffde7', icon: '💡' },
  '💰': { bg: '#e8f5e9', icon: '💰' },
  '🎁': { bg: '#fce4ec', icon: '🎁' },
  '✈️': { bg: '#e3f2fd', icon: '✈️' },
  '🎮': { bg: '#f3e5f5', icon: '🎮' },
  '🛒': { bg: '#fff3e0', icon: '🛒' },
};

function getProgressColor(percentage) {
  if (percentage >= 100) return '#ef4444';
  if (percentage >= 80) return '#f59e0b';
  return '#22c55e';
}

export function FinanzasMainView({
  categories,
  getSortedSubcategories,
  getCategoryTotal,
  getCategoryPercentage,
  getSubcategoryTotal,
  totalBudget,
  totalSpent,
  totalPercentage,
  incomeSources,
  carryover,
  activePayments,
  onToggleIncome,
  onSettingsClick,
  onSavingsClick,
  onHistoryClick,
  onMovementsClick,
  onSubcategoryClick,
  onToggleFixedPayment,
  onSaveAnnotation,
  annotation,
  formatCLP,
  expandedCategories,
  onToggleCategory
}) {
  const [openInfoId, setOpenInfoId] = useState(null);
  const [openIncomeInfoId, setOpenIncomeInfoId] = useState(null);
  const receivedWithoutSource = [...activePayments.values()]
    .filter(payment => payment.kind === 'income' && !incomeSources.some(source => source.id === payment.sourceId))
    .map(payment => ({ id: payment.sourceId, name: payment.subcategoryName, amount: payment.amount }));
  const incomeRows = [...incomeSources, ...receivedWithoutSource];

  return (
    <div className="fade-in" style={{ backgroundColor: 'var(--bg-color)' }}>
      {/* ─── Header ──────────────────────────────────────────── */}
      <header style={{
        padding: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}>
        <button
          type="button"
          aria-label="Historial de movimientos"
          title="Historial de movimientos"
          onClick={onMovementsClick}
          style={{ position: 'absolute', left: '1.5rem', top: '50%', transform: 'translateY(-50%)', display: 'flex', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }}
        >
          <History size={22} aria-hidden="true" />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: '600', color: 'var(--text-main)', margin: 0 }}>
          Finanzas
        </h1>
        <div style={{ position: 'absolute', right: '1.5rem', top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: '12px' }}>
          <button
            onClick={onHistoryClick}
            aria-label="Resumen anual"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }}
          >
            <Calendar size={22} />
          </button>
          <button
            onClick={onSavingsClick}
            aria-label="Ahorros"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }}
          >
            <PiggyBank size={22} />
          </button>
          <button
            onClick={onSettingsClick}
            aria-label="Configuración de Finanzas"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }}
          >
            <Settings size={22} />
          </button>
        </div>
      </header>

      {/* ─── Budget Summary Card ─────────────────────────────── */}
      <div style={{ padding: '0 1.5rem 1.5rem' }}>
        <div style={{
          background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
          borderRadius: '20px',
          padding: '1.75rem',
          color: 'white',
          boxShadow: '0 8px 24px rgba(34, 197, 94, 0.25)',
        }}>
          <p style={{ fontSize: '13px', opacity: 0.85, marginBottom: '4px', fontWeight: '500' }}>Presupuesto Mensual Total</p>
          <h2 style={{ fontSize: '30px', fontWeight: '700', margin: '0 0 4px 0', letterSpacing: '-0.5px' }}>
            {formatCLP(totalBudget)}
          </h2>
          
          {carryover !== 0 && (
            <p style={{ fontSize: '12px', marginBottom: '16px', opacity: 0.9 }}>
              Excedente mes ant.: {formatCLP(carryover)}
            </p>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '14px', opacity: 0.9 }}>Gastado real: {formatCLP(totalSpent)}</span>
            <span style={{
              fontSize: '13px', fontWeight: '600',
              backgroundColor: 'rgba(255,255,255,0.25)', padding: '4px 12px', borderRadius: '20px',
            }}>
              {totalPercentage}% utilizado
            </span>
          </div>
          {/* Progress bar */}
          <div style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${Math.min(totalPercentage, 100)}%`,
              backgroundColor: 'white',
              borderRadius: '4px',
              transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
            }} />
          </div>
        </div>
      </div>

      <div style={{ padding: '0 1.5rem 1.25rem' }}>
        <section style={{ backgroundColor: '#f0f7f3', border: '1px solid #dcebe1', borderRadius: '20px', padding: '1.25rem 1.5rem' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '6px' }}>Ingresos del mes</h2>
          {incomeRows.length === 0 && (
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Agrega tus fuentes de ingreso en Configuración.</p>
          )}
          {incomeRows.map(source => {
            const receipt = activePayments.get(`income:${source.id}`);
            const info = source.information?.trim();
            const infoId = `income-info-${source.id}`;
            const infoOpen = Boolean(info && openIncomeInfoId === source.id);
            return (
              <div key={source.id}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button type="button" aria-label={info ? `Información de ${source.name}` : `${source.name} sin información`}
                    disabled={!info} aria-expanded={info ? infoOpen : undefined} aria-controls={infoOpen ? infoId : undefined}
                    onClick={() => setOpenIncomeInfoId(infoOpen ? null : source.id)}
                    style={{
                      width: '26px', height: '26px', display: 'grid', placeItems: 'center', flexShrink: 0,
                      border: 'none', backgroundColor: 'transparent', color: info ? '#397357' : '#94a3b8',
                      cursor: info ? 'pointer' : 'default'
                    }}>
                    <Info size={16} aria-hidden="true" />
                  </button>
                  <button type="button" aria-pressed={Boolean(receipt)}
                    onClick={() => onToggleIncome(source)} disabled={!receipt && !(source.amount > 0)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
                      flex: 1, minWidth: 0, marginTop: '4px', padding: '10px 8px', borderRadius: '10px',
                      backgroundColor: receipt ? '#e0f2e7' : 'transparent',
                      border: `1px solid ${receipt ? '#c6e5d1' : 'transparent'}`,
                      color: receipt ? '#20573d' : 'var(--text-main)',
                      cursor: 'pointer', font: 'inherit', textAlign: 'left'
                    }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: receipt ? 600 : 400 }}>
                      <PaymentCheck checked={Boolean(receipt)} />
                      {source.name}
                    </span>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{formatCLP(receipt?.amount ?? source.amount)}</span>
                  </button>
                </div>
                {infoOpen && (
                  <p id={infoId} style={{
                    margin: '4px 0 8px 32px', padding: '8px 10px', borderRadius: '8px',
                    border: '1px solid #dcebe1', backgroundColor: 'var(--card-bg)', fontSize: '13px',
                    whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'
                  }}>{info}</p>
                )}
              </div>
            );
          })}
        </section>
      </div>

      {/* ─── Category Cards ──────────────────────────────────── */}
      <div style={{ padding: '0 1.5rem 2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {categories.map(cat => {
          const spent = getCategoryTotal(cat.id);
          const pct = getCategoryPercentage(cat.id);
          const color = getProgressColor(pct);
          const subs = getSortedSubcategories(cat.id);
          const iconData = CATEGORY_ICONS[cat.icon] || CATEGORY_ICONS['📁'];
          const isExpanded = expandedCategories[cat.id] !== false; // Default true if not found? 
          // But user wants "se guarde tal como el usuario lo dejó".
          // In page.js, I initialized expandedCategories to {}.
          // Let's make it so that if it's undefined, it's expanded (true).
          return (
            <div key={cat.id} style={{
              backgroundColor: 'var(--card-bg)',
              borderRadius: '20px',
              border: '1px solid var(--border-color)',
              padding: '1.25rem 1.5rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            }}>
              {/* Category header row */}
              <div 
                onClick={() => onToggleCategory(cat.id)}
                style={{ display: 'flex', alignItems: 'center', marginBottom: '4px', cursor: 'pointer' }}
              >
                <div style={{
                  width: '44px', height: '44px', borderRadius: '12px',
                  backgroundColor: iconData.bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '22px', marginRight: '12px', flexShrink: 0,
                }}>
                  {iconData.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-main)', margin: 0 }}>{cat.name}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                    REF.: {formatCLP(cat.budget)}
                  </p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, marginRight: '12px' }}>
                  <span style={{ fontSize: '16px', fontWeight: '700', color: color }}>
                    {cat.effectType === 'credit' ? '-' : ''}{formatCLP(spent)}
                  </span>
                  <p style={{ fontSize: '11px', fontWeight: '600', color: color, margin: '1px 0 0' }}>{pct}%</p>
                </div>
                {isExpanded ? <ChevronUp size={20} color="#94a3b8" /> : <ChevronDown size={20} color="#94a3b8" />}
              </div>

              {/* Progress bar */}
              <div style={{
                height: '5px', backgroundColor: '#f0f0f0', borderRadius: '3px',
                margin: '12px 0 16px', overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  width: `${Math.min(pct, 100)}%`,
                  backgroundColor: color,
                  borderRadius: '3px',
                  transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                }} />
              </div>

              {isExpanded && (
                <div className="fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
                  {subs.map((sub, idx) => {
                    const payment = activePayments.get(`fixed:${sub.id}`);
                    const isPaid = Boolean(payment);
                    const isFixed = isPaid || Number(sub.monthlyAmount) > 0;
                    const info = sub.information?.trim();
                    const infoId = `finance-info-${sub.id}`;
                    const infoOpen = Boolean(info && openInfoId === sub.id);
                    
                    return (
                      <div key={sub.id}>
                        {idx > 0 && <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '0' }} />}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button type="button" aria-label={info ? `Información de ${sub.name}` : `${sub.name} sin información`}
                            disabled={!info} aria-expanded={info ? infoOpen : undefined} aria-controls={infoOpen ? infoId : undefined}
                            onClick={() => setOpenInfoId(infoOpen ? null : sub.id)}
                            style={{
                              width: '26px', height: '26px', display: 'grid', placeItems: 'center', flexShrink: 0,
                              border: 'none', backgroundColor: 'transparent',
                              color: info ? '#397357' : '#94a3b8', cursor: info ? 'pointer' : 'default'
                            }}>
                            <Info size={16} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-pressed={isFixed ? isPaid : undefined}
                            onClick={() => isFixed ? onToggleFixedPayment(cat, sub) : onSubcategoryClick(cat.id, sub.id, sub.name)}
                            style={{
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px',
                              flex: 1, minWidth: 0, background: 'none', border: 'none', textAlign: 'left',
                              padding: '12px 0', cursor: 'pointer',
                              transition: 'opacity 0.2s', opacity: isPaid ? 0.6 : 1
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              <span style={{
                                fontSize: '14px', fontWeight: 500, color: isPaid ? '#64748b' : 'var(--text-main)', overflowWrap: 'anywhere',
                                textDecoration: isPaid ? 'line-through' : 'none'
                              }}>{sub.name}</span>
                              {isFixed ? <PaymentCheck checked={isPaid} size={14} muted /> : <ChevronRight size={14} color="#cbd5e1" aria-hidden="true" style={{ flexShrink: 0 }} />}
                            </span>
                            <span style={{
                              fontSize: '14px', fontWeight: 600, color: isPaid ? '#64748b' : 'var(--text-main)', flexShrink: 0,
                              textDecoration: isPaid ? 'line-through' : 'none'
                            }}>
                              {formatCLP(isFixed ? (payment?.amount ?? sub.monthlyAmount) : getSubcategoryTotal(sub.id))}
                            </span>
                          </button>
                        </div>
                        {infoOpen && (
                          <p id={infoId} style={{
                            margin: '0 0 10px 32px', padding: '8px 10px', borderRadius: '8px',
                            backgroundColor: '#f4f8f6', border: '1px solid #dcebe1', color: 'var(--text-main)', fontSize: '13px',
                            whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'
                          }}>{info}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <FinanceAnnotations value={annotation} onChange={onSaveAnnotation} />
    </div>
  );
}

function PaymentCheck({ checked, size = 20, muted = false }) {
  return (
    <span aria-hidden="true" style={{
      width: size, height: size, flexShrink: 0, borderRadius: size === 14 ? '4px' : '6px',
      border: `${size === 14 ? 1 : 2}px solid ${checked && !muted ? '#22c55e' : '#94a3b8'}`,
      backgroundColor: checked ? (muted ? '#e2e8f0' : '#22c55e') : 'transparent',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
    }}>
      {checked && <Check size={size - 6} color={muted ? '#475569' : 'white'} strokeWidth={3} />}
    </span>
  );
}
