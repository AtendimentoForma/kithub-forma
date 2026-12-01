import { describe, expect, it } from "vitest";
import { diferencasDelivery, patchDelivery } from "./delivery-edicao";

describe("edição do ID Delivery", () => {
  const atual = { pax_nome: "Ana", cpf: "123.456.789-01", pax_id: "1", responsavel: "Bia", destino: "Floripa" };
  it("lista só os campos que mudam", () => {
    const d = diferencasDelivery({ paxNome: "Carlos", cpf: "12345678901", paxId: "1", destino: "Floripa" }, atual, false);
    expect(d.map(x => x.campo)).toEqual(["pax_nome"]);
  });
  it("campo vazio no Delivery não apaga o valor atual", () => {
    expect(diferencasDelivery({}, atual, false)).toEqual([]);
  });
  it("patch sempre inclui o novo ID", () => {
    expect(patchDelivery("999", [], {})).toEqual({ id_delivery: "999" });
  });
});
