"use client"
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AgenteChatView } from '@/components/agente/AgenteChatView';
import { parseUserIntent } from '@/components/agente/agentEngine';
import { 
  readAgendaData, readFinanzasData,
  writeAgendaItem, writeFinanzasEntry 
} from '@/lib/agentHelpers';

export default function AgenteIAPage() {
  const router = useRouter();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: '¿Qué anotamos hoy? Puedo guardar tus pendientes o gastos rápidamente.' }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const handleSendMessage = (message) => {
    if (isTyping) return;
    setMessages(prev => [...prev, { role: 'user', content: message }]);
    setIsTyping(true);

    setTimeout(async () => {
      let reply;
      try {
        const { agendaItems } = readAgendaData();
        const { categories, subcategories } = readFinanzasData();
        const result = parseUserIntent(message, { agendaItems, categories, subcategories });
        if (result.intent === 'ADD_ITEM' && result.item) writeAgendaItem(result.item);
        if (result.intent === 'ADD_EXPENSE' && result.item) await writeFinanzasEntry(result.item);
        reply = result.reply;
      } catch {
        reply = 'No pude acceder a los datos locales del navegador. Puedes volver a intentarlo.';
      }
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
      setIsTyping(false);
    }, 600);
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-color)', minHeight: '100vh' }}>
      <header style={{ 
        padding: '1rem 1.25rem', 
        borderBottom: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-color)',
        display: 'flex', alignItems: 'center', gap: '12px'
      }}>
        <button 
          onClick={() => router.back()}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'flex' }}
        >
          <ArrowLeft size={24} color="var(--text-main)" />
        </button>
        <div style={{ 
          width: '32px', height: '32px', borderRadius: '10px', 
          backgroundColor: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 10px rgba(34,197,94,0.3)'
        }}>
          <span style={{ fontSize: '18px' }}>🤖</span>
        </div>
        <h1 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-main)', margin: 0 }}>Agente IA</h1>
      </header>

      <AgenteChatView 
        messages={messages} 
        onSendMessage={handleSendMessage} 
        isTyping={isTyping}
        customHeight="calc(100vh - 70px)"
      />
    </div>
  );
}
