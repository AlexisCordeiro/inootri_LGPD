# inootri — Arquitetura de Software Aderente à LGPD

Artefatos de código do TCC **"Arquitetura de Software Aderente à LGPD para Plataformas de Nutrição e Bem-Estar: um Estudo de Caso no Inootri"**.

- **Autor:** Aléxis Abner Cordeiro da Silva — Graduando em Engenharia de Software (UNINTER)
- **Orientador:** Allan Christian Krainski Ferrari
- **Plataforma:** [Inootri](https://inootri.com) — SaaS que conecta clientes, nutricionistas e marmitarias *fitness*

## Sobre este repositório

Este repositório reúne, **comentados e vinculados aos artigos da LGPD (Lei nº 13.709/2018) e aos controles da ABNT NBR ISO/IEC 27002:2022**, os artefatos de código apresentados na seção 4 do artigo. São trechos extraídos do código em produção do Inootri que demonstram a materialização dos princípios de *Privacy by Design* (Cavoukian, 2009) na arquitetura em cinco camadas.

## Estrutura

```
inootri_LGPD/
├── docs/
│   ├── TCC_Inootri_LGPD_v3.docx      # Artigo completo (ABNT)
│   ├── TCC_Inootri_LGPD_v3.pdf       # Versão PDF
│   └── figuras/                      # Figuras 1–3 do artigo
├── supabase/
│   ├── migrations/
│   │   ├── 001_rbac_user_roles.sql   # RBAC por tabela dedicada + SECURITY DEFINER
│   │   ├── 002_rls_dados_sensiveis.sql # Políticas RLS sobre dados de saúde
│   │   └── 003_views_minimizacao.sql # Minimização por views públicas
│   └── functions/
│       └── delete-user/index.ts      # Direito à eliminação (art. 18, VI)
└── src/components/
    ├── auth/ProtectedRoute.tsx       # RBAC na camada de apresentação
    └── shared/DeleteAccountSection.tsx # UI de exclusão de conta
```

## Mapeamento artefato → LGPD → ISO/IEC 27002:2022

| Artefato | Controle implementado | LGPD | ISO/IEC 27002 |
|---|---|---|---|
| `001_rbac_user_roles.sql` | Separação de papéis em tabela dedicada; função `has_role()` `SECURITY DEFINER` (previne escalação de privilégio) | Art. 46 | 5.15, 8.3 |
| `002_rls_dados_sensiveis.sql` | *Row-Level Security*: só o titular e o nutricionista com vínculo ativo leem dados clínicos | Art. 6º, III; 11, I | 8.3 |
| `003_views_minimizacao.sql` | *Views* públicas sem dados financeiros (`stripe_account_id` oculto) | Art. 6º, III | 8.3 |
| `delete-user/index.ts` | Eliminação em cascata de todos os dados do titular + cancelamento Stripe | Art. 18, VI | 8.10 |
| `ProtectedRoute.tsx` | RBAC replicado no *front-end*; rotas exibidas conforme papel | Art. 46 | 8.3 |
| `DeleteAccountSection.tsx` | Interface de exclusão com confirmação explícita do titular | Art. 18, VI; 9º | 8.3 |

## Arquitetura em cinco camadas

1. **Apresentação** — React + Vite, `ProtectedRoute`, `CookieConsent`, `TermsAcceptancePage`
2. **API / Autenticação** — Supabase Auth (JWT), `verify_jwt` em cada chamada
3. **Lógica de domínio** — *Edge functions* Deno (`create-checkout`, `delete-user`, `stripe-webhook`)
4. **Persistência** — PostgreSQL + RLS, `user_roles`, *views* públicas
5. **Infraestrutura** — TLS 1.3 (trânsito), AES-256 (repouso), logs de auditoria

Ver `docs/figuras/figura3_arquitetura.png` e a seção 4.3 do artigo.

## Aviso

Os trechos aqui publicados são **artefatos de demonstração acadêmica** extraídos do repositório privado do Inootri. Segredos, chaves e dados de usuários **não** estão incluídos.
