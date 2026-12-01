import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Search, X, Check } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { buscarPedidoDelivery } from "@/lib/delivery.functions";
import { validarIdDelivery, type CamposDelivery } from "@/lib/delivery-mapping";
import { diferencasDelivery, patchDelivery, type DiferencaDelivery } from "@/lib/delivery-edicao";
import { mensagemDeErro } from "@/lib/chamados";

type Props = { valor: string; permitido: boolean; atual: Record<string, string | null | undefined>; comEndereco: boolean; salvar: (patch: Record<string, unknown>) => Promise<void> };
/** Inline ID Delivery editor: same Delivery lookup as creation, with confirmation before overwriting fields. */
export function IdDeliveryEditavel({ valor, permitido, atual, comEndereco, salvar }: Props) {
  const buscar = useServerFn(buscarPedidoDelivery);
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(valor);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [falhaBusca, setFalhaBusca] = useState("");
  const [proposta, setProposta] = useState<{ id: string; dif: DiferencaDelivery[]; campos: CamposDelivery } | null>(null);
  const id = rascunho.trim();
  const fechar = () => { setEditando(false); setProposta(null); setFalhaBusca(""); setErro(""); };
  async function gravar(patch: Record<string, unknown>) {
    setSalvando(true); setErro("");
    try { await salvar(patch); fechar(); } catch (e) { setErro(mensagemDeErro(e, "Não foi possível salvar.")); } finally { setSalvando(false); }
  }
  async function pesquisar() {
    if (id === valor.trim()) { fechar(); return; }
    setErro(""); setFalhaBusca(""); setProposta(null);
    if (!validarIdDelivery(id)) { setErro("Informe apenas números no ID Delivery."); return; }
    setBuscando(true);
    try {
      const r = await buscar({ data: { idDelivery: id } });
      if (!r.ok) { setFalhaBusca(r.mensagem); return; }
      setProposta({ id, dif: diferencasDelivery(r.campos, atual, comEndereco), campos: r.campos });
    } catch (e) {
      setFalhaBusca(e instanceof Error && e.message.includes("Sessão expirada") ? "Sessão expirada. Entre novamente." : "Delivery indisponível no momento. Preencha manualmente ou tente novamente.");
    } finally { setBuscando(false); }
  }
  const ocupado = buscando || salvando;
  return <div className="min-w-0"><dt className="flex items-center justify-between gap-2 text-xs text-muted-foreground">ID Delivery{permitido && !editando && <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" title="Editar ID Delivery" aria-label="Editar ID Delivery" onClick={() => { setRascunho(valor); setEditando(true); }}><Pencil className="h-3.5 w-3.5" /></Button>}</dt>
    <dd className="mt-1 break-words font-medium">{!editando ? (valor || "—") : <div className="space-y-2">
      <Input aria-label="ID Delivery" value={rascunho} disabled={ocupado || !!proposta} maxLength={12} inputMode="numeric" onChange={e => { setRascunho(e.target.value); setFalhaBusca(""); setErro(""); }} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void pesquisar(); } }} />
      {!proposta && !falhaBusca && <div className="flex gap-2"><Button type="button" size="sm" disabled={ocupado || !id} onClick={() => void pesquisar()}><Search />{buscando ? "Buscando no Delivery..." : "Buscar e salvar"}</Button><Button type="button" size="sm" variant="outline" disabled={ocupado} onClick={fechar}><X />Cancelar</Button></div>}
      {falhaBusca && <div role="alert" className="space-y-2 rounded-md border border-destructive/40 p-2 text-sm"><p className="text-destructive">{falhaBusca}</p><p className="font-normal text-muted-foreground">Os outros campos não serão alterados. Você pode salvar só o novo ID.</p><div className="flex flex-wrap gap-2"><Button type="button" size="sm" disabled={salvando} onClick={() => void gravar({ id_delivery: id })}>{salvando ? "Salvando..." : "Salvar só o ID"}</Button><Button type="button" size="sm" variant="outline" disabled={salvando} onClick={() => void pesquisar()}>Tentar novamente</Button><Button type="button" size="sm" variant="ghost" disabled={salvando} onClick={fechar}>Cancelar</Button></div></div>}
      {proposta && <div className="space-y-2 rounded-md border p-2 text-sm"><p className="font-semibold">Confirmar dados do Delivery</p>
        {proposta.dif.length ? <table className="w-full text-xs font-normal"><thead><tr className="text-left text-muted-foreground"><th className="pr-2">Campo</th><th className="pr-2">Atual</th><th>Novo</th></tr></thead><tbody><tr><td className="pr-2 align-top">ID Delivery</td><td className="pr-2 align-top">{valor || "—"}</td><td className="align-top font-medium">{proposta.id}</td></tr>{proposta.dif.map(d => <tr key={d.campo}><td className="pr-2 align-top">{d.label}</td><td className="pr-2 align-top">{d.atual || "—"}</td><td className="align-top font-medium">{d.novo}</td></tr>)}</tbody></table>
          : <p className="font-normal text-muted-foreground">Os demais campos já estão iguais ao Delivery. Só o ID será alterado.</p>}
        <div className="flex gap-2"><Button type="button" size="sm" disabled={salvando} onClick={() => void gravar(patchDelivery(proposta.id, proposta.dif, proposta.campos))}><Check />{salvando ? "Salvando..." : "Confirmar"}</Button><Button type="button" size="sm" variant="outline" disabled={salvando} onClick={fechar}><X />Cancelar</Button></div></div>}
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
    </div>}</dd></div>;
}
