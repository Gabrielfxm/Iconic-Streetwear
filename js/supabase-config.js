// =========================================================================
// CONFIGURACIÓN DE SUPABASE CLOUD & CORREOS — ICONIC STREETWEAR
// =========================================================================
// Conectado al proyecto Supabase: iconic-streetwear (us-east-1)
// Nota: Se utiliza la clave pública (publishable key), segura para frontend.
// =========================================================================

window.ICONIC_SUPABASE_CONFIG = {
  url: 'https://kqlsedojozrkaagzbkun.supabase.co',
  anonKey: 'sb_publishable_ZTXJaTvZK8vgQ5S5pRQjwQ_FNsDCZ34'
};

// Configuración para enviar correo automático de confirmación al email del pedido:
// Opción 1 (Sin servidor): Crea una cuenta gratis en https://www.emailjs.com y pega tus 3 IDs.
// Opción 2 (Supabase Edge Function): Despliega `supabase/functions/send-order-email` con Resend y cambia `useSupabaseEdgeFunction` a `true`.
window.ICONIC_EMAIL_CONFIG = {
  storeOwnerEmail: 'ferreirasgabriel756@gmail.com', // Correo remitente/copia de la tienda
  useSupabaseEdgeFunction: false,
  emailjs: {
    serviceId: 'service_2d8a1vf',
    templateId: 'template_xnubsbq',
    publicKey: 'VO4kRz0rBP4Wn9iya'
  }
};
