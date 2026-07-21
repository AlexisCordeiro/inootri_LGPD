-- ============================================================================
-- Migração 002 — Row-Level Security sobre dados sensíveis de saúde
-- (seção 4.3.1 do artigo)
-- ----------------------------------------------------------------------------
-- Conformidade:
--   LGPD art. 6º, III       — princípio da necessidade (minimização)
--   LGPD art. 11, I         — consentimento específico para dados de saúde
--   LGPD art. 11, §4º       — vedação de compartilhamento com fim econômico
--   ISO/IEC 27002:2022 8.3  — restrição de acesso à informação
--
-- A tabela customer_health_profiles armazena condições de saúde, alergias,
-- restrições e medicamentos — dados SENSÍVEIS (LGPD art. 5º, II). As políticas
-- abaixo são avaliadas pelo próprio SGBD para CADA linha: o controle de acesso
-- não depende da camada de aplicação (defesa em profundidade).
-- ============================================================================

ALTER TABLE public.customer_health_profiles ENABLE ROW LEVEL SECURITY;

-- Política 1: o TITULAR tem acesso pleno (leitura/escrita) apenas ao próprio
-- perfil de saúde — operacionaliza os direitos de acesso e correção
-- (LGPD art. 18, I, II e III).
CREATE POLICY "Titular acessa seu próprio perfil de saúde"
ON public.customer_health_profiles
FOR ALL TO authenticated
USING (
  customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  )
);

-- Política 2: o NUTRICIONISTA lê o perfil clínico SOMENTE se houver vínculo
-- ativo com o cliente (customer_assignments.status = 'active').
-- O vínculo materializa o consentimento do titular ao escolher o profissional
-- (LGPD art. 11, II, 'a' — tutela da saúde por profissional habilitado).
-- Ao trocar de profissional, o vínculo anterior deixa de ser 'active' e o
-- acesso é revogado automaticamente pelo SGBD.
CREATE POLICY "Nutricionista com vínculo ativo lê perfil clínico"
ON public.customer_health_profiles
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM customer_assignments ca
    JOIN nutritionists n ON n.id = ca.nutritionist_id
    WHERE ca.customer_id = customer_health_profiles.customer_id
      AND n.user_id = auth.uid()
      AND ca.status = 'active'
  )
);

-- Observação: marmitarias NÃO possuem política de leitura sobre esta tabela.
-- O compartilhamento com marmitarias ocorre de forma PSEUDONIMIZADA, via
-- diet_plan_meals/diet_plans, sem exposição das condições clínicas
-- subjacentes (LGPD art. 11, §4º).
