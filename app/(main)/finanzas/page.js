"use client"
import { useState, useEffect, useCallback, useMemo } from 'react';
import { FinanzasMainView } from '@/components/finanzas/FinanzasMainView';
import { FinanzasConfigView } from '@/components/finanzas/FinanzasConfigView';
import { FinanzasSavingsView } from '@/components/finanzas/FinanzasSavingsView';
import { FinanzasHistoryView } from '@/components/finanzas/FinanzasHistoryView';
import { FinanzasMovementsView } from '@/components/finanzas/FinanzasMovementsView';
import { FinanzasAddExpenseModal } from '@/components/finanzas/FinanzasAddExpenseModal';
import { getStorageKey } from '@/lib/storage';


// ─── Mock seed data ───────────────────────────────────────────
import { readFinanceAnnotation, readFinanzasData, saveFinanzasData, withMovementNames } from '@/lib/agentHelpers';
import { activeFinancePayments, calculateFinanceMonth, financeDateKey, financeMonthKey, initializeFinancePayments, toggleFinancePayment, usesFixedAmount } from '@/lib/financePayments';

function getNow() {
  return new Date();
}

function formatCLP(amount) {
  return '$' + Math.round(amount).toLocaleString('es-CL');
}

// ─── Page Component ───────────────────────────────────────────
export default function FinanzasPage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [currentView, setCurrentView] = useState('main');
  const currentYear = getNow().getFullYear();

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [entries, setEntries] = useState([]);
  const [incomeSources, setIncomeSources] = useState([]);
  const [savingsItems, setSavingsItems] = useState([]);
  const [monthlyNotes, setMonthlyNotes] = useState([]); // Historial observations
  const [monthlyAnotaciones, setMonthlyAnotaciones] = useState([]); // Main screen notes
  const [financeAnnotation, setFinanceAnnotation] = useState('');
  const [savingsAnnotation, setSavingsAnnotation] = useState('');
  const [monthlyAdjustments, setMonthlyAdjustments] = useState([]); // Surplus overrides
  const [paymentTracking, setPaymentTracking] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState({}); // { catId: true/false }

  // Modal state
  const [expenseModal, setExpenseModal] = useState({ open: false, categoryId: null, subcategoryId: null, subcategoryName: '' });

  // ─── Persistence ────────────────────────────────────────────
  useEffect(() => {
    try {
      const data = readFinanzasData();
      setCategories(data.categories);
      setSubcategories(data.subcategories);
      setEntries(data.entries);
      setIncomeSources(data.incomeSources);
      setSavingsItems(data.savingsItems);
      setMonthlyNotes(data.monthlyNotes);
      setMonthlyAnotaciones(data.monthlyAnotaciones);
      setFinanceAnnotation(readFinanceAnnotation(data));
      setSavingsAnnotation(data.savingsAnnotation ?? '');
      setMonthlyAdjustments(data.monthlyAdjustments);
      setPaymentTracking(initializeFinancePayments(data, financeDateKey(getNow()).slice(0, 7)));
      const savedUI = localStorage.getItem(getStorageKey('finanzas_ui_state'));
      if (savedUI) setExpandedCategories(JSON.parse(savedUI).expandedCategories || {});
      setIsLoaded(true);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      saveFinanzasData({ categories, subcategories, entries, incomeSources, savingsItems, monthlyNotes, financeAnnotation, savingsAnnotation, monthlyAdjustments, paymentTracking });
    } catch {
      setSaveError(true);
      return;
    }
    setSaveError(false);
  }, [isLoaded, categories, subcategories, entries, incomeSources, savingsItems, monthlyNotes, financeAnnotation, savingsAnnotation, monthlyAdjustments, paymentTracking]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem(getStorageKey('finanzas_ui_state'), JSON.stringify({ expandedCategories }));
  }, [expandedCategories, isLoaded]);

  const now = getNow();
  const monthIdxNow = now.getMonth();
  const yearNow = now.getFullYear();
  const monthKeyNow = financeMonthKey(monthIdxNow, yearNow);

  const addEntry = (categoryId, subcategoryId, amount, note = '') => {
    const recordedAt = getNow();
    const date = financeDateKey(recordedAt);
    const entry = withMovementNames(
      { id: crypto.randomUUID(), categoryId, subcategoryId, amount: Math.round(amount), note, date, createdAt: recordedAt.toISOString() },
      categories,
      subcategories
    );
    setEntries(prev => [...prev, entry]);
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
    setPaymentTracking(previous => ({
      ...previous,
      events: toggleFinancePayment(previous.events, details, date, id)
    }));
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

  const saveAdjustment = (month, year, amount) => {
    setMonthlyAdjustments(prev => {
      const existing = prev.findIndex(a => a.month === month && a.year === year);
      if (existing !== -1) {
        if (amount === null) return prev.filter((_, i) => i !== existing); // Clear adjustment
        const next = [...prev];
        next[existing] = { ...next[existing], amount };
        return next;
      }
      return amount === null ? prev : [...prev, { month, year, amount }];
    });
  };

  const addCategory = useCallback((name, budget, icon = '📁', effectType = 'expense') => {
    const maxSort = categories.length > 0 ? Math.max(...categories.map(c => c.sortOrder)) + 1 : 0;
    setCategories(prev => [...prev, { id: `cat_${Date.now()}`, name, budget, icon, sortOrder: maxSort, effectType }]);
  }, [categories]);

  const updateCategory = (id, upd) => setCategories(prev => prev.map(c => c.id === id ? { ...c, ...upd } : c));
  const deleteCategory = (id) => setCategories(prev => prev.filter(c => c.id !== id));
  const reorderCategories = (newOrder) => setCategories(prev => {
    return prev.map(c => {
      const newIdx = newOrder.indexOf(c.id);
      return newIdx !== -1 ? { ...c, sortOrder: newIdx } : c;
    });
  });

  const addSubcategory = (categoryId, name, monthlyAmount = 0) =>
    setSubcategories(prev => [...prev, {
      id: `sub_${Date.now()}`, categoryId, name, sortOrder: prev.length, monthlyAmount,
      fixedFromMonth: monthlyAmount > 0 ? monthKeyNow : null
    }]);
  const updateSubcategory = (id, changes) => setSubcategories(previous => previous.map(subcategory => {
    if (subcategory.id !== id) return subcategory;
    const updated = { ...subcategory, ...changes };
    if (!(subcategory.monthlyAmount > 0) && updated.monthlyAmount > 0) updated.fixedFromMonth = monthKeyNow;
    return updated;
  }));
  const deleteSubcategory = (id) => setSubcategories(prev => prev.filter(s => s.id !== id));
  const reorderSubcategories = (catId, order) => setSubcategories(prev => prev.map(s => s.categoryId === catId ? { ...s, sortOrder: order.indexOf(s.id) } : s));

  const addIncomeSource = (name, amount, information) =>
    setIncomeSources(prev => [...prev, { id: `inc_${Date.now()}`, name, amount, information }]);
  const updateIncomeSource = (id, upd) => setIncomeSources(prev => prev.map(i => i.id === id ? { ...i, ...upd } : i));
  const deleteIncomeSource = (id) => setIncomeSources(prev => prev.filter(i => i.id !== id));

  const addSavingsItem = (name, amount) => setSavingsItems(prev => [...prev, { id: `sav_${Date.now()}`, name, amount }]);
  const updateSavingsItem = (id, upd) => setSavingsItems(prev => prev.map(i => i.id === id ? { ...i, ...upd } : i));
  const deleteSavingsItem = (id) => setSavingsItems(prev => prev.filter(i => i.id !== id));

  const saveMonthlyNote = (month, year, note) => {
    setMonthlyNotes(prev => {
      const existing = prev.findIndex(n => n.month === month && n.year === year);
      if (existing !== -1) {
        const next = [...prev];
        next[existing] = { ...next[existing], note };
        return next;
      }
      return [...prev, { month, year, note }];
    });
  };

  const openExpenseModal = (catId, subId, name) => setExpenseModal({ open: true, categoryId: catId, subcategoryId: subId, subcategoryName: name });
  const closeExpenseModal = () => setExpenseModal({ open: false, categoryId: null, subcategoryId: null, subcategoryName: '' });
  const handleExpenseSubmit = (amount, note) => {
    if (expenseModal.categoryId && expenseModal.subcategoryId && amount !== 0) {
      addEntry(expenseModal.categoryId, expenseModal.subcategoryId, amount, note);
    }
    closeExpenseModal();
  };

  const toggleCategoryExpansion = useCallback((catId) => {
    setExpandedCategories(prev => ({ ...prev, [catId]: !prev[catId] }));
  }, []);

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
  if (!isLoaded) return <div style={{ backgroundColor: 'var(--bg-color)' }} />;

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
          onSaveAnnotation={setFinanceAnnotation}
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
          onSaveAnnotation={setSavingsAnnotation}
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
