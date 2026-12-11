import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Shell, StatusBadge } from "@/components/Shell";
import { ChamadoDetalhe } from "@/components/ChamadoDetalhe";
import { useQuery } from "@tanstack/react-query";
import { MOTIVOS, STATUSES, STATUS_LABEL, STATUS_ICONE, chamadosQuery, formatNumero, chamadoNaoVisto, leiturasQuery, ultimasMovimentacoesQuery, type Status, type Chamado } from "@/lib/chamados";
import { EmptyState } from "@/components/kithub-ui";

export const Route = createFileRoute("/_authenticated/lojinha/chamados")({
  validateSearch: (s: Record<string, unknown>): { status?: Status } =>
    (STATUSES as readonly string[]).includes(s["status"] as Status) ? { status: s["status"] as Status } : {},
  head: () => ({
    meta: [
      { title: "Chamados — KitHub" },
      { name: "description", content: "Listagem e acompanhamento dos chamados de reenvio." },
      { property: "og:title", content: "Chamados da Lojinha" },
      { property: "og:description", content: "Listagem e acompanhamento dos chamados de reenvio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lista,
});

function Lista() {
  const { status } = Route.useSearch();
  const { data: list = [] } = useQuery(chamadosQuery);
  const { data: ultimas = {} } = useQuery(ultimasMovimentacoesQuery);
  const { data: leituras } = useQuery(leiturasQuery);
  const [aberto, setAberto] = useState<Chamado | null>(null);
  const [motivo, setMotivo] = useState<string | null>(null);
  const porStatus = status ? list.filter((c) => c.status === status) : list;
  const filtrados = motivo ? porStatus.filter((c) => c.motivos.includes(motivo)) : porStatus;
  const contagemMotivos = MOTIVOS.map((m) => ({ motivo: m, total: porStatus.filter((c) => c.motivos.includes(m)).length }))
    .sort((a, b) => b.total - a.total);
  const pill = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-semibold ${active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary hover:bg-accent"}`;

  return (
    <Shell title="Chamados">
      <div className="mb-4 flex flex-wrap gap-2">
        {status ? (
          (() => {
            const Icone = STATUS_ICONE[status];
            return (
              <span className="inline-flex items-center gap-2 rounded-full border bg-primary px-3 py-1 text-sm font-medium text-primary-foreground">
                <Icone className="h-4 w-4" /> {STATUS_LABEL[status]}
              </span>
            );
          })()
        ) : (
          <>
            <Link to="/lojinha/chamados" search={{}} className={pill(true)}>Todos ({list.length})</Link>
            {STATUSES.map((s) => (
              <Link key={s} to="/lojinha/chamados" search={{ status: s }} className={pill(false)}>
                {STATUS_LABEL[s]} ({list.filter((c) => c.status === s).length})
              </Link>
            ))}
          </>
        )}
      </div>
      <section aria-label="Filtrar por motivo" className="mb-4 rounded-xl border bg-card p-4 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Filtrar por motivo</h2>
          {motivo && <button type="button" onClick={() => setMotivo(null)} className="text-xs font-medium text-primary underline-offset-2 hover:underline">Limpar filtro de motivo</button>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!motivo} onClick={() => setMotivo(null)} className={pill(!motivo)}>Todos os motivos ({porStatus.length})</button>
          {contagemMotivos.map(({ motivo: m, total }) => (
            <button key={m} type="button" aria-pressed={motivo === m} disabled={total === 0 && motivo !== m} onClick={() => setMotivo(motivo === m ? null : m)} className={`${pill(motivo === m)} disabled:cursor-not-allowed disabled:opacity-40`}>
              {m} ({total})
            </button>
          ))}
        </div>
        {motivo && <p className="mt-3 text-xs text-muted-foreground">Mostrando {filtrados.length} chamado(s) com o motivo "{motivo}". Um chamado pode ter mais de um motivo.</p>}
      </section>
      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
            <tr>
              <th className="p-3">Nº</th><th className="p-3">Passageiro</th><th className="p-3">ID Pax</th><th className="p-3">Motivo</th>
              <th className="p-3">Rastreio</th><th className="p-3">Abertura</th><th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((c) => (
              <tr key={c.numero} onClick={() => setAberto(c)} className={`cursor-pointer border-b last:border-0 hover:bg-accent/45 ${chamadoNaoVisto(c, ultimas[c.numero], leituras) ? "font-bold" : "font-normal"}`}>
                <td className="p-3 font-mono">{formatNumero(c.numero)}</td>
                <td className="p-3">{c.paxNome}</td>
                <td className="p-3">{c.paxId}</td>
                <td className="p-3">{c.motivos.join(", ")}</td>
                <td className="p-3">{c.rastreio}</td>
                <td className="p-3">{new Date(c.criadoEm).toLocaleString("pt-BR")}</td>
                <td className="p-3"><StatusBadge status={c.status} /></td>
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr><td colSpan={7}><EmptyState /></td></tr>
            )}
          </tbody>
        </table>
      </div>

      {aberto && <ChamadoDetalhe chamado={list.find((c) => c.numero === aberto.numero) ?? aberto} onClose={() => setAberto(null)} />}
    </Shell>
  );
}
