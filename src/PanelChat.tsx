import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import {
  cerrarConversacion,
  enviarMensaje,
  listarMensajes,
  tomarConversacion,
} from './apiCrm'
import type { Conversacion, Mensaje } from './tipos'

interface Props {
  conversacion: Conversacion
  asesorId: string
  asesorNombre: string
  onCambioEstado: () => void
}

function formatearHora(fechaIso: string | null): string {
  if (!fechaIso) return ''
  const d = new Date(fechaIso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
}

function palomitas(estado: string | null): string {
  if (estado === 'enviando') return '⏳'
  if (estado === 'read') return '✓✓'
  if (estado === 'delivered') return '✓✓'
  if (estado === 'sent' || estado === 'enviado') return '✓'
  if (estado === 'failed') return '⚠'
  return ''
}

export function PanelChat({ conversacion, asesorId, asesorNombre, onCambioEstado }: Props) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [recargaChat, setRecargaChat] = useState(0)
  const ultimoIdRef = useRef(0)
  const finRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let activo = true

    async function cargar() {
      try {
        const data = await listarMensajes(conversacion.id, ultimoIdRef.current)
        if (!activo) return

        ultimoIdRef.current = data.ultimo_id

        setMensajes((prev) => {
          const porId = new Map(data.estados_entrega.map((e) => [e.id, e.estado_entrega]))
          const actualizados = prev.map((m) =>
            porId.has(m.id) ? { ...m, estado_entrega: porId.get(m.id) ?? m.estado_entrega } : m,
          )
          const ids = new Set(actualizados.map((m) => m.id))
          const nuevos = data.mensajes.filter((m) => !ids.has(m.id))
          return nuevos.length > 0 ? [...actualizados, ...nuevos] : actualizados
        })
        setError('')
      } catch (err) {
        if (!activo) return
        setError(err instanceof Error ? err.message : 'Error cargando mensajes')
      } finally {
        if (activo) setCargando(false)
      }
    }

    cargar()
  const timer = window.setInterval(() => {
    if (!document.hidden) cargar()
  }, 3000)
  function alVolver() {
    if (!document.hidden) cargar()
  }
  document.addEventListener('visibilitychange', alVolver)
  return () => {
    activo = false
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', alVolver)
  }
  
  }, [conversacion.id, recargaChat])

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes.length])

  async function manejarTomar() {
    setOcupado(true)
    setError('')
    try {
      await tomarConversacion(conversacion.id, asesorId, asesorNombre)
      onCambioEstado()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo tomar la conversación')
    } finally {
      setOcupado(false)
    }
  }

  async function manejarCerrar() {
    setOcupado(true)
    setError('')
    try {
      await cerrarConversacion(conversacion.id, asesorId, true)
      onCambioEstado()
      setRecargaChat((n) => n + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cerrar la conversación')
    } finally {
      setOcupado(false)
    }
  }

async function manejarEnviar(e: SyntheticEvent) {
  e.preventDefault()
  const limpio = texto.trim()
  if (!limpio || ocupado) return

  const tempId = -Date.now()
  const temporal: Mensaje = {
    id: tempId,
    direccion: 'saliente',
    autor: 'asesor',
    texto: limpio,
    tipo: 'text',
    estado_entrega: 'enviando',
    fecha: new Date().toISOString(),
  }

  setMensajes((prev) => [...prev, temporal])
  setTexto('')
  setError('')
  setOcupado(true)

  try {
    const idReal = await enviarMensaje(conversacion.id, asesorId, limpio)
    if (idReal) {
      ultimoIdRef.current = Math.max(ultimoIdRef.current, idReal)
      setMensajes((prev) =>
        prev.map((m) =>
          m.id === tempId ? { ...m, id: idReal, estado_entrega: 'enviado' } : m,
        ),
      )
    } else {
      setMensajes((prev) => prev.filter((m) => m.id !== tempId))
      setRecargaChat((n) => n + 1)
    }
    onCambioEstado()
  } catch (err) {
    setMensajes((prev) => prev.filter((m) => m.id !== tempId))
    setTexto(limpio)
    setError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje')
  } finally {
    setOcupado(false)
  }
}

  const esMia =
    conversacion.estado === 'en_atencion' && conversacion.asesor_id === asesorId

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          borderBottom: '1px solid #e5e7eb',
          paddingBottom: 10,
          marginBottom: 12,
        }}
      >
        <div>
          <h3 style={{ margin: 0 }}>
            Chat #{conversacion.id} — {conversacion.nombre ?? conversacion.wa_id}
          </h3>
          <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
            WA ID: {conversacion.wa_id} · Estado: <strong>{conversacion.estado}</strong>
            {conversacion.asesor_nombre ? ` · Asesor: ${conversacion.asesor_nombre}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {conversacion.estado === 'pendiente' && (
            <button
              onClick={manejarTomar}
              disabled={ocupado}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                border: 'none',
                background: '#2563eb',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              Tomar conversación
            </button>
          )}
          {conversacion.estado === 'en_atencion' && (
            <button
              onClick={manejarCerrar}
              disabled={ocupado}
              style={{
                padding: '8px 14px',
                borderRadius: 6,
                border: 'none',
                background: '#dc2626',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              Cerrar conversación
            </button>
          )}
        </div>
      </div>

      {error && <p style={{ color: '#dc2626', fontSize: 13, marginTop: 0 }}>{error}</p>}

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: 12,
          background: '#f9fafb',
          borderRadius: 8,
          border: '1px solid #e5e7eb',
        }}
      >
        {cargando && mensajes.length === 0 && (
          <p style={{ color: '#666', fontSize: 14 }}>Cargando mensajes...</p>
        )}

        {!cargando && mensajes.length === 0 && (
          <p style={{ color: '#666', fontSize: 14 }}>Esta conversación no tiene mensajes.</p>
        )}

        {mensajes.map((m) => {
          const esSaliente = m.direccion === 'saliente'
          return (
            <div
              key={m.id}
              style={{
                alignSelf: esSaliente ? 'flex-end' : 'flex-start',
                maxWidth: '75%',
                padding: '8px 12px',
                borderRadius: 10,
                background: esSaliente ? '#dcfce7' : '#fff',
                border: '1px solid #e5e7eb',
                whiteSpace: 'pre-wrap',
                fontSize: 14,
              }}
            >
              <div style={{ fontSize: 11, color: '#666', marginBottom: 3 }}>
                {m.autor}
              </div>
              <div>{m.texto}</div>
              <div
                style={{
                  fontSize: 11,
                  color: m.estado_entrega === 'read' ? '#2563eb' : '#666',
                  textAlign: 'right',
                  marginTop: 4,
                }}
              >
                {formatearHora(m.fecha)} {esSaliente ? palomitas(m.estado_entrega) : ''}
              </div>
            </div>
          )
        })}
        <div ref={finRef} />
      </div>

      {/* Caja para responder */}
      <div style={{ marginTop: 12 }}>
        {esMia ? (
          <form onSubmit={manejarEnviar} style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escribe tu respuesta para WhatsApp..."
              disabled={ocupado}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #d1d5db',
                fontSize: 14,
              }}
            />
            <button
              type="submit"
              disabled={ocupado || !texto.trim()}
              style={{
                padding: '10px 18px',
                borderRadius: 8,
                border: 'none',
                background: '#16a34a',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              {ocupado ? 'Enviando...' : 'Enviar'}
            </button>
          </form>
        ) : (
          <p style={{ margin: 0, fontSize: 13, color: '#666' }}>
            {conversacion.estado === 'pendiente'
              ? 'Haz clic en "Tomar conversación" para responder al cliente.'
              : conversacion.estado === 'cerrada'
                ? 'Esta conversación está cerrada.'
                : `Esta conversación la atiende ${conversacion.asesor_nombre ?? conversacion.asesor_id}.`}
          </p>
        )}
      </div>
    </div>
  )
}