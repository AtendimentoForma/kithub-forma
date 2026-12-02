import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { enviarChamadoParaZendesk } from "./zendesk-chamado.server";
import { podeEnviarEmailZendesk } from "./zendesk-permissoes";

export const reenviarChamadoZendesk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ numero: z.number().int().positive() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: aprovado } = await context.supabase.rpc("meu_status_aprovacao");
    if (!aprovado) throw new Error("Seu acesso não está aprovado.");
    return enviarChamadoParaZendesk(context.supabase, data.numero);
  });

export const enviarEmailChamadoZendesk = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ numero: z.number().int().positive(), texto: z.string().trim().min(1, "Escreva o texto do e-mail.").max(5000) }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: aprovado } = await context.supabase.rpc("meu_status_aprovacao");
    if (!aprovado) throw new Error("Seu acesso não está aprovado.");
    const { data: papeis, error: papeisErro } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId);
    if (papeisErro || !podeEnviarEmailZendesk(papeis?.map((p) => p.role))) throw new Error("Somente o SAC pode enviar e-mail pelo chamado.");
    const { data: c } = await context.supabase.from("chamados").select("numero, zendesk_ticket_id, zendesk_email_enviado").eq("numero", data.numero).maybeSingle();
    if (!c) throw new Error("Chamado não encontrado.");
    if (c.zendesk_email_enviado) throw new Error("O e-mail deste chamado já foi enviado.");
    if (!c.zendesk_ticket_id) throw new Error("O chamado ainda não tem ticket na Zendesk. Reenvie para a Zendesk primeiro.");
    const { enviarEmailTicketExistente, prepararTextoEmail } = await import("./zendesk.server");
    const texto = await prepararTextoEmail(data.texto);
    if (!texto) throw new Error("Escreva o texto do e-mail.");
    const { data: identidade, error: identidadeErro } = await context.supabase.auth.getUser();
    if (identidadeErro || identidade.user?.id !== context.userId || !identidade.user.email) throw new Error("Não foi possível identificar o agente SAC. Nenhum e-mail foi enviado.");
    await enviarEmailTicketExistente(c.zendesk_ticket_id, texto, identidade.user.email);
    const { data: perfil } = await context.supabase.from("profiles").select("nome").eq("id", context.userId).maybeSingle();
    const por = perfil?.nome || context.claims.email || "SAC";
    const em = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Grava envio + status "Aguardando cliente" + observação no histórico em uma única transação (RPC).
    const { data: reg, error: salvarErro } = await supabaseAdmin.rpc("registrar_email_enviado_chamado", { _numero: data.numero, _texto: texto, _autor_id: context.userId, _por: por, _em: em });
    if (salvarErro) throw new Error("E-mail enviado, mas não foi possível salvar a confirmação. Não repita o envio; confira o ticket na Zendesk.");
    const r = Array.isArray(reg) ? reg[0] : reg;
    return { em, por, texto, status: (r?.status_final as string | undefined) ?? null, statusAlterado: !!r?.status_alterado, finalizado: !!r?.finalizado };
  });
