export type EstadoConversacion = 'pendiente' | 'en_atencion' | 'cerrada'

export interface Conversacion {
  id: number
  wa_id: string
  nombre: string | null
  estado: EstadoConversacion
  asesor_id: string | null
  asesor_nombre: string | null
  ultimo_mensaje: string | null
  ultimo_mensaje_fecha: string | null
  ventana_24h_abierta: boolean
}

export interface Mensaje {
  id: number
  direccion: 'entrante' | 'saliente'
  autor: 'cliente' | 'bot' | 'asesor'
  texto: string
  tipo: string
  estado_entrega: string | null
  fecha: string | null
}