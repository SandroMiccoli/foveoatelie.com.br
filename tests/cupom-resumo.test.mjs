import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const {
  calcularPrecoCentavos,
  linhasDescontoExibicao,
  linhasDescontoDoPedido,
} = require("../assets/js/cupom-desconto.js");

const UNITARIO = 6000;

function casoSacola({ qtd, percentual, maxVelas }) {
  const subtotal = qtd * UNITARIO;
  const combo = calcularPrecoCentavos(qtd);
  const descontoComboFull = subtotal - combo;
  // Espelha avaliarPrecoCupom / validar-cupom: desconto_centavos = combo − produtos.
  let produtos;
  if (maxVelas == null) {
    const desconto = Math.floor((combo * percentual) / 100);
    produtos = combo - desconto;
  } else {
    const n = Math.min(maxVelas, qtd);
    const unitarioDesc = Math.floor((UNITARIO * (100 - percentual)) / 100);
    produtos = n * unitarioDesc + calcularPrecoCentavos(qtd - n);
  }
  const descontoCupomServidor = combo - produtos;
  const linhas = linhasDescontoExibicao({
    qtd,
    unitarioCentavos: UNITARIO,
    percentual,
    maxVelas,
    subtotalCentavos: subtotal,
    descontoComboFullCentavos: descontoComboFull,
    descontoCupomServidorCentavos: descontoCupomServidor,
    produtosCentavos: produtos,
  });
  return {
    subtotal,
    combo,
    produtos,
    descontoComboFull,
    descontoCupomServidor,
    linhas,
    total: produtos,
  };
}

test("sacola mostra cupom no mesmo estilo do desconto combo", async () => {
  const html = await readFile(join(raiz, "index.html"), "utf8");
  const combo = html.match(
    /<div class="cart-totals-row cart-totals-row--discount" id="cart-discount-row"[^>]*>[\s\S]*?<\/div>/,
  );
  const cupom = html.match(
    /<div class="cart-totals-row cart-totals-row--discount" id="cart-cupom-discount-row"[^>]*>[\s\S]*?<\/div>/,
  );
  assert.ok(combo, "linha de desconto combo");
  assert.ok(cupom, "linha de cupom");
  assert.match(combo[0], /Desconto combo/);
  assert.match(cupom[0], /id="cart-cupom-discount-label">Cupom/);
  assert.match(cupom[0], /id="cart-cupom-discount"/);

  const ordem = html.indexOf("cart-discount-row");
  const ordemCupom = html.indexOf("cart-cupom-discount-row");
  const ordemFrete = html.indexOf("cart-freight-row");
  assert.ok(ordem > 0 && ordemCupom > ordem && ordemFrete > ordemCupom);
});

test("cart.js e pedido.js usam a divisão visual sem mudar o total do servidor", async () => {
  const cart = await readFile(join(raiz, "assets/js/cart.js"), "utf8");
  assert.match(cart, /function descontoCupomServidor/);
  assert.match(cart, /function linhasDescontoVisiveis/);
  assert.match(cart, /FoveoCupomDesconto/);
  assert.match(cart, /cupomAplicado\.desconto_centavos/);
  assert.match(cart, /"Cupom " \+ cupomAplicado\.codigo/);

  const pedido = await readFile(join(raiz, "assets/js/pedido.js"), "utf8");
  assert.match(pedido, /function linhasDescontoDoResumo/);
  assert.match(pedido, /linhasDescontoDoPedido/);
  assert.match(pedido, /"Cupom " \+ dados\.cupom_codigo/);
  assert.match(pedido, /pedido-linha--desconto/);
});

test("100%/1 com 3 velas: combo −10, cupom −60, total 110", () => {
  const r = casoSacola({ qtd: 3, percentual: 100, maxVelas: 1 });
  assert.equal(r.subtotal, 18000);
  assert.equal(r.linhas.combo_centavos, 1000);
  assert.equal(r.linhas.cupom_centavos, 6000);
  assert.equal(r.total, 11000);
  assert.equal(r.linhas.combo_centavos + r.linhas.cupom_centavos, r.subtotal - r.produtos);
});

