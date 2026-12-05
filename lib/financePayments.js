export function financeMonthKey(month, year) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function financeDateKey(date) {
  return `${financeMonthKey(date.getMonth(), date.getFullYear())}-${String(date.getDate()).padStart(2, '0')}`;
}

export function activeFinancePayments(events, monthKey) {
  const payments = new Map();
  for (const event of events) {
    if (event.monthKey !== monthKey) continue;
    const key = `${event.kind}:${event.sourceId}`;
    if (event.reversed) payments.delete(key);
    else payments.set(key, event);
  }
  return payments;
}

export function toggleFinancePayment(events, details, date, id) {
  const day = financeDateKey(date);
  const monthKey = day.slice(0, 7);
  const existing = activeFinancePayments(events, monthKey).get(`${details.kind}:${details.sourceId}`);
  if (!existing && !(details.amount > 0)) return events;
  return [...events, {
    ...(existing || details),
    id,
    monthKey,
    date: day,
    createdAt: date.toISOString(),
    reversed: Boolean(existing)
  }];
}

export function initializeFinancePayments(data, currentMonth) {
  if (data.paymentTracking) return data.paymentTracking;
  const events = data.fixedPayments.map((payment, index) => {
    const subcategory = data.subcategories.find(item => item.id === payment.subId);
    const category = data.categories.find(item => item.id === subcategory?.categoryId);
    return {
      id: `previous-fixed-${index}`,
      kind: 'fixed',
      sourceId: payment.subId,
      monthKey: financeMonthKey(payment.month, payment.year),
      amount: Number(subcategory?.monthlyAmount) || 0,
      categoryId: category?.id,
      categoryName: category?.name,
      subcategoryName: subcategory?.name,
      effectType: category?.effectType
    };
  });
  return {
    startMonth: currentMonth,
    previousMonthlyIncome: data.incomeSources.reduce((total, item) => total + (Number(item.amount) || 0), 0),
    previousFixedCategoryIds: data.categories.filter(category => category.effectType === 'fixed_expense').map(category => category.id),
    events
  };
}

function applyExpenseEffect(amount, effectType) {
  if (effectType === 'saving') return 0;
  return effectType === 'credit' ? -amount : amount;
}

export function usesFixedAmount(subcategory, monthKey, paymentTracking) {
  if (!subcategory) return false;
  const fixedFrom = subcategory.fixedFromMonth ?? paymentTracking?.startMonth ?? monthKey;
  return Number(subcategory.monthlyAmount) > 0 && monthKey >= fixedFrom;
}

export function calculateFinanceMonth({
  entries, categories, subcategories, paymentTracking, monthlyNotes, monthlyAnotaciones
}, month, year) {
  const key = financeMonthKey(month, year);
  const movements = entries.filter(entry => entry.date.startsWith(key));
  const active = activeFinancePayments(paymentTracking?.events ?? [], key);
  const payments = [...active.values()];
  const fixed = payments.filter(payment => payment.kind === 'fixed');
  const receipts = payments.filter(payment => payment.kind === 'income');
  const preserveLegacyMonth = paymentTracking && key < paymentTracking.startMonth;
  const manualByCategory = new Map();
  for (const entry of movements) {
    const sub = subcategories.find(item => item.id === entry.subcategoryId);
    if (!sub || active.has(`fixed:${sub.id}`) || usesFixedAmount(sub, key, paymentTracking)) continue;
    if (preserveLegacyMonth && (paymentTracking.previousFixedCategoryIds ?? []).includes(sub.categoryId)) continue;
    manualByCategory.set(sub.categoryId, (manualByCategory.get(sub.categoryId) || 0) + entry.amount);
  }
  const categoryBreakdown = categories.map(category => ({
    id: category.id,
    name: category.name,
    effectType: category.effectType,
    amount: (manualByCategory.get(category.id) || 0) + fixed
      .filter(payment => payment.categoryId === category.id)
      .reduce((total, payment) => total + payment.amount, 0)
  }));
  const manualSpent = categories.reduce((total, category) =>
    total + applyExpenseEffect(manualByCategory.get(category.id) || 0, category.effectType), 0);
  const fixedSpent = fixed.reduce((total, payment) =>
    total + applyExpenseEffect(payment.amount, payment.effectType), 0);
  return {
    spent: manualSpent + fixedSpent,
    baseIncomes: preserveLegacyMonth
      ? paymentTracking.previousMonthlyIncome
      : receipts.reduce((total, payment) => total + payment.amount, 0),
    hasInfo: movements.length > 0 || (paymentTracking?.events ?? []).some(event => event.monthKey === key)
      || monthlyNotes.some(note => note.month === month && note.year === year)
      || monthlyAnotaciones.some(note => note.month === month && note.year === year),
    categoryBreakdown
  };
}
