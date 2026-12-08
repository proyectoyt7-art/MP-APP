"use client"
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FinanzasMainView } from '@/components/finanzas/FinanzasMainView';
import { FinanzasConfigView } from '@/components/finanzas/FinanzasConfigView';
import { FinanzasSavingsView } from '@/components/finanzas/FinanzasSavingsView';
import { FinanzasHistoryView } from '@/components/finanzas/FinanzasHistoryView';
import { FinanzasMovementsView } from '@/components/finanzas/FinanzasMovementsView';
import { FinanzasAddExpenseModal } from '@/components/finanzas/FinanzasAddExpenseModal';
import { getStorageKey } from '@/lib/storage';
import { readFinanceAnnotation, readFinanzasData, updateFinanzasData, withMovementNames } from '@/lib/agentHelpers';
import { activeFinancePayments, calculateFinanceMonth, financeDateKey, financeMonthKey, initializeFinancePayments, toggleFinancePayment, usesFixedAmount } from '@/lib/financePayments';

const emptyFinances = {
  categories: [], subcategories: [], entries: [], incomeSources: [], savingsItems: [],
  monthlyNotes: [], monthlyAnotaciones: [], monthlyAdjustments: [], paymentTracking: null
};

function getNow() {
  return new Date();
}

function formatCLP(amount) {
  return '$' + Math.round(amount).toLocaleString('es-CL');
}

