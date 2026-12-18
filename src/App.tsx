import { useEffect, useState } from 'react'
import { listarConversaciones, type FiltroEstado } from './apiCrm'
import { ConsultaPerfil } from './ConsultaPerfil'
import { PanelChat } from './PanelChat'
import type { Conversacion } from './tipos'
import { Login, type AsesorSesion } from './Login'

const FILTROS: { valor: FiltroEstado; etiqueta: string }[] = [
  { valor: 'abiertas', etiqueta: 'Abiertas' },
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'en_atencion', etiqueta: 'En atención' },
  { valor: 'cerrada', etiqueta: 'Cerradas' },
  { valor: 'todas', etiqueta: 'Todas' },
]

export default function App() {
  const [filtro, setFiltro] = useState<FiltroEstado>('abiertas')
  const [conversaciones, setConversaciones] = useState<Conversacion[]>([])
  const [seleccionada, setSeleccionada] = useState<Conversacion | null>(null)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [vistaMovil, setVistaMovil] = useState<'lista' | 'chat' | 'perfil'>('lista')

const [asesor, setAsesor] = useState<AsesorSesion | null>(
  import.meta.env.DEV ? { id: '1', nombre: 'José Ángel' } : null,
)
const [verificando, setVerificando] = useState(!import.meta.env.DEV)

useEffect(() => {
  if (import.meta.env.DEV) return
  fetch('./auth.php?accion=yo')
    .then((r) => (r.ok ? r.json() : null))
    .then((json: { ok?: boolean; usuario?: AsesorSesion } | null) => {
      if (json?.ok && json.usuario) setAsesor(json.usuario)
    })
    .finally(() => setVerificando(false))
}, [])

  useEffect(() => {
    if (!asesor) return 
    let activo = true

    async function cargar() {
      try {
        const lista = await listarConversaciones(filtro)
        if (!activo) return
        setConversaciones(lista)
        setError('')
        setSeleccionada((prev) => {
          if (!prev) return null
          return lista.find((c) => c.id === prev.id) ?? prev
        })
      } catch (err) {
        if (!activo) return
        setError(err instanceof Error ? err.message : 'Error cargando conversaciones')
      }
    }

    cargar()
    const timer = window.setInterval(() => {
      if (!document.hidden) cargar()
    }, 5000)
    function alVolver() {
      if (!document.hidden) cargar()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      activo = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', alVolver)
    }
    
  }, [filtro, recarga, asesor])

  async function salir() {
  if (!import.meta.env.DEV) {
    await fetch('./auth.php?accion=logout', { method: 'POST' })
  }
  setAsesor(null)
}
if (verificando) return <p style={{ padding: 24 }}>Verificando sesión...</p>
if (!asesor) return <Login onLogin={setAsesor} />


  return (
    <>
      {/* Barra de pestañas solo visible en celular (<= 900px) */}
      <nav className="crm-tabs-movil">
        <button
          className={vistaMovil === 'lista' ? 'activa' : ''}
          onClick={() => setVistaMovil('lista')}
        >
          Chats ({conversaciones.length})
        </button>
        <button
          className={vistaMovil === 'chat' ? 'activa' : ''}
          onClick={() => setVistaMovil('chat')}
        >
          Chat
        </button>
        <button
          className={vistaMovil === 'perfil' ? 'activa' : ''}
          onClick={() => setVistaMovil('perfil')}
        >
          Perfil
        </button>
      </nav>

      <div className="crm-layout">
        {/* Columna 1: Lista de conversaciones */}
        <aside
          className={`crm-col ${vistaMovil !== 'lista' ? 'crm-col--oculta' : ''}`}
          style={{ borderRight: '1px solid #ddd', padding: 12, overflowY: 'auto' }}
        >
          <h3 style={{ marginTop: 0 }}>Conversaciones ({conversaciones.length})</h3>

<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, fontSize: 13 }}>
  <span>Asesor: <strong>{asesor.nombre}</strong></span>
  <button onClick={salir} style={{ fontSize: 12, cursor: 'pointer' }}>Salir</button>
</div>


          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                onClick={() => setFiltro(f.valor)}
                style={{
                  padding: '4px 8px',
                  fontSize: 12,
                  cursor: 'pointer',
                  borderRadius: 6,
                  border: '1px solid #ccc',
                  background: filtro === f.valor ? '#2563eb' : '#f3f4f6',
                  color: filtro === f.valor ? '#fff' : '#111',
                }}
              >
                {f.etiqueta}
              </button>
            ))}
          </div>

          {error && <p style={{ color: 'red', fontSize: 13 }}>{error}</p>}

          {conversaciones.length === 0 && !error && (
            <p style={{ color: '#666', fontSize: 14 }}>No hay conversaciones en este filtro.</p>
          )}

          {conversaciones.map((conv) => {
            const activa = seleccionada?.id === conv.id
            return (
              <div
                key={conv.id}
                onClick={() => {
                  setSeleccionada(conv)
                  setVistaMovil('chat')
                }}
                style={{
                  padding: 10,
                  marginBottom: 8,
                  borderRadius: 8,
                  cursor: 'pointer',
                  border: activa ? '2px solid #2563eb' : '1px solid #e5e7eb',
                  background: activa ? '#eff6ff' : '#fff',
                }}
              >
                <strong>{conv.nombre ?? conv.wa_id}</strong>
                <div style={{ fontSize: 12, color: '#555' }}>
                  #{conv.id} · {conv.estado}
                </div>
                <div style={{ fontSize: 13, marginTop: 4, color: '#333' }}>
                  {conv.ultimo_mensaje ?? 'Sin mensajes'}
                </div>
              </div>
            )
          })}
        </aside>

        {/* Columna 2: Chat activo */}
        <main
          className={`crm-col ${vistaMovil !== 'chat' ? 'crm-col--oculta' : ''}`}
          style={{ padding: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        >
          {seleccionada ? (
            <PanelChat
              key={seleccionada.id}
              conversacion={seleccionada}
              asesorId={asesor.id}
              asesorNombre={asesor.nombre}
              onCambioEstado={() => setRecarga((n) => n + 1)}
            />
          ) : (
            <p style={{ color: '#666' }}>Selecciona una conversación de la izquierda.</p>
          )}
        </main>

        {/* Columna 3: Panel de perfil */}
        <aside
          className={`crm-col ${vistaMovil !== 'perfil' ? 'crm-col--oculta' : ''}`}
          style={{ borderLeft: '1px solid #ddd', padding: 12, overflowY: 'auto' }}
        >
          <h3 style={{ marginTop: 0 }}>Perfil del cliente</h3>
          <ConsultaPerfil />
        </aside>
      </div>
    </>
  )
}