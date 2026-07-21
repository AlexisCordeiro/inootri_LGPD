// ============================================================================
// ProtectedRoute — RBAC na camada de apresentação (seção 4.3.3 do artigo)
// ----------------------------------------------------------------------------
// Conformidade:
//   LGPD art. 46            — medidas de segurança
//   ISO/IEC 27002:2022 8.3  — restrição de acesso à informação
//
// Replica no front-end o RBAC imposto pelo banco (RLS): rotas privilegiadas
// só são renderizadas para usuários com o papel exigido. Importante: esta é
// uma camada de USABILIDADE/defesa em profundidade — a garantia efetiva de
// acesso está nas políticas RLS do PostgreSQL (ver migração 002), de modo que
// burlar o front-end não expõe dados.
// ============================================================================
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import type { ReactNode } from "react";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: "admin" | "nutritionist" | "restaurant" | "customer" | "affiliate";
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, loading, rolesLoaded, hasRole } = useAuth();

  // Aguarda a resolução da sessão antes de decidir
  if (loading) return <LoadingSpinner label="Carregando..." />;

  // Sem sessão autenticada → redireciona ao login
  if (!user) return <Navigate to="/auth" replace />;

  // Evita renderização prematura de UI privilegiada: só decide DEPOIS que os
  // papéis do usuário foram completamente carregados da tabela user_roles.
  if (requiredRole && !rolesLoaded) {
    return <LoadingSpinner label="Verificando permissões..." />;
  }

  // Papel exigido ausente → rota não autorizada (menor privilégio)
  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
