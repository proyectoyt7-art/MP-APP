'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { matchesLocalPassword, protectLocalPassword, readLocalSession, readLocalUsers } from '@/lib/localAccount';

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Clear error when switching modes
  useEffect(() => {
    setError('');
  }, [isRegister]);

  useEffect(() => {
    if (readLocalSession()) router.replace('/inicio');
  }, [router]);

  const handleAuth = async (event) => {
    event.preventDefault();
    setError('');
    const address = email.trim().toLowerCase();
    if (!address || !password || (isRegister && !name.trim())) {
      setError('Por favor completa todos los campos.');
      return;
    }
    setLoading(true);
    try {
      const users = readLocalUsers();
      const existing = users.find(user => user.email.toLowerCase() === address);
      if (isRegister && existing) {
        setError('Este correo ya está registrado en este navegador.');
        return;
      }
      if (!isRegister && !(await matchesLocalPassword(existing, password))) {
        setError('Correo o contraseña incorrectos.');
        return;
      }
      let user = existing;
      if (!user?.passwordHash) {
        user = await protectLocalPassword(existing || { id: crypto.randomUUID(), name: name.trim(), email: address }, password);
        const updated = existing ? users.map(item => item.id === user.id ? user : item) : [...users, user];
        localStorage.setItem('auth_users', JSON.stringify(updated));
      }
      localStorage.setItem('auth_session', JSON.stringify({
        isLoggedIn: true, userId: user.id, name: user.name, email: user.email, profileImage: user.profileImage
      }));
      router.push('/inicio');
    } catch {
      setError('No se pudo acceder al almacenamiento local del navegador.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      height: '100vh', 
      padding: '2rem',
      backgroundColor: 'var(--bg-color)' 
    }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '8px' }}>
          {isRegister ? 'Crear cuenta' : 'Bienvenido'}
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '16px' }}>
          {isRegister ? 'Únete a Mind Path hoy mismo' : 'Inicia sesión para continuar'}
        </p>
      </div>
      
      <form 
        onSubmit={handleAuth}
        style={{ 
          width: '100%', 
          maxWidth: '360px', 
          background: 'var(--card-bg)', 
          padding: '2.5rem', 
          borderRadius: '24px', 
          border: '1px solid var(--border-color)', 
          boxShadow: '0 10px 25px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}
      >
        {isRegister && (
          <div className="fade-in">
            <label style={labelStyle}>Nombre completo</label>
            <input 
              type="text" 
              placeholder="Tu nombre" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle} 
            />
          </div>
        )}
        
        <div>
          <label style={labelStyle}>Correo electrónico</label>
          <input 
            type="email" 
            placeholder="correo@ejemplo.com" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle} 
          />
        </div>
        
        <div>
          <label style={labelStyle}>Contraseña</label>
          <div style={{ position: 'relative' }}>
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle} 
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                padding: '4px'
              }}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              )}
            </button>
          </div>
        </div>

        {!isRegister && (
          <button 
            type="button"
            onClick={() => {
              setError('');
              setIsRecovery(true);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: '13px',
              fontWeight: '500',
              cursor: 'pointer',
              textAlign: 'right',
              marginTop: '-4px',
              marginBottom: '4px',
              paddingRight: '4px'
            }}
          >
            ¿Olvidaste tu contraseña?
          </button>
        )}

        {error && (
          <p style={{ color: '#ef4444', fontSize: '14px', margin: '4px 0', fontWeight: '500', textAlign: 'center' }}>
            {error}
          </p>
        )}
        
        <button 
          type="submit"
          disabled={loading}
          style={{ 
            marginTop: '1rem',
            backgroundColor: 'var(--text-main)', 
            color: 'var(--white)', 
            padding: '0.85rem', 
            borderRadius: '14px', 
            border: 'none',
            fontSize: '16px',
            fontWeight: '700', 
            cursor: 'pointer',
            transition: 'all 0.2s',
            opacity: loading ? 0.7 : 1
          }}
        >
          {loading ? 'Cargando...' : isRegister ? 'Registrarse' : 'Ingresar'}
        </button>

        <button 
          type="button"
          onClick={() => setIsRegister(!isRegister)}
          style={{
            background: 'none',
            border: 'none',
            color: '#6366f1',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            marginTop: '0.5rem',
            textAlign: 'center'
          }}
        >
          {isRegister ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
        </button>
      </form>

      {/* Recovery Flow Overlay */}
      {isRecovery && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '2rem'
        }}>
          <div className="fade-in" style={{
            backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '24px',
            width: '100%', maxWidth: '360px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
            border: '1px solid var(--border-color)'
          }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '8px' }}>Recuperar contraseña</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '1.5rem', lineHeight: '1.5' }}>
              Ingresa tu correo y te enviaremos instrucciones para restablecer tu cuenta.
            </p>
            
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={labelStyle}>Correo electrónico</label>
              <input 
                type="email" 
                placeholder="correo@ejemplo.com" 
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                style={inputStyle} 
              />
            </div>

            {recoveryMessage && (
              <p style={{ color: '#059669', fontSize: '14px', marginBottom: '1.5rem', fontWeight: '500', textAlign: 'center', backgroundColor: '#ecfdf5', padding: '12px', borderRadius: '12px' }}>
                {recoveryMessage}
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {!recoveryMessage && (
                <button 
                  onClick={() => {
                    if (!recoveryEmail) return alert('Ingresa un correo');
                    setRecoveryMessage('Las cuentas locales no tienen recuperación por correo. Usa el navegador donde creaste tu cuenta.');
                  }}
                  style={{
                    backgroundColor: 'var(--text-main)', color: 'white', padding: '12px',
                    borderRadius: '12px', border: 'none', fontWeight: '700', cursor: 'pointer'
                  }}
                >
                  Enviar enlace
                </button>
              )}
              <button 
                onClick={() => {
                  setIsRecovery(false);
                  setRecoveryMessage('');
                  setRecoveryEmail('');
                }}
                style={{
                  background: 'none', border: '1px solid var(--border-color)', padding: '12px',
                  borderRadius: '12px', color: 'var(--text-muted)', fontWeight: '600', cursor: 'pointer'
                }}
              >
                {recoveryMessage ? 'Cerrar' : 'Cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '13px',
  fontWeight: '600',
  color: 'var(--text-muted)',
  marginBottom: '6px',
  marginLeft: '4px'
};

const inputStyle = {
  width: '100%',
  padding: '12px 16px',
  border: '1px solid var(--border-color)',
  borderRadius: '12px',
  fontSize: '15px',
  outline: 'none',
  transition: 'border-color 0.2s',
  backgroundColor: '#f8fafc'
};
