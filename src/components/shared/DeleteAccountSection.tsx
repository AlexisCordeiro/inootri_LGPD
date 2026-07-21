// ============================================================================
// DeleteAccountSection — UI do direito à eliminação (seções 4.2 e 4.3.4)
// ----------------------------------------------------------------------------
// Conformidade:
//   LGPD art. 18, VI — eliminação dos dados pessoais tratados com
//                      consentimento, por solicitação do titular
//   LGPD art. 9º     — transparência: o titular é informado das consequências
//
// A exclusão é IRREVERSÍVEL, por isso exige confirmação textual explícita
// ("DELETAR") — padrão que previne acionamento acidental sem criar atrito
// desproporcional (o direito deve ser gratuito e facilitado, art. 18, §5º).
// Acessível em: Perfil → Excluir conta.
// ============================================================================
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  userId: string;
  userType: "customer" | "nutritionist" | "restaurant";
}

export function DeleteAccountSection({ userId, userType }: Props) {
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();

  const handleDelete = async () => {
    // Confirmação explícita do titular antes da eliminação irreversível
    if (confirmText !== "DELETAR") return;
    setDeleting(true);

    // Sessão atual → o JWT do titular autoriza a edge function delete-user,
    // que valida a identidade e executa a eliminação em cascata (server-side)
    const { data: { session } } = await supabase.auth.getSession();
    await supabase.functions.invoke("delete-user", {
      headers: { Authorization: `Bearer ${session!.access_token}` },
      body: { userId, userType },
    });

    // Encerra a sessão local e retorna à página pública
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <section aria-label="Excluir conta">
      <h3>Excluir conta</h3>
      <p>
        Esta ação é permanente: todos os seus dados pessoais e de saúde serão
        eliminados, sua assinatura será cancelada e não haverá cobranças
        futuras (LGPD, art. 18, VI).
      </p>
      <label htmlFor="confirm">Digite DELETAR para confirmar:</label>
      <input
        id="confirm"
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
      />
      <button
        onClick={handleDelete}
        disabled={confirmText !== "DELETAR" || deleting}
      >
        {deleting ? "Excluindo..." : "Excluir minha conta"}
      </button>
    </section>
  );
}
