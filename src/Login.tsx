import { useState, type SyntheticEvent } from 'react'

export interface AsesorSesion {
  id: string
  nombre: string
}

interface Props {
  onLogin: (asesor: AsesorSesion) => void
}

export function Login({ onLogin }: Props) {
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function manejarSubmit(e: SyntheticEvent) {
    e.preventDefault()
    if (!usuario.trim() || !clave) return

    setCargando(true)
    setError('')
    try {
      const res = await fetch('./auth.php?accion=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: usuario.trim(), clave }),
      })
      const json = (await res.json()) as {
        ok: boolean
        usuario?: AsesorSesion
        mensaje?: string
      }
      if (!res.ok || !json.ok || !json.usuario) {
        throw new Error(json.mensaje ?? 'No se pudo iniciar sesión')
      }
      onLogin(json.usuario)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div
      style={{
        height: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f3f4f6',
        padding: 16,
      }}
    >
      <form
        onSubmit={manejarSubmit}
        style={{
          width: '100%',
          maxWidth: 340,
          background: '#fff',
          padding: 24,
          borderRadius: 12,
          border: '1px solid #e5e7eb',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <h2 style={{ margin: 0 }}>CRM Snoopy</h2>
        <input
          type="text"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          placeholder="Usuario (ej. jose)"
          autoComplete="username"
          style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }}
        />
        <input
          type="password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          placeholder="Contraseña"
          autoComplete="current-password"
          style={{ padding: 10, borderRadius: 6, border: '1px solid #d1d5db' }}
        />
        {error && <p style={{ color: '#dc2626', fontSize: 13, margin: 0 }}>{error}</p>}
        <button
          type="submit"
          disabled={cargando}
          style={{
            padding: 10,
            borderRadius: 6,
            border: 'none',
            background: '#2563eb',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 15,
          }}
        >
          {cargando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}