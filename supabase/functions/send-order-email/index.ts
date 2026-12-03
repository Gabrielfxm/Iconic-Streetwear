// Supabase Edge Function: send-order-email
// Despliegue:
//   supabase secrets set RESEND_API_KEY=re_tu_clave
//   supabase functions deploy send-order-email --no-verify-jwt

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail = Deno.env.get('ORDER_FROM_EMAIL') || 'ICONIC Streetwear <onboarding@resend.dev>';

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Falta configurar RESEND_API_KEY en Supabase Secrets.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const {
      codigo_orden,
      cliente_nombre,
      cliente_email,
      cliente_ciudad,
      total_formateado,
      items_resumen,
      store_owner_email
    } = body;

    if (!cliente_email || !codigo_orden) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Faltan datos obligatorios (cliente_email, codigo_orden).' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const html = `
      <div style="font-family: Arial, sans-serif; background:#09090e; color:#ffffff; padding:28px; border-radius:14px; max-width:560px; margin:auto;">
        <h2 style="margin:0 0 8px;">ICONIC STREETWEAR</h2>
        <p style="color:#a0a0b5; margin:0 0 20px;">Confirmación de Pedido #${codigo_orden}</p>
        <p>Hola <strong>${cliente_nombre || 'Cliente'}</strong>,</p>
        <p>Hemos recibido tu orden correctamente. Aquí tienes el resumen:</p>
        <div style="background:#141422; padding:16px; border-radius:10px; margin:16px 0;">
          <p style="margin:4px 0;"><strong>Código de orden:</strong> #${codigo_orden}</p>
          <p style="margin:4px 0;"><strong>Destino:</strong> ${cliente_ciudad || 'República Dominicana'}</p>
          <p style="margin:4px 0;"><strong>Prendas:</strong> ${items_resumen || ''}</p>
          <p style="margin:8px 0 0; font-size:18px;"><strong>Total:</strong> ${total_formateado || ''}</p>
        </div>
        <p style="color:#a0a0b5; font-size:13px;">Atención directa por WhatsApp: +1 (829) 485-7677</p>
      </div>
    `;

    const recipients = [cliente_email];
    if (store_owner_email && store_owner_email !== cliente_email) {
      recipients.push(store_owner_email);
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: recipients,
        subject: `Confirmación de tu pedido #${codigo_orden} — ICONIC Streetwear`,
        html
      })
    });

    const resendData = await resendRes.json();
    if (!resendRes.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: resendData?.message || 'Error enviando con Resend' }),
        { status: resendRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, id: resendData.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