// ─── Page Component ───────────────────────────────────────────
export default function FinanzasPage() {
  const [data, setData] = useState(null);
  const storageKey = useRef(null);
  const [annotationDrafts, setAnnotationDrafts] = useState({});
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [currentView, setCurrentView] = useState('main');
  const currentYear = getNow().getFullYear();

  const {
    categories, subcategories, entries, incomeSources, savingsItems, monthlyNotes,
    monthlyAnotaciones, monthlyAdjustments, paymentTracking
  } = data ?? emptyFinances;
  const financeAnnotation = annotationDrafts.financeAnnotation?.value ?? (data ? readFinanceAnnotation(data) : '');
  const savingsAnnotation = annotationDrafts.savingsAnnotation?.value ?? data?.savingsAnnotation ?? '';
  const [expandedCategories, setExpandedCategories] = useState({}); // { catId: true/false }

  // Modal state
  const [expenseModal, setExpenseModal] = useState({ open: false, categoryId: null, subcategoryId: null, subcategoryName: '' });

  useEffect(() => {
    const key = getStorageKey('finanzas_data');
    storageKey.current = key;

    const refresh = () => {
      try {
        if (getStorageKey('finanzas_data') !== key) throw new Error('La cuenta local cambió');
        const latest = readFinanzasData();
        setData({
          ...latest,
          paymentTracking: initializeFinancePayments(latest, financeDateKey(getNow()).slice(0, 7))
        });
        setLoadError(false);
      } catch {
        setLoadError(true);
      }
    };
    const syncStorage = (event) => {
      if (event.storageArea === localStorage && [key, 'auth_session', null].includes(event.key)) refresh();
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    refresh();
    try {
      const savedUI = localStorage.getItem(getStorageKey('finanzas_ui_state'));
      if (savedUI) setExpandedCategories(JSON.parse(savedUI).expandedCategories || {});
    } catch {
      // A display preference must not prevent access to financial data.
    }
    window.addEventListener('storage', syncStorage);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('storage', syncStorage);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  async function commit(update) {
    try {
      if (storageKey.current !== getStorageKey('finanzas_data')) throw new Error('La cuenta local cambió');
      await updateFinanzasData(previous => {
        const paymentTracking = initializeFinancePayments(previous, financeDateKey(getNow()).slice(0, 7));
        const changes = update({ ...previous, paymentTracking });
        return previous.paymentTracking ? changes : { paymentTracking, ...changes };
      });
      if (storageKey.current === getStorageKey('finanzas_data')) {
        setData(readFinanzasData());
        setSaveError(false);
      }
      return true;
    } catch {
      setSaveError(true);
      return false;
    }
  }

  function changeCollection(key, update) {
    return commit(latest => ({ [key]: update(latest[key], latest) }));
  }

  function saveAnnotation(field, value) {
    const draft = { value };
    setAnnotationDrafts(previous => ({ ...previous, [field]: draft }));
    void commit(() => ({ [field]: value })).then(saved => {
      if (!saved) return;
      setAnnotationDrafts(previous => previous[field] === draft ? { ...previous, [field]: null } : previous);
    });
  }

  const now = getNow();
  const monthIdxNow = now.getMonth();
  const yearNow = now.getFullYear();
  const monthKeyNow = financeMonthKey(monthIdxNow, yearNow);

  const addEntry = (categoryId, subcategoryId, amount, note = '') => {
    const recordedAt = getNow();
    const date = financeDateKey(recordedAt);
    const movement = { id: crypto.randomUUID(), categoryId, subcategoryId, amount: Math.round(amount), note, date, createdAt: recordedAt.toISOString() };
    return changeCollection('entries', (previous, latest) => {
      const subcategory = latest.subcategories.find(item => item.id === subcategoryId && item.categoryId === categoryId);
      const month = date.slice(0, 7);
      const fixed = activeFinancePayments(latest.paymentTracking.events, month).has(`fixed:${subcategoryId}`);
      if (!subcategory || !latest.categories.some(item => item.id === categoryId) || fixed || usesFixedAmount(subcategory, month, latest.paymentTracking)) {
        throw new Error('La categoría cambió');
      }
      const existing = previous.filter(item => item.subcategoryId === subcategoryId && item.date.startsWith(month))
        .reduce((total, item) => total + item.amount, 0);
      if (movement.amount < 0 && existing + movement.amount < 0) throw new Error('El monto disponible cambió');
      return [...previous, withMovementNames(movement, latest.categories, latest.subcategories)];
    });
  };

  const historyData = useMemo(() => {
    const data = [];
    const firstYear = Math.min(currentYear, ...[
      ...entries.map(entry => Number(entry.date.slice(0, 4))),
      ...monthlyAdjustments.map(adjustment => adjustment.year),
      ...monthlyNotes.map(note => note.year),
      ...monthlyAnotaciones.map(note => note.year),
      ...(paymentTracking?.events ?? []).map(event => Number(event.monthKey.slice(0, 4)))
    ].filter(year => Number.isInteger(year) && year > 0));

    let carryover = 0;
    for (let year = firstYear; year <= currentYear; year++) {
      for (let month = 0; month < 12; month++) {
        const key = financeMonthKey(month, year);
        const stats = calculateFinanceMonth({ entries, categories, subcategories, paymentTracking, monthlyNotes, monthlyAnotaciones }, month, year);
        const adjustment = monthlyAdjustments.find(item => item.month === month && item.year === year);
        const budget = stats.baseIncomes + carryover;
        const calculatedSurplus = budget - stats.spent;
        const hasInfo = stats.hasInfo || Boolean(adjustment) || (key >= paymentTracking?.startMonth && carryover !== 0 && key <= monthKeyNow);
        const surplus = adjustment ? adjustment.amount : (hasInfo ? calculatedSurplus : 0);

        if (year === currentYear) data.push({
          budget, spent: stats.spent, surplus, calculatedSurplus,
          isAdjusted: Boolean(adjustment),
          carryoverPrev: carryover,
          hasInfo,
          categoryBreakdown: stats.categoryBreakdown
        });
        carryover = surplus;
      }
    }
    return data;
  }, [entries, categories, subcategories, paymentTracking, monthlyNotes, monthlyAnotaciones, monthlyAdjustments, currentYear, monthKeyNow]);

  const activePayments = useMemo(() => activeFinancePayments(paymentTracking?.events ?? [], monthKeyNow), [paymentTracking, monthKeyNow]);

  // Current month derived values
  const currentMonthData = historyData[monthIdxNow];
  const totalBudget = currentMonthData?.budget || 0;
  const totalSpent = currentMonthData?.spent || 0;
  const totalPercentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  const currentMonthEntries = useMemo(() =>
    entries.filter(e => e.date.startsWith(monthKeyNow)),
    [entries, monthKeyNow]
  );

  const getSubcategoryTotal = useCallback((subId) => {
    const subcategory = subcategories.find(item => item.id === subId);
    const payment = activePayments.get(`fixed:${subId}`);
    if (payment) return payment.amount;
    if (usesFixedAmount(subcategory, monthKeyNow, paymentTracking)) {
      return 0;
    }
    return currentMonthEntries.filter(entry => entry.subcategoryId === subId).reduce((sum, entry) => sum + entry.amount, 0);
  }, [currentMonthEntries, activePayments, subcategories, monthKeyNow, paymentTracking]);

  const getCategoryTotal = useCallback((catId) =>
    currentMonthData?.categoryBreakdown.find(item => item.id === catId)?.amount ?? 0,
    [currentMonthData]
  );

  const getCategoryPercentage = useCallback((catId) => {
    const cat = categories.find(c => c.id === catId);
    if (!cat || cat.budget <= 0) return 0;
    return Math.round((getCategoryTotal(catId) / cat.budget) * 100);
  }, [categories, getCategoryTotal]);

  const totalSavings = useMemo(() => {
    const directSavings = savingsItems.reduce((sum, i) => sum + i.amount, 0);
    const categorySavings = categories
      .filter(c => c.effectType === 'saving' || c.name.toLowerCase().includes('ahorro'))
      .reduce((sum, c) => sum + getCategoryTotal(c.id), 0);
    return directSavings + categorySavings;
  }, [savingsItems, categories, getCategoryTotal]);

  const onTogglePayment = (details) => {
    const date = getNow();
    const id = crypto.randomUUID();
    const month = financeDateKey(date).slice(0, 7);
    const key = `${details.kind}:${details.sourceId}`;
    const shouldMark = !activeFinancePayments(paymentTracking.events, month).has(key);
    void changeCollection('paymentTracking', (previous, latest) => {
      const isMarked = activeFinancePayments(previous.events, month).has(key);
      if (isMarked === shouldMark) return previous;
      if (!shouldMark) return { ...previous, events: toggleFinancePayment(previous.events, details, date, id) };
      const source = details.kind === 'income'
        ? latest.incomeSources.find(item => item.id === details.sourceId)
        : latest.subcategories.find(item => item.id === details.sourceId);
      const category = details.kind === 'fixed' && latest.categories.find(item => item.id === source?.categoryId);
      const updated = details.kind === 'income'
        ? { ...details, amount: Number(source?.amount), subcategoryName: source?.name }
        : { ...details, amount: Number(source?.monthlyAmount), subcategoryName: source?.name, categoryId: category?.id, categoryName: category?.name, effectType: category?.effectType };
      if (!(updated.amount > 0) || (details.kind === 'fixed' && !category)) throw new Error('El ingreso o gasto fijo cambió');
      return { ...previous, events: toggleFinancePayment(previous.events, updated, date, id) };
    });
  };

  const toggleFixedPayment = (category, subcategory) => onTogglePayment({
    kind: 'fixed',
    sourceId: subcategory.id,
    amount: Number(subcategory.monthlyAmount),
    categoryId: category.id,
    categoryName: category.name,
    subcategoryName: subcategory.name,
    effectType: category.effectType
  });

  const toggleIncome = (source) => onTogglePayment({
    kind: 'income',
    sourceId: source.id,
    amount: Number(source.amount),
    categoryName: 'Ingresos del mes',
    subcategoryName: source.name
  });

  function saveMonthlyField(key, month, year, fields) {
    return changeCollection(key, previous => {
      const matches = item => item.month === month && item.year === year;
      if (fields === null) return previous.filter(item => !matches(item));
      return previous.some(matches)
        ? previous.map(item => matches(item) ? { ...item, ...fields } : item)
        : [...previous, { month, year, ...fields }];
    });
  }

  const saveAdjustment = (month, year, amount) =>
    saveMonthlyField('monthlyAdjustments', month, year, amount === null ? null : { amount });
  const saveMonthlyNote = (month, year, note) => saveMonthlyField('monthlyNotes', month, year, { note });

  function updateById(key, id, fields) {
    return changeCollection(key, previous => previous.map(item => item.id === id ? { ...item, ...fields } : item));
  }

  function deleteById(key, id) {
    return changeCollection(key, previous => previous.filter(item => item.id !== id));
  }

  const addCategory = (name, budget, icon = '📁', effectType = 'expense') => {
    const id = crypto.randomUUID();
    return changeCollection('categories', previous => [
      ...previous, { id, name, budget, icon, effectType, sortOrder: Math.max(-1, ...previous.map(item => item.sortOrder ?? 0)) + 1 }
    ]);
  };
  const updateCategory = (id, fields) => updateById('categories', id, fields);
  const deleteCategory = (id) => deleteById('categories', id);

  function reorderCollection(key, ids, belongs = () => true) {
    return changeCollection(key, previous => {
      const current = previous.filter(belongs).sort((a, b) => a.sortOrder - b.sortOrder);
      const known = new Set(current.map(item => item.id));
      const order = [...ids.filter(id => known.has(id)), ...current.filter(item => !ids.includes(item.id)).map(item => item.id)];
      const ranks = new Map(order.map((id, index) => [id, index]));
      return previous.map(item => ranks.has(item.id) ? { ...item, sortOrder: ranks.get(item.id) } : item);
    });
  }
  const reorderCategories = (ids) => reorderCollection('categories', ids);
  const reorderSubcategories = (categoryId, ids) => reorderCollection('subcategories', ids, item => item.categoryId === categoryId);

  const addSubcategory = (categoryId, name, monthlyAmount = 0) => {
    const id = crypto.randomUUID();
    return changeCollection('subcategories', (previous, latest) => {
      if (!latest.categories.some(item => item.id === categoryId)) throw new Error('La categoría cambió');
      return [...previous, {
        id, categoryId, name, sortOrder: Math.max(-1, ...previous.map(item => item.sortOrder ?? 0)) + 1, monthlyAmount,
        fixedFromMonth: monthlyAmount > 0 ? monthKeyNow : null
      }];
    });
  };
  const updateSubcategory = (id, changes) => changeCollection('subcategories', previous => previous.map(subcategory => {
    if (subcategory.id !== id) return subcategory;
    const updated = { ...subcategory, ...changes };
    if (!(subcategory.monthlyAmount > 0) && updated.monthlyAmount > 0) updated.fixedFromMonth = monthKeyNow;
    return updated;
  }));
  const deleteSubcategory = (id) => deleteById('subcategories', id);

  function addRecord(key, fields) {
    const id = crypto.randomUUID();
    return changeCollection(key, previous => [...previous, { id, ...fields }]);
  }
  const addIncomeSource = (name, amount, information) => addRecord('incomeSources', { name, amount, information });
  const updateIncomeSource = (id, fields) => updateById('incomeSources', id, fields);
  const deleteIncomeSource = (id) => deleteById('incomeSources', id);

  const addSavingsItem = (name, amount) => addRecord('savingsItems', { name, amount });
  const updateSavingsItem = (id, fields) => updateById('savingsItems', id, fields);
  const deleteSavingsItem = (id) => deleteById('savingsItems', id);

  const openExpenseModal = (catId, subId, name) => setExpenseModal({ open: true, categoryId: catId, subcategoryId: subId, subcategoryName: name });
  const closeExpenseModal = () => setExpenseModal({ open: false, categoryId: null, subcategoryId: null, subcategoryName: '' });
  const handleExpenseSubmit = async (amount, note) => {
    if (expenseModal.categoryId && expenseModal.subcategoryId && amount !== 0) {
      const saved = await addEntry(expenseModal.categoryId, expenseModal.subcategoryId, amount, note);
      if (!saved) return;
    }
    closeExpenseModal();
  };

  const toggleCategoryExpansion = useCallback((catId) => {
    const next = { ...expandedCategories, [catId]: expandedCategories[catId] === false };
    setExpandedCategories(next);
    try {
      localStorage.setItem(getStorageKey('finanzas_ui_state'), JSON.stringify({ expandedCategories: next }));
    } catch {
      // The category can still expand when browser preferences cannot be saved.
    }
  }, [expandedCategories]);

  const goMain = () => setCurrentView('main');
  const goConfig = () => setCurrentView('config');
  const goSavings = () => setCurrentView('savings');
  const goHistory = () => setCurrentView('history');

  const sortedCategories = useMemo(() => [...categories].sort((a,b) => a.sortOrder - b.sortOrder), [categories]);

  const getSortedSubcategories = useCallback((catId) =>
    subcategories.filter(s => s.categoryId === catId).sort((a, b) => a.sortOrder - b.sortOrder),
    [subcategories]
  );

  if (loadError) return <p role="alert">No se pudieron abrir las finanzas guardadas en este navegador.</p>;
  if (!data) return <div style={{ backgroundColor: 'var(--bg-color)' }} />;

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh' }}>
      {saveError && <p role="alert">No se pudieron guardar los últimos cambios de Finanzas en este navegador.</p>}
      {currentView === 'main' && (
        <FinanzasMainView
          categories={sortedCategories}
          getSortedSubcategories={getSortedSubcategories}
          getCategoryTotal={getCategoryTotal}
          getCategoryPercentage={getCategoryPercentage}
          getSubcategoryTotal={getSubcategoryTotal}
          totalBudget={totalBudget}
          totalSpent={totalSpent}
          totalPercentage={totalPercentage}
          incomeSources={incomeSources}
          carryover={currentMonthData?.carryoverPrev ?? 0}
          activePayments={activePayments}
          onToggleIncome={toggleIncome}
          annotation={financeAnnotation}
          onSettingsClick={goConfig}
          onSavingsClick={goSavings}
          onHistoryClick={goHistory}
          onMovementsClick={() => setCurrentView('movements')}
          onSubcategoryClick={openExpenseModal}
          onToggleFixedPayment={toggleFixedPayment}
          onSaveAnnotation={value => saveAnnotation('financeAnnotation', value)}
          formatCLP={formatCLP}
          expandedCategories={expandedCategories}
          onToggleCategory={toggleCategoryExpansion}
        />
      )}
      {currentView === 'config' && (
        <FinanzasConfigView
          categories={sortedCategories}
          getSortedSubcategories={getSortedSubcategories}
          incomeSources={incomeSources}
          onBack={goMain}
          onAddCategory={addCategory}
          onUpdateCategory={updateCategory}
          onDeleteCategory={deleteCategory}
          onReorderCategories={reorderCategories}
          onAddSubcategory={addSubcategory}
          onUpdateSubcategory={updateSubcategory}
          onDeleteSubcategory={deleteSubcategory}
          onReorderSubcategories={reorderSubcategories}
          onAddIncomeSource={addIncomeSource}
          onUpdateIncomeSource={updateIncomeSource}
          onDeleteIncomeSource={deleteIncomeSource}
          formatCLP={formatCLP}
        />
      )}
      {currentView === 'savings' && (
        <FinanzasSavingsView
          savingsItems={savingsItems}
          categories={categories}
          getCategoryTotal={getCategoryTotal}
          totalSavings={totalSavings}
          onBack={goMain}
          onAddSavingsItem={addSavingsItem}
          onUpdateSavingsItem={updateSavingsItem}
          onDeleteSavingsItem={deleteSavingsItem}
          onSaveCategoryNote={(id, savingsNote) => updateCategory(id, { savingsNote })}
          annotation={savingsAnnotation}
          onSaveAnnotation={value => saveAnnotation('savingsAnnotation', value)}
          formatCLP={formatCLP}
        />
      )}
      {currentView === 'history' && (
        <FinanzasHistoryView
          historyData={historyData}
          monthlyNotes={monthlyNotes}
          currentYear={currentYear}
          onBack={goMain}
          onSaveNote={saveMonthlyNote}
          onSaveAdjustment={saveAdjustment}
          formatCLP={formatCLP}
        />
      )}
      {currentView === 'movements' && (
        <FinanzasMovementsView
          entries={[...entries, ...paymentTracking.events]}
          categories={categories}
          subcategories={subcategories}
          currentMonth={monthKeyNow}
          formatCLP={formatCLP}
          onBack={goMain}
        />
      )}
      {expenseModal.open && (
        <FinanzasAddExpenseModal
          subcategoryName={expenseModal.subcategoryName}
          currentSubTotal={getSubcategoryTotal(expenseModal.subcategoryId)}
          onSubmit={handleExpenseSubmit}
          onClose={closeExpenseModal}
        />
      )}
    </div>
  );
}
