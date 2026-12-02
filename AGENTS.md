<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

Notifications of new ticket movements use per-user `chamado_leituras` records, not shared role flags, so opening a ticket only clears the current user's alert across devices.

Email signups are auto-confirmed; `profiles.aprovado`, role, and permissions assigned by an administrator are the access gate, so users do not depend on confirmation email delivery.

New ticket submissions go through an authenticated server function with shared address validation and persist the formatted address in the existing text column, preserving legacy ticket display without a schema migration.

All authenticated screens share the KitHub shell and semantic design tokens so navigation, theme, and responsive behavior stay consistent without changing business flows.

Reverse shipments use a separate RLS-protected public.reversos table and profile-specific routes; authenticated server functions share validation with the form, while actual attachment files live in private storage and are verified before insertion, keeping existing ticket workflows unchanged.

Ticket attachment bytes use private storage with metadata in anexos_arquivos; the legacy anexos filename column stays readable because historical tickets never stored attachment bytes. Authenticated functions verify record membership before signing URLs, and tickets and reverse shipments share the internal attachment viewer.

Reverse shipment status changes use an authenticated RPC with server-side role and permission checks, not direct table update grants, to prevent unrelated field edits.

Corrections use a shared allowlisted authenticated edit function and atomic permission-checked RPC; original identifiers, authors and workflow status stay immutable through corrections, and field-only validation lets legacy records be corrected without requiring unrelated missing data.

Password recovery uses Cloud Auth email links with a same-origin public reset-password page; recovery state is captured before session hydration consumes the URL, and normal signed-in sessions never enable the recovery form.

Delivery lookups use approved, permission-checked authenticated server functions with strict output mapping and server-only credentials; the SAC form uses a cancellable lookup hook and keeps address fields mounted to preserve manual values across shipment choices.

Zendesk tickets for new chamados are created server-side through the Zendesk connector gateway after the insert; all Zendesk IDs live only in src/lib/zendesk-config.ts so they can be changed without touching the flow, and the stored ticket id prevents duplicate tickets/e-mails.

Zendesk creation is always internal-only; persist its ID before a separate public-comment update and mark email sent only after that update succeeds, so email failures preserve the existing ticket for SAC retries.

Zendesk individual ticket updates must read current tags and send their union with the email tag in the same comment PUT using safe_update/updated_stamp; additional_tags is ignored there and separate tag writes miss notification triggers.

Zendesk email authorization uses a shared role policy with server-side user_roles reads; SAC creation is not gated by granular workflow permissions, existing admin authorization is preserved, and UI hides email actions in the Lojinha workspace.

Resolve primary access with admin first, then SAC, then Lojinha so an additional Lojinha role cannot mask SAC access.

Resolve Zendesk public-comment authors server-side from the authenticated caller's email and an exact active agent match; never fall back to the connector account, so creation and later sends identify the acting agent without changing ticket assignment.
- Editing ID Delivery reuses buscarPedidoDelivery and shows a current-vs-new confirmation before overwriting (IdDeliveryEditavel); lookup failure never changes other fields.
- Sending a chamado e-mail records send + status AGUARDANDO CLIENTE + auto observation atomically via RPC registrar_email_enviado_chamado (service_role only), called only after Zendesk confirms; finalized chamados (CONCLUÍDO, PRIORIDADE FINALIZADA) keep status. Why: never status changed without e-mail or vice versa.
