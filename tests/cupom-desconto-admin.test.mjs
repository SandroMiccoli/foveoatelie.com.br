import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  calcularPrecoCentavos,
  linhasDescontoPedido,
  metaCupomPorCodigo,
  normalizarPedido,
} from "../admin/js/painel.mjs";

const UNITARIO = 6000;

function pedidoComCupom({ qtd, percentual, maxVelas, codigo = "PRESENTE" }) {
  const subtotal = qtd * UNITARIO;
  const combo = calcularPrecoCentavos(qtd);
  const descontoCombo = subtotal - combo;
  let produtos;
  if (maxVelas == null) {
    produtos = combo - Math.floor((combo * percentual) / 100);
  } else {
    const n = Math.min(maxVelas, qtd);
    const unitarioDesc = Math.floor((UNITARIO * (100 - percentual)) / 100);
    produtos = n * unitarioDesc + calcularPrecoCentavos(qtd - n);
  }
  const cupomDesconto = combo - produtos;
  return normalizarPedido({
    id: "11111111-1111-1111-1111-111111111111",
    codigo: "261215001",
    created_at: "2026-12-15T12:00:00.000Z",
    cliente_nome: "Ana",
    cliente_email: "ana@exemplo.com",
    cliente_telefone: "31999990000",
    itens: [{ produto_id: "acolher", nome: "Acolher", qtd, preco_unitario_centavos: UNITARIO }],
    entrega_tipo: "retirada",
    frete_centavos: 0,
    subtotal_centavos: subtotal,
    desconto_centavos: descontoCombo,
    cupom_codigo: codigo,
    cupom_desconto_centavos: cupomDesconto,
    total_centavos: produtos,
    status: "pago",
    teste: false,
  });
}

function assertSplit(pedido, combo, cupom, produtos, meta) {
  const linhas = linhasDescontoPedido(pedido, meta);
  assert.equal(linhas.combo_centavos, combo);
  assert.equal(linhas.cupom_centavos, cupom);
  assert.equal(linhas.combo_centavos + linhas.cupom_centavos, pedido.subtotal_centavos - produtos);
  assert.equal(pedido.subtotal_centavos - linhas.combo_centavos - linhas.cupom_centavos, produtos);
}

test("100%/1 comprando 1: cupom −60, total 0", () => {
  const pedido = pedidoComCupom({ qtd: 1, percentual: 100, maxVelas: 1 });
  assertSplit(pedido, 0, 6000, 0);
});

test("100%/1 comprando 2: cupom −60, total 60", () => {
  const pedido = pedidoComCupom({ qtd: 2, percentual: 100, maxVelas: 1 });
  assertSplit(pedido, 0, 6000, 6000);
});

test("100%/1 comprando 3: combo −10, cupom −60, total 110", () => {
  const pedido = pedidoComCupom({ qtd: 3, percentual: 100, maxVelas: 1 });
  assertSplit(pedido, 1000, 6000, 11000);
});

test("50%/1 comprando 2: cupom −30, total 90", () => {
  const pedido = pedidoComCupom({ qtd: 2, percentual: 50, maxVelas: 1 });
  assertSplit(pedido, 0, 3000, 9000);
});

test("50%/1 comprando 3: combo −10, cupom −30, total 140", () => {
  const pedido = pedidoComCupom({ qtd: 3, percentual: 50, maxVelas: 1 });
  assertSplit(pedido, 1000, 3000, 14000);
});

test("100%/2 comprando 3: cupom −120, total 60 (precisa da meta do cupom)", () => {
  // Sem meta, 9000 de desconto no combo também parece 60% ilimitado.
  const pedido = pedidoComCupom({ qtd: 3, percentual: 100, maxVelas: 2 });
  const semMeta = linhasDescontoPedido(pedido, null);
  assert.equal(semMeta.combo_centavos, 3000);
  assert.equal(semMeta.cupom_centavos, 9000);
  assertSplit(pedido, 0, 12000, 6000, { percentual: 100, max_velas: 2 });
});

test("10% sem limite comprando 3: combo −30, cupom −15, total 135", () => {
  const pedido = pedidoComCupom({ qtd: 3, percentual: 10, maxVelas: null });
  assertSplit(pedido, 3000, 1500, 13500);
});

test("20% sem limite comprando 2: combo −10, cupom −22, total 88", () => {
  const pedido = pedidoComCupom({ qtd: 2, percentual: 20, maxVelas: null });
  assertSplit(pedido, 1000, 2200, 8800);
});

test("meta do cupom na tabela confirma o mesmo split", () => {
  const pedido = pedidoComCupom({ qtd: 3, percentual: 100, maxVelas: 1 });
  const meta = { codigo: "PRESENTE", percentual: 100, max_velas: 1 };
  assertSplit(pedido, 1000, 6000, 11000, meta);
});

test("sem dados suficientes cai nos valores gravados sem crash", () => {
  const pedido = normalizarPedido({
    id: "22222222-2222-2222-2222-222222222222",
    codigo: "261215002",
    created_at: "2026-12-15T12:00:00.000Z",
    cliente_nome: "Bia",
    cliente_email: "bia@exemplo.com",
    cliente_telefone: "31988880000",
    itens: [],
    entrega_tipo: "retirada",
    frete_centavos: 0,
    subtotal_centavos: 18000,
    desconto_centavos: 3000,
    cupom_codigo: "X",
    cupom_desconto_centavos: 4000,
    total_centavos: 11000,
    status: "pago",
  });
  const linhas = linhasDescontoPedido(pedido, null);
  assert.equal(linhas.combo_centavos, 3000);
  assert.equal(linhas.cupom_centavos, 4000);
  assert.deepEqual(linhasDescontoPedido(null), {
    combo_centavos: 0,
    cupom_centavos: 0,
    produtos_centavos: 0,
  });
});

test("metaCupomPorCodigo acha o cupom na lista", () => {
  const meta = metaCupomPorCodigo(
    [{ codigo: "PRESENTE", percentual: 100, max_velas: 1 }],
    " presente ",
  );
  assert.equal(meta.percentual, 100);
  assert.equal(metaCupomPorCodigo([], "PRESENTE"), null);
});

test("detalhe do pedido usa Cupom CODIGO e Desconto combo", async () => {
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  assert.match(app, /function camposDescontoPedido/);
  assert.match(app, /linhasDescontoPedido/);
  assert.match(app, /garantirCuponsLista/);
  assert.match(app, /"Desconto combo"/);
  assert.match(app, /"Cupom " \+ pedido\.cupom_codigo/);
  assert.doesNotMatch(app, /"Desconto do cupom"/);
  assert.doesNotMatch(app, /campoDetalhe\("Cupom", pedido\.cupom_codigo\)/);
});
