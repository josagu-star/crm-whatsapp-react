import { useState, type SyntheticEvent } from 'react'

interface PerfilCliente {
  NOMBRE: string
  CEDULA: string
  EMAIL: string
  CELULAR: string
}

interface RespuestaApi {
  Data?: PerfilCliente[]
}

export function ConsultaPerfil() {
  const [cedula, setCedula] = useState('')
  const [perfil, setPerfil] = useState<PerfilCliente | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function buscar(e: SyntheticEvent) {
    e.preventDefault()
    const limpia = cedula.trim()
    if (!limpia) return

    setCargando(true)
    setError('')
    setPerfil(null)

    try {
      const res = await fetch('./api-perfil.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ NIT_CEDULACNS: limpia }),
      })
      if (!res.ok) throw new Error(`Error HTTP ${res.status}`)
      const json = (await res.json()) as RespuestaApi
      const primero = json.Data?.[0] ?? null
      if (!primero) {
        setError('No se encontró cliente con esa cédula.')
      } else {
        setPerfil(primero)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error consultando perfil')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div>
      <form onSubmit={buscar} style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <input
          type="text"
          value={cedula}
          onChange={(e) => setCedula(e.target.value)}
          placeholder="Cédula / NIT..."
          style={{ flex: 1, padding: '8px 10px', borderRadius: 6, border: '1px solid #d1d5db' }}
        />
        <button
          type="submit"
          disabled={cargando}
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: 'none',
            background: '#2563eb',
            color: '#fff',
            cursor: 'pointer',
          }}
        >
          {cargando ? '...' : 'Buscar'}
        </button>
      </form>

      {error && <p style={{ color: '#dc2626', fontSize: 13 }}>{error}</p>}

      {perfil && (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid #e5e7eb',
            background: '#f9fafb',
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          <div><strong>Nombre:</strong> {perfil.NOMBRE}</div>
          <div><strong>Cédula:</strong> {perfil.CEDULA}</div>
          <div><strong>Email:</strong> {perfil.EMAIL}</div>
          <div><strong>Celular:</strong> {perfil.CELULAR}</div>
        </div>
      )}
    </div>
  )
}