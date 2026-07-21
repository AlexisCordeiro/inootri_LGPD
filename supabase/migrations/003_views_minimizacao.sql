-- ============================================================================
-- Migração 003 — Minimização de dados por views públicas
-- (seção 4.3.2 do artigo)
-- ----------------------------------------------------------------------------
-- Conformidade:
--   LGPD art. 6º, III       — princípio da necessidade: tratamento limitado
--                             ao mínimo necessário para a finalidade
--   ISO/IEC 27002:2022 8.3  — restrição de acesso à informação
--
-- O marketplace do Inootri exibe nutricionistas para escolha do cliente.
-- Para essa finalidade, dados financeiros (stripe_account_id) são
-- DESNECESSÁRIOS — portanto a view pública simplesmente não os expõe.
-- ============================================================================

-- security_invoker = true: a view respeita as permissões (e políticas RLS)
-- de QUEM consulta, e não do dono da view — evitando bypass de RLS.
CREATE VIEW public.public_nutritionists
WITH (security_invoker = true) AS
SELECT id, user_id, full_name, crn, bio, avatar_url,
       specialties, is_active, can_do_assessments,
       consultation_price
FROM public.nutritionists
WHERE is_active = true;
-- stripe_account_id NÃO é exposto: identificador financeiro é irrelevante
-- para a decisão do cliente ao escolher um profissional.
