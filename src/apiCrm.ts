import type { Conversacion, Mensaje } from './tipos'

export type FiltroEstado = 'abiertas' | 'pendiente' | 'en_atencion' | 'cerrada' | 'todas'

export interface EstadoEntrega {
  id: number
  estado_entrega: string
  error_entrega: string | null
}

export interface ResultadoMensajes {
  mensajes: Mensaje[]
  ultimo_id: number
  estados_entrega: EstadoEntrega[]
}

const ES_DEV = import.meta.env.DEV

function construirUrl(accion: string, params?: Record<string, string | number>): string {
  const qs = new URLSearchParams()
  if (!ES_DEV) qs.set('accion', accion)
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      qs.set(k, String(v))
    }
  }
  const query = qs.toString()
  return ES_DEV
    ? `/api-crm/${accion}.php${query ? `?${query}` : ''}`
    : `./api-crm.php${query ? `?${query}` : ''}`
}

function cabecerasAuth(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra }
  if (ES_DEV) {
    const token = import.meta.env.VITE_CRM_API_TOKEN as string | undefined
    if (!token) throw new Error('Falta VITE_CRM_API_TOKEN en .env.local')
    headers.Authorization = `Bearer ${token}`
  }
  return headers
}

export async function listarConversaciones(estado: FiltroEstado): Promise<Conversacion[]> {
  const res = await fetch(construirUrl('conversaciones', { estado, limite: 50 }), {
    headers: cabecerasAuth(),
  })
  const json = (await res.json()) as {
    ok: boolean
    conversaciones?: Conversacion[]
    mensaje?: string
  }
  if (!res.ok || !json.ok) throw new Error(json.mensaje ?? `Error HTTP ${res.status}`)
  return json.conversaciones ?? []
}

export async function listarMensajes(
  conversacionId: number,
  desdeId = 0,
): Promise<ResultadoMensajes> {
  const res = await fetch(
    construirUrl('mensajes', { conversacion_id: conversacionId, desde_id: desdeId }),
    { headers: cabecerasAuth() },
  )
  const json = (await res.json()) as {
    ok: boolean
    mensajes?: Mensaje[]
    ultimo_id?: number
    estados_entrega?: EstadoEntrega[]
    mensaje?: string
  }
  if (!res.ok || !json.ok) throw new Error(json.mensaje ?? `Error HTTP ${res.status}`)
  return {
    mensajes: json.mensajes ?? [],
    ultimo_id: json.ultimo_id ?? desdeId,
    estados_entrega: json.estados_entrega ?? [],
  }
}

async function postCrm<T>(accion: string, cuerpo: Record<string, unknown>): Promise<T> {
  const res = await fetch(construirUrl(accion), {
    method: 'POST',
    headers: cabecerasAuth({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(cuerpo),
  })
  const json = (await res.json()) as { ok: boolean; mensaje?: string } & T
  if (!res.ok || !json.ok) throw new Error(json.mensaje ?? `Error HTTP ${res.status}`)
  return json
}

export async function tomarConversacion(
  conversacionId: number,
  asesorId: string,
  asesorNombre: string,
): Promise<void> {
  await postCrm('tomar', {
    conversacion_id: conversacionId,
    asesor_id: asesorId,
    asesor_nombre: asesorNombre,
  })
}

export async function enviarMensaje(
  conversacionId: number,
  asesorId: string,
  texto: string,
): Promise<number | undefined> {
  const res = await postCrm<{ mensaje_id?: number }>('enviar', {
    conversacion_id: conversacionId,
    asesor_id: asesorId,
    texto,
  })
  return res.mensaje_id
}

export async function cerrarConversacion(
  conversacionId: number,
  asesorId: string,
  despedida = true,
): Promise<void> {
  await postCrm('cerrar', {
    conversacion_id: conversacionId,
    asesor_id: asesorId,
    despedida,
  })
}