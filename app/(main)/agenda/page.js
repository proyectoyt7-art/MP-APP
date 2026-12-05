"use client"
import { useState, useEffect, useCallback } from 'react';
import { AgendaMainView } from '@/components/agenda/AgendaMainView';
import { AgendaAddItemView } from '@/components/agenda/AgendaAddItemView';
import { AgendaAddGoalView } from '@/components/agenda/AgendaAddGoalView';
import { AgendaCalendarView } from '@/components/agenda/AgendaCalendarView';
import { AgendaTypesSettingsView } from '@/components/agenda/AgendaTypesSettingsView';
import { AgendaShoppingListView } from '@/components/agenda/AgendaShoppingListView';
import { AgendaShoppingSettingsView } from '@/components/agenda/AgendaShoppingSettingsView';
import { defaultAgendaItemTypes } from '@/components/agenda/agendaItemTypes';
import { ConfirmModal } from '@/components/layout/ConfirmModal';

import { getStorageKey } from '@/lib/storage';
import { readAgendaData, saveAgendaData } from '@/lib/agentHelpers';
import { emptyShoppingList, updateShoppingList } from '@/lib/shoppingList';

export default function AgendaPage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [currentView, setCurrentView] = useState('main');
  const [activeTab, setActiveTab] = useState('pendientes');
  const [viewingGoalId, setViewingGoalId] = useState(null);
  const [expandedSections, setExpandedSections] = useState({
    urgent: true,
    normal: true,
    no_rush: true,
    annotation: true
  });

  // Edit context
  const [editingItem, setEditingItem] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);

  // Data state
  const [agendaItems, setAgendaItems] = useState([]);
  const [itemTypes, setItemTypes] = useState(defaultAgendaItemTypes);
  const [shoppingList, setShoppingList] = useState(emptyShoppingList);
  const [goals, setGoals] = useState([]);
  const [goalCheckpoints, setGoalCheckpoints] = useState([]);

  // Confirm Modal state
  const [confirmDelete, setConfirmDelete] = useState({ isOpen: false, type: null, id: null });

  // ─── Persistence ────────────────────────────────────────────
  useEffect(() => {
    try {
      const { agendaItems, goals, goalCheckpoints, itemTypes: storedTypes, shoppingList } = readAgendaData();
      setAgendaItems(agendaItems);
      if (Array.isArray(storedTypes) && storedTypes.length) setItemTypes(storedTypes);
      setShoppingList(shoppingList ?? emptyShoppingList);
      setGoals(goals);
      setGoalCheckpoints(goalCheckpoints);
      const savedUI = localStorage.getItem(getStorageKey('agenda_ui_state'));
      if (savedUI) setExpandedSections(prev => ({ ...prev, ...JSON.parse(savedUI) }));
      setIsLoaded(true);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      saveAgendaData({ agendaItems, goals, goalCheckpoints, itemTypes, shoppingList });
    } catch {
      setSaveError(true);
      return;
    }
    setSaveError(false);
  }, [isLoaded, agendaItems, goals, goalCheckpoints, itemTypes, shoppingList]);

  useEffect(() => {
    if (isLoaded) localStorage.setItem(getStorageKey('agenda_ui_state'), JSON.stringify(expandedSections));
  }, [expandedSections, isLoaded]);

  const toggleSection = useCallback((key) => {
    setExpandedSections(prev => {
      const newState = { ...prev, [key]: !prev[key] };
      return newState;
    });
  }, []);

  // ─── Item handlers ───────────────────────────────────────────
  const addItem = useCallback((itemData) => {
    const createdAt = new Date().toISOString();
    const item = { ...itemData, id: crypto.randomUUID(), isCompleted: false, createdAt, updatedAt: createdAt };
    setAgendaItems(prev => [...prev, item]);
    setCurrentView('main');
    setActiveTab('pendientes');
  }, []);

  const updateItem = useCallback((itemData) => {
    setAgendaItems(prev => prev.map(i =>
      i.id === itemData.id ? { ...i, ...itemData, updatedAt: new Date().toISOString() } : i
    ));
    setEditingItem(null);
    setCurrentView('main');
  }, []);

  const toggleItem = useCallback((id) => {
    setAgendaItems(prev => prev.map(i =>
      i.id === id ? { ...i, isCompleted: !i.isCompleted, updatedAt: new Date().toISOString() } : i
    ));
  }, []);

  const deleteItem = useCallback((id) => {
    setConfirmDelete({ isOpen: true, type: 'item', id });
  }, []);

  const confirmDeleteItem = () => {
    setAgendaItems(prev => prev.filter(i => i.id !== confirmDelete.id));
    setConfirmDelete({ isOpen: false, type: null, id: null });
  };

  const startEditItem = (item) => {
    setEditingItem(item);
    setCurrentView('addItem');
  };

  // ─── Goal handlers ───────────────────────────────────────────
  const addGoal = useCallback((goalData) => {
    const { checkpoints = [], ...fields } = goalData;
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const steps = checkpoints.map(step => ({ ...step, id: crypto.randomUUID(), goalId: id, createdAt }));
    setGoals(prev => [...prev, { ...fields, id, createdAt, updatedAt: createdAt }]);
    setGoalCheckpoints(prev => [...prev, ...steps]);
    setCurrentView('main');
    setActiveTab('metas');
  }, []);

  const updateGoal = useCallback((goalData) => {
    const { checkpoints = [], ...rest } = goalData;
    setGoals(prev => prev.map(g =>
      g.id === rest.id ? { ...g, ...rest, updatedAt: new Date().toISOString() } : g
    ));
    // Replace all checkpoints for this goal with the new ones
    setGoalCheckpoints(prev => {
      const others = prev.filter(c => c.goalId !== rest.id);
      const updated = checkpoints.map((c, idx) => ({
        ...c,
        id: c.id || `cp_${Date.now()}_${idx}`,
        goalId: rest.id,
        createdAt: c.createdAt || new Date().toISOString(),
      }));
      return [...others, ...updated];
    });
    setEditingGoal(null);
    setCurrentView('main');
  }, []);

  const deleteGoal = useCallback((id) => {
    setConfirmDelete({ isOpen: true, type: 'goal', id });
  }, []);

  const confirmDeleteGoal = () => {
    setGoals(prev => prev.filter(g => g.id !== confirmDelete.id));
    setGoalCheckpoints(prev => prev.filter(c => c.goalId !== confirmDelete.id));
    setConfirmDelete({ isOpen: false, type: null, id: null });
  };

  const startEditGoal = (goal) => {
    const checks = goalCheckpoints.filter(c => c.goalId === goal.id);
    setEditingGoal({ ...goal, checkpoints: checks });
    setCurrentView('addGoal');
  };

  const startViewGoalProgress = (goalId) => {
    setViewingGoalId(goalId);
    setCurrentView('goalProgress');
  };

  const toggleCheckpoint = useCallback((checkpointId) => {
    setGoalCheckpoints(prev => prev.map(c => 
      c.id === checkpointId ? { ...c, isCompleted: !c.isCompleted } : c
    ));
  }, []);

  // ─── Navigation helpers ──────────────────────────────────────
  const goAddItem = () => { setEditingItem(null); setCurrentView('addItem'); };
  const goAddGoal = () => { setEditingGoal(null); setCurrentView('addGoal'); };
  const goMain = () => { setEditingItem(null); setEditingGoal(null); setCurrentView('main'); };
  const goCalendar = () => setCurrentView('calendar');
  const goShoppingSettings = () => setCurrentView('shoppingSettings');
  const changeShoppingList = (action) => setShoppingList(previous => updateShoppingList(previous, action));
  const saveItemType = (type) => {
    setItemTypes(previous => previous.some(item => item.id === type.id)
      ? previous.map(item => item.id === type.id ? type : item)
      : [...previous, type]);
  };
  const deleteItemType = (typeId, replacementId) => {
    setItemTypes(previous => previous.filter(type => type.id !== typeId));
    setAgendaItems(previous => previous.map(item => (item.itemType || 'task') === typeId
      ? { ...item, itemType: replacementId }
      : item));
  };

  // ─── Sorting: pending first, then by priority ─────────────────
  const sortedItems = [...agendaItems].sort((a, b) => {
    // completed go to bottom
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
    const order = { urgent: 0, normal: 1, no_rush: 2, annotation: 3 };
    return (order[a.priority] ?? 1) - (order[b.priority] ?? 1);
  });

  if (loadError) return <p role="alert">No se pudo abrir la agenda guardada en este navegador.</p>;
  if (!isLoaded) return <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh' }} />;

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh' }}>
      {saveError && <p role="alert">No se pudieron guardar los últimos cambios de Agenda en este navegador.</p>}
      {currentView === 'main' && (
        <AgendaMainView
          items={sortedItems}
          itemTypes={itemTypes}
          goals={goals}
          goalCheckpoints={goalCheckpoints}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onAddItem={goAddItem}
          onAddGoal={goAddGoal}
          onToggleItem={toggleItem}
          onEditItem={startEditItem}
          onDeleteItem={deleteItem}
          onEditGoal={startEditGoal}
          onDeleteGoal={deleteGoal}
          onViewGoalProgress={startViewGoalProgress}
          expandedSections={expandedSections}
          onToggleSection={toggleSection}
          onCalendarClick={goCalendar}
          onSettingsClick={() => setCurrentView('types')}
          onShoppingSettingsClick={goShoppingSettings}
          shoppingContent={<AgendaShoppingListView list={shoppingList} onChange={changeShoppingList} onSettings={goShoppingSettings} />}
        />
      )}
      {currentView === 'goalProgress' && (
        <AgendaMainView
          items={sortedItems}
          goals={goals}
          goalCheckpoints={goalCheckpoints}
          activeTab={activeTab}
          viewingGoalId={viewingGoalId}
          isViewingProgress={true}
          onToggleCheckpoint={toggleCheckpoint}
          onBack={goMain}
          onEditGoal={startEditGoal}
          expandedSections={expandedSections}
          onToggleSection={toggleSection}
        />
      )}
      {currentView === 'addItem' && (
        <AgendaAddItemView
          editItem={editingItem}
          itemTypes={itemTypes}
          onSave={editingItem ? updateItem : addItem}
          onCancel={goMain}
        />
      )}
      {currentView === 'addGoal' && (
        <AgendaAddGoalView
          editGoal={editingGoal}
          onSave={editingGoal ? updateGoal : addGoal}
          onCancel={goMain}
        />
      )}
      {currentView === 'calendar' && (
        <AgendaCalendarView
          items={agendaItems}
          itemTypes={itemTypes}
          onToggleItem={toggleItem}
          onBack={goMain}
        />
      )}
      {currentView === 'types' && (
        <AgendaTypesSettingsView types={itemTypes} items={agendaItems} onSave={saveItemType} onDelete={deleteItemType} onBack={goMain} />
      )}
      {currentView === 'shoppingSettings' && (
        <AgendaShoppingSettingsView categories={shoppingList.categories} onChange={changeShoppingList} onBack={goMain} />
      )}

      {/* MODAL DE CONFIRMACIÓN */}
      <ConfirmModal 
        isOpen={confirmDelete.isOpen}
        title="¿Eliminar?"
        message={confirmDelete.type === 'item' ? "¿Estás seguro de eliminar este pendiente?" : "¿Estás seguro de eliminar esta meta y sus objetivos?"}
        onConfirm={confirmDelete.type === 'item' ? confirmDeleteItem : confirmDeleteGoal}
        onCancel={() => setConfirmDelete({ isOpen: false, type: null, id: null })}
      />
    </div>
  );
}
