import { enderecoSchema, formatarEndereco, mascararCep } from "./endereco";
import type { CamposDelivery } from "./delivery-mapping";

const mascararCpf = (v: string) => v.replace(/\D/g, "").slice(0, 11).replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1-$2");
export type DiferencaDelivery = { campo: string; label: string; atual: string; novo: string };
const CAMPOS: [keyof Omit<CamposDelivery, "endereco" | "idDelivery">, string, string][] = [
  ["paxNome", "pax_nome", "Nome do passageiro"], ["cpf", "cpf", "CPF"], ["paxId", "pax_id", "ID do Pax"],
  ["responsavel", "responsavel", "Nome do responsável"], ["destino", "destino", "Destino"],
];

/** Same fields the creation form fills from Delivery, mapped to stored columns; only values that differ. */
export function diferencasDelivery(campos: CamposDelivery, atual: Record<string, string | null | undefined>, comEndereco: boolean): DiferencaDelivery[] {
  const lista: DiferencaDelivery[] = [];
  for (const [origem, coluna, label] of CAMPOS) {
    const bruto = campos[origem];
    if (!bruto) continue;
    const novo = origem === "cpf" ? mascararCpf(bruto) : bruto;
    const antigo = atual[coluna] ?? "";
    const igual = origem === "cpf" ? antigo.replace(/\D/g, "") === novo.replace(/\D/g, "") : antigo === novo;
    if (!igual) lista.push({ campo: coluna, label, atual: antigo, novo });
  }
  if (comEndereco && campos.endereco) {
    const e = campos.endereco;
    const r = enderecoSchema.safeParse({ cep: mascararCep(e.cep ?? ""), logradouro: e.logradouro ?? "", numero: e.numero ?? "", complemento: e.complemento ?? "", bairro: e.bairro ?? "", cidade: e.cidade ?? "", estado: e.estado ?? "", pais: "Brasil", referencia: "" });
    if (r.success) { const novo = formatarEndereco(r.data); if (novo !== (atual["endereco"] ?? "")) lista.push({ campo: "endereco", label: "Endereço", atual: atual["endereco"] ?? "", novo }); }
  }
  return lista;
}

/** Patch for the shared edit function; address goes in the same shape the address editor sends. */
export function patchDelivery(idDelivery: string, diferencas: DiferencaDelivery[], campos: CamposDelivery) {
  const patch: Record<string, unknown> = { id_delivery: idDelivery };
  for (const d of diferencas) {
    if (d.campo !== "endereco") { patch[d.campo] = d.novo; continue; }
    const e = campos.endereco ?? {};
    patch["endereco"] = { tipo: "Dados do envio original", endereco: { cep: mascararCep(e.cep ?? ""), logradouro: e.logradouro ?? "", numero: e.numero ?? "", complemento: e.complemento ?? "", bairro: e.bairro ?? "", cidade: e.cidade ?? "", estado: e.estado ?? "", pais: "Brasil", referencia: "" } };
  }
  return patch;
}
