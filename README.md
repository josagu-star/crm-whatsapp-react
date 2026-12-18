# Panel CRM WhatsApp Business (React + TypeScript)

Interfaz web adaptable a móvil para atención de conversaciones de WhatsApp Business (Meta Cloud API), conectada a un backend REST en PHP.

## Funcionalidades
- Autenticación de asesores mediante sesiones PHP (`auth.php`) sin exponer tokens en el navegador.
- Listado y filtrado de conversaciones (`abiertas`, `pendiente`, `en_atencion`, `cerrada`, `todas`).
- Chat en vivo con polling incremental (`desde_id`), pausa automática cuando la pestaña está oculta y envío optimista de mensajes.
- Acciones de asesor: tomar conversación, enviar respuesta y cerrar con despedida automática.
- Panel integrado de consulta de perfil de cliente por documento.
- Diseño responsive: 3 columnas en escritorio y navegación por pestañas en celular.

## Stack
- **Frontend:** React, TypeScript, Vite
- **Backend puente:** PHP (sesiones + integración directa con API REST del CRM)

### Vista de escritorio
![Vista de escritorio del panel CRM](docs/panel-escritorio.jpg)

### Vista móvil
<img src="docs/panel-movil.jpg" alt="Vista móvil del panel CRM" width="320" />

## Ejecución local
```bash
npm install
cp .env.example .env.local
# Configura VITE_CRM_API_TOKEN y VITE_CRM_TARGET en .env.local
npm run dev

```