test("100%/1 com 2 velas: sem combo, cupom −60, total 60", () => {
  const r = casoSacola({ qtd: 2, percentual: 100, maxVelas: 1 });
  assert.equal(r.subtotal, 12000);
  assert.equal(r.linhas.combo_centavos, 0);
  assert.equal(r.linhas.cupom_centavos, 6000);
  assert.equal(r.total, 6000);
});

test("50%/1 com 3 velas: combo −10, cupom −30, total 140", () => {
  const r = casoSacola({ qtd: 3, percentual: 50, maxVelas: 1 });
  assert.equal(r.subtotal, 18000);
  assert.equal(r.linhas.combo_centavos, 1000);
  assert.equal(r.linhas.cupom_centavos, 3000);
  assert.equal(r.total, 14000);
});

test("100%/1 com 1 vela: cupom −60, total 0", () => {
  const r = casoSacola({ qtd: 1, percentual: 100, maxVelas: 1 });
  assert.equal(r.subtotal, 6000);
  assert.equal(r.linhas.combo_centavos, 0);
  assert.equal(r.linhas.cupom_centavos, 6000);
  assert.equal(r.total, 0);
});

test("cupom sem limite de velas mantém combo cheio + % sobre o combo", () => {
  const r = casoSacola({ qtd: 3, percentual: 50, maxVelas: null });
  assert.equal(r.subtotal, 18000);
  assert.equal(r.descontoComboFull, 3000);
  assert.equal(r.descontoCupomServidor, 7500);
  assert.equal(r.linhas.combo_centavos, 3000);
  assert.equal(r.linhas.cupom_centavos, 7500);
  assert.equal(r.total, 7500);
});

test("resumo do pedido reconstrói a mesma divisão a partir dos totais gravados", () => {
  const casos = [
    { qtd: 3, percentual: 100, maxVelas: 1, combo: 1000, cupom: 6000, produtos: 11000 },
    { qtd: 2, percentual: 100, maxVelas: 1, combo: 0, cupom: 6000, produtos: 6000 },
    { qtd: 3, percentual: 50, maxVelas: 1, combo: 1000, cupom: 3000, produtos: 14000 },
    { qtd: 1, percentual: 100, maxVelas: 1, combo: 0, cupom: 6000, produtos: 0 },
  ];

  for (const caso of casos) {
    const subtotal = caso.qtd * UNITARIO;
    const comboFull = calcularPrecoCentavos(caso.qtd);
    const descontoComboGravado = subtotal - comboFull;
    const descontoCupomGravado = comboFull - caso.produtos;
    const linhas = linhasDescontoDoPedido({
      subtotalCentavos: subtotal,
      descontoComboCentavos: descontoComboGravado,
      descontoCupomCentavos: descontoCupomGravado,
      qtd: caso.qtd,
      unitarioCentavos: UNITARIO,
    });
    assert.equal(linhas.combo_centavos, caso.combo, `combo qtd=${caso.qtd}`);
    assert.equal(linhas.cupom_centavos, caso.cupom, `cupom qtd=${caso.qtd}`);
    assert.equal(linhas.combo_centavos + linhas.cupom_centavos, subtotal - caso.produtos);
  }

  // Sem limite: 50% em 3 velas → combo −30, cupom −75.
  const semLimite = linhasDescontoDoPedido({
    subtotalCentavos: 18000,
    descontoComboCentavos: 3000,
    descontoCupomCentavos: 7500,
    qtd: 3,
    unitarioCentavos: UNITARIO,
  });
  assert.equal(semLimite.combo_centavos, 3000);
  assert.equal(semLimite.cupom_centavos, 7500);
});
