// ============================================================================
// Edge function delete-user — Direito à eliminação (seção 4.3.4 do artigo)
// ----------------------------------------------------------------------------
// Conformidade:
//   LGPD art. 18, VI         — eliminação dos dados tratados com consentimento
//   LGPD art. 18, IX         — revogação do consentimento
//   ISO/IEC 27002:2022 8.10  — exclusão de informações
//
// Executa com privilégios de service_role (SUPABASE_SERVICE_ROLE_KEY isolada
// em variável de ambiente server-side — nunca exposta ao cliente).
// A remoção do registro em auth.users desencadeia CASCADE DELETE em todas as
// tabelas dependentes (foreign keys ON DELETE CASCADE), eliminando perfis de
// saúde, avaliações, fotos, mensagens e papéis do titular em uma única
// operação atômica.
// ============================================================================
import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14";

serve(async (req) => {
  // 1. Autenticação: valida o JWT do solicitante — apenas o próprio titular
  //    (ou um admin) pode disparar a eliminação da conta.
  const authHeader = req.headers.get("Authorization")!;
  const supabaseAuth = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Não autorizado" }), { status: 401 });
  }

  const { userId, userType } = await req.json();
  if (user.id !== userId /* && !isAdmin(user) */) {
    return new Response(JSON.stringify({ error: "Proibido" }), { status: 403 });
  }

  // 2. Cliente administrativo (service_role): necessário para operar em
  //    auth.users. A chave NUNCA chega ao front-end (isolamento de segredos —
  //    ISO/IEC 27002:2022 8.4, segurança do código).
  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);

  // 3. Cancela assinatura ativa no Stripe — previne cobrança futura sem
  //    consentimento (LGPD art. 8º, §5º: revogação a qualquer momento).
  const { data: customer } = await supabaseAdmin
    .from("customers").select("stripe_subscription_id")
    .eq("user_id", userId).maybeSingle();
  if (customer?.stripe_subscription_id) {
    await stripe.subscriptions.cancel(customer.stripe_subscription_id);
  }

  // 4. Para nutricionistas e marmitarias: desvincula a conta Stripe Connect
  //    usada nos repasses (split de pagamento).
  if (userType === "nutritionist" || userType === "restaurant") {
    const table = userType === "nutritionist" ? "nutritionists" : "restaurants";
    const { data: row } = await supabaseAdmin
      .from(table).select("stripe_account_id")
      .eq("user_id", userId).maybeSingle();
    if (row?.stripe_account_id) {
      await stripe.accounts.del(row.stripe_account_id);
    }
  }

  // 5. Eliminação em cascata: remover o usuário em auth.users propaga o
  //    DELETE a todas as tabelas com FK ON DELETE CASCADE
  //    (customer_health_profiles, nutritional_assessments, body_photos,
  //    user_roles etc.) — atendendo integralmente ao art. 18, VI da LGPD.
  const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (deleteError) {
    return new Response(JSON.stringify({ error: deleteError.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true }), { status: 200 });
});
