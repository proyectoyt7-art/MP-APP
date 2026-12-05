export const defaultAgendaItemTypes = [
  { id: 'task', name: 'Tarea', emoji: '✓', color: '#64748b' },
  { id: 'appointment', name: 'Cita', emoji: '🩺', color: '#0284c7' },
  { id: 'meeting', name: 'Reunión', emoji: '👥', color: '#7c3aed' },
  { id: 'reminder', name: 'Recordatorio', emoji: '🔔', color: '#d97706' }
];

export function agendaItemTypeStyle(type, stronger = false) {
  if (!/^#[0-9a-f]{6}$/i.test(type?.color)) return {};
  return {
    backgroundColor: `${type.color}${stronger ? '33' : '24'}`,
    borderColor: `${type.color}${stronger ? '80' : '33'}`
  };
}
export const agendaTypeColors = [
  { name: 'Rojo', value: '#dc2626' },
  { name: 'Naranja', value: '#d97706' },
  { name: 'Amarillo', value: '#eab308' },
  { name: 'Verde', value: '#16a34a' },
  { name: 'Celeste', value: '#0284c7' },
  { name: 'Azul', value: '#2563eb' },
  { name: 'Morado', value: '#7c3aed' },
  { name: 'Rosa', value: '#db2777' },
  { name: 'Gris', value: '#64748b' }
];

