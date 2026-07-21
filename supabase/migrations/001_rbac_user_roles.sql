-- ============================================================================
-- Migração 001 — RBAC por tabela dedicada (seção 4.3.1 do artigo)
-- ----------------------------------------------------------------------------
-- Conformidade:
--   LGPD art. 46            — medidas de segurança técnicas e administrativas
--   ISO/IEC 27002:2022 5.15 — controle de acesso
--   ISO/IEC 27002:2022 8.3  — restrição de acesso à informação
--
-- Decisão de projeto: os papéis ficam em tabela DEDICADA (user_roles), e não
-- como coluna na tabela de perfil. Isso elimina o antipadrão em que um usuário
-- que consiga atualizar o próprio registro (ex.: via UPDATE no perfil) poderia
-- escalar privilégios atribuindo-se o papel 'admin'.
-- ============================================================================

-- Enumeração dos papéis do ecossistema Inootri (princípio do menor privilégio)
CREATE TYPE public.app_role AS ENUM
  ('admin', 'nutritionist', 'restaurant', 'customer', 'affiliate');

-- Tabela dedicada de papéis: um usuário pode acumular papéis, mas cada
-- combinação (user_id, role) é única. ON DELETE CASCADE garante que a
-- eliminação do usuário (art. 18, VI) remova também seus papéis.
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

-- RLS habilitado: nem mesmo usuários autenticados enxergam papéis alheios
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.user_roles TO authenticated;

-- Função de verificação de papel.
-- SECURITY DEFINER: executa com os privilégios do dono da função, evitando
-- recursão infinita quando políticas RLS da própria user_roles precisarem
-- consultar papéis. STABLE permite cache dentro da mesma consulta.
-- SET search_path = public previne sequestro de schema (search path hijacking).
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
