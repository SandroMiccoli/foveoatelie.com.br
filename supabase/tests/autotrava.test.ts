import assert from "node:assert/strict";
import test from "node:test";

import {
  classificarPedido,
  montarCarrinho,
  motivoSemCarrinho,
  type PedidoEtiqueta,
  type Remetente,
} from "../functions/_shared/etiquetas.ts";

const remetente: Remetente = {
  name: "Foveō Ateliê",
  email: "contato@foveoatelie.com.br",
  phone: "31988887777",
  document: "12345678909",
  company_document: "",
  state_register: "ISENTO",
  address: "Rua do Teste",
  number: "10",
  complement: "",
  district: "Centro",
  city: "Belo Horizonte",
  state_abbr: "MG",
  postal_code: "30130100",
  agency: null,
};

function reservado(extra: Partial<PedidoEtiqueta> = {}): PedidoEtiqueta {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    codigo: "261120001",
    teste: false,
    status: "pago",
    entrega_tipo: "envio",
    cliente_nome: "Ana Silva",
    cliente_email: "ana@exemplo.com",
    cliente_telefone: "31999990000",
    cliente_cpf: "12345678909",
    endereco: {
      logradouro: "Rua da Cliente",
      numero: "20",
      complemento: "",
      bairro: "Centro",
      cidade: "Ilhéus",
      uf: "BA",
      cep: "45656552",
    },
    itens: [{ nome: "Acolher", qtd: 1, preco_unitario_centavos: 6000 }],
    subtotal_centavos: 6000,
    frete_centavos: 1890,
    frete: { id: "3", transportadora: "Correios", servico: "PAC" },
    me_order_id: "",
    me_status: "comprando",
    rastreio: "",
    quando: "2026-11-23T12:00:00-03:00",
    ...extra,
  };
}

test("pedido reservado (me_status comprando) segue o fluxo comprar e monta o carrinho", () => {
  const pedido = reservado();
  assert.equal(classificarPedido({ ...pedido, me_status: "" }).tipo, "comprar");
  assert.deepEqual(classificarPedido(pedido), { tipo: "fora", motivo: "em_compra" });
  assert.equal(montarCarrinho(pedido, remetente), null);
  const corpo = montarCarrinho({ ...pedido, me_status: "" }, remetente);
  assert.ok(corpo);
  assert.equal(corpo.service, 3);
  assert.equal((corpo.to as { postal_code: string }).postal_code, "45656552");
});

test("motivoSemCarrinho informa o motivo especifico sem dados pessoais", () => {
  const limpo = (extra: Partial<PedidoEtiqueta>) => ({ ...reservado(extra), me_status: "" });
  assert.equal(motivoSemCarrinho(reservado()).log, "classificacao:em_compra");
  assert.equal(motivoSemCarrinho(limpo({ cliente_telefone: "1" })).log, "classificacao:sem_telefone");
  assert.equal(motivoSemCarrinho(limpo({ itens: [] })).log, "classificacao:sem_itens");
  const r = motivoSemCarrinho(limpo({ cliente_telefone: "1" }));
  assert.ok(!r.motivo.includes("Ana") && !r.log.includes("1999"));
  const fora = motivoSemCarrinho(limpo({ cliente_telefone: "5491123456789" }));
  assert.equal(fora.log, "classificacao:telefone_estrangeiro");
  assert.match(fora.motivo, /telefone brasileiro/);
  assert.equal(fora.motivo.includes("549"), false);
  assert.equal(fora.log.includes("549"), false);
});
