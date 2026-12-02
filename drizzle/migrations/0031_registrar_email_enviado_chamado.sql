create or replace function public.registrar_email_enviado_chamado(_numero bigint, _texto text, _autor_id uuid, _por text, _em timestamptz)
returns table(status_final text, status_alterado boolean, finalizado boolean)
language plpgsql security definer set search_path = public as $$
declare _atual text; _fin boolean; _obs text;
begin
  select status into _atual from public.chamados where numero = _numero for update;
  if _atual is null then raise exception 'Chamado não encontrado.'; end if;
  _fin := _atual in ('CONCLUÍDO', 'PRIORIDADE FINALIZADA');
  update public.chamados set zendesk_email_enviado = true, enviar_email = true, email_texto = _texto,
    zendesk_email_enviado_em = _em, zendesk_email_enviado_por = _por, zendesk_erro = null where numero = _numero;
  _obs := 'E-mail enviado ao solicitante em ' || to_char(_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') || ' por ' || _por || '. Aguardando retorno do cliente.';
  insert into public.chamado_movimentacoes (chamado_numero, autor_id, texto, status_novo)
    values (_numero, _autor_id, _obs, case when _fin then null else 'AGUARDANDO CLIENTE' end);
  return query select (select c.status from public.chamados c where c.numero = _numero), (not _fin and _atual <> 'AGUARDANDO CLIENTE'), _fin;
end $$;
revoke all on function public.registrar_email_enviado_chamado(bigint, text, uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.registrar_email_enviado_chamado(bigint, text, uuid, text, timestamptz) to service_role;