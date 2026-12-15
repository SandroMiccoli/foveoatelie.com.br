import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import {
  acaoDaOrder,
  retentativaDePagamento,
  assinaturaValida,
  diagnosticarAssinatura,
  avaliarPrecoCupom,
  calcularPrecoCentavos,
  centavosParaReais,
  checkoutUrlConfiavel,
  cpfDigitos,
  dataPostagem,
  descontoCupomCentavos,
  itensPagamento,
  manifestos,
  codigoPedido,
  normalizarCupomCodigo,
  numeroCurto,
  primeiroNome,
  reaisParaCentavos,
  somaItensCentavos,
  telefoneMp,
} from "../functions/_shared/pedido.ts";

test("centavos viram reais com duas casas", () => {
  assert.equal(centavosParaReais(6000), "60.00");
  assert.equal(centavosParaReais(11000), "110.00");
  assert.equal(centavosParaReais(50), "0.50");
  assert.equal(centavosParaReais(0), "0.00");
  assert.equal(reaisParaCentavos("60.00"), 6000);
  assert.equal(reaisParaCentavos("18,90"), 1890);
});

test("cupom sem limite aplica o percentual no combo", () => {
  assert.equal(descontoCupomCentavos(6000, 50), 3000);
  assert.equal(descontoCupomCentavos(11000, 100), 11000);
  assert.equal(descontoCupomCentavos(15000, 10), 1500);
  assert.equal(descontoCupomCentavos(0, 100), 0);
  assert.equal(descontoCupomCentavos(6000, 0), 0);
  assert.equal(descontoCupomCentavos(6000, 101), 0);
  assert.equal(normalizarCupomCodigo("  presente "), "PRESENTE");
  assert.equal(normalizarCupomCodigo("ok-1"), "OK-1");
  assert.equal(normalizarCupomCodigo("!!!"), null);
  assert.equal(normalizarCupomCodigo(""), null);

  const semLimite = avaliarPrecoCupom({ qtd: 2, percentual: 50, maxVelas: null });
  assert.ok(semLimite);
  assert.equal(semLimite.combo_centavos, 11000);
  assert.equal(semLimite.produtos_centavos, 5500);
  assert.equal(semLimite.desconto_centavos, 5500);
});

test("cupom com max_velas tira N velas do combo", () => {
  assert.equal(calcularPrecoCentavos(0), 0);
  assert.equal(calcularPrecoCentavos(1), 6000);
  assert.equal(calcularPrecoCentavos(2), 11000);
  assert.equal(calcularPrecoCentavos(3), 15000);

  // 100% / 1 vela, sacola de 2: R$ 0 + R$ 60 = R$ 60
  const cemDois = avaliarPrecoCupom({ qtd: 2, percentual: 100, maxVelas: 1 });
  assert.ok(cemDois);
  assert.equal(cemDois.velas_cupom, 1);
  assert.equal(cemDois.unitario_com_desconto_centavos, 0);
  assert.equal(cemDois.restantes_centavos, 6000);
  assert.equal(cemDois.produtos_centavos, 6000);
  assert.equal(cemDois.desconto_centavos, 5000);

  // 50% / 1 vela, sacola de 2: R$ 30 + R$ 60 = R$ 90
  const cinquentaDois = avaliarPrecoCupom({ qtd: 2, percentual: 50, maxVelas: 1 });
  assert.ok(cinquentaDois);
  assert.equal(cinquentaDois.unitario_com_desconto_centavos, 3000);
  assert.equal(cinquentaDois.restantes_centavos, 6000);
  assert.equal(cinquentaDois.produtos_centavos, 9000);

  // 50% / 1 vela, sacola de 3: R$ 30 + R$ 110 (combo de 2) = R$ 140
  const cinquentaTres = avaliarPrecoCupom({ qtd: 3, percentual: 50, maxVelas: 1 });
  assert.ok(cinquentaTres);
  assert.equal(cinquentaTres.unitario_com_desconto_centavos, 3000);
  assert.equal(cinquentaTres.restantes_centavos, 11000);
  assert.equal(cinquentaTres.produtos_centavos, 14000);

  // 100% / 1 vela, sacola de 1: R$ 0
  const cemUm = avaliarPrecoCupom({ qtd: 1, percentual: 100, maxVelas: 1 });
  assert.ok(cemUm);
  assert.equal(cemUm.produtos_centavos, 0);
  assert.equal(cemUm.restantes_centavos, 0);
  assert.equal(cemUm.desconto_centavos, 6000);
});

test("itens do checkout com cupom 100% cobram só o frete", () => {
  const avaliacao = avaliarPrecoCupom({ qtd: 1, percentual: 100, maxVelas: 1 });
  assert.ok(avaliacao);
  const produtos = avaliacao.produtos_centavos;
  const items = itensPagamento(
    [{ nome: "Acolher", qtd: 1 }],
    produtos,
    { titulo: "Frete Correios PAC", centavos: 1890 },
  );
  assert.equal(produtos, 0);
  assert.equal(somaItensCentavos(items), 1890);
});

test("itens do checkout fecham com o combo e o frete", () => {
  const casos = [
    { qtd: 1, centavos: 6000 },
    { qtd: 2, centavos: 11000 },
    { qtd: 3, centavos: 15000 },
    { qtd: 4, centavos: 21000 },
    { qtd: 5, centavos: 26000 },
    { qtd: 7, centavos: 36000 },
  ];
  for (const caso of casos) {
    const items = itensPagamento(
      [
        { nome: "Acolher", qtd: Math.ceil(caso.qtd / 2) },
        { nome: "Despertar", qtd: Math.floor(caso.qtd / 2) },
      ].filter((linha) => linha.qtd > 0),
      caso.centavos,
      { titulo: "Frete Correios PAC", centavos: 1890 },
    );
    assert.equal(somaItensCentavos(items), caso.centavos + 1890, `qtd ${caso.qtd}`);
  }
});

test("url de checkout só em host do Mercado Pago", () => {
  const id = "ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9";
  assert.equal(
    checkoutUrlConfiavel(`https://www.mercadopago.com.br/checkout/v1/redirect?order_id=${id}`, id),
    true,
  );
  assert.equal(checkoutUrlConfiavel("https://evil.example/checkout?order_id=" + id, id), false);
  assert.equal(checkoutUrlConfiavel("http://www.mercadopago.com.br/checkout?order_id=" + id, id), false);
  assert.equal(checkoutUrlConfiavel("https://evilmercadopago.com.br/checkout?order_id=" + id, id), false);
});

test("status da order vira ação do pedido", () => {
  assert.equal(acaoDaOrder("processed", "accredited"), "pago");
  assert.equal(acaoDaOrder("processed", "partially_refunded"), "pago");
  assert.equal(acaoDaOrder("failed", "rejected_by_issuer"), "recusado");
  assert.equal(acaoDaOrder("canceled", "expired"), "expirado");
  assert.equal(acaoDaOrder("canceled", "canceled"), "cancelado");
  assert.equal(acaoDaOrder("processing", "in_process"), "registrar");
  assert.equal(acaoDaOrder("action_required", "waiting_payment"), "registrar");
  assert.equal(acaoDaOrder("action_required", "waiting_retry"), "registrar");
  assert.equal(retentativaDePagamento("action_required", "waiting_retry"), true);
  assert.equal(retentativaDePagamento("action_required", "waiting_payment"), false);
  assert.equal(retentativaDePagamento("action_required", "waiting_capture"), false);
  assert.equal(retentativaDePagamento("processing", "in_process", "rejected"), true);
  assert.equal(retentativaDePagamento("processing", "in_process", "failed"), true);
  assert.equal(retentativaDePagamento("processing", "in_process"), false);
  assert.equal(retentativaDePagamento("failed", "rejected_by_issuer", "failed"), false);
  assert.equal(retentativaDePagamento("processed", "accredited"), false);
});

test("postagem cai na quarta depois da sexta de fechamento", () => {
  assert.equal(dataPostagem("2026-11-19T15:00:00-03:00"), "2026-11-25");
  assert.equal(dataPostagem("2026-11-20T23:30:00-03:00"), "2026-11-25");
  assert.equal(dataPostagem("2026-11-21T12:00:00-03:00"), "2026-12-02");
  assert.equal(dataPostagem("2026-11-22T12:00:00-03:00"), "2026-12-02");
  assert.equal(dataPostagem("2026-11-23T09:00:00-03:00"), "2026-12-02");
  assert.equal(numeroCurto("75b7d5ab-1111-4111-8111-111111111111"), "75B7D5");
  assert.equal(primeiroNome("Ana Lima"), "Ana");
  assert.equal(primeiroNome("SANDRO"), "Sandro");
  assert.equal(primeiroNome("ÂNGELA"), "Ângela");
  assert.equal(primeiroNome("íris"), "Íris");
});

test("código do pedido é YYMMDDNNN no fuso de São Paulo", () => {
  assert.equal(codigoPedido("2026-11-19T15:00:00-03:00", 5), "261119005");
  assert.equal(codigoPedido("2026-11-19T15:00:00-03:00", 1), "261119001");
  assert.equal(codigoPedido("2026-11-19T23:30:00-03:00", 12), "261119012");
  assert.equal(codigoPedido("2026-11-19T02:30:00Z", 1), "261118001");
  assert.equal(codigoPedido("2026-11-19T03:00:00Z", 1), "261119001");
  assert.equal(codigoPedido("2026-11-19T15:00:00-03:00", 5).includes("-"), false);
  assert.match(codigoPedido("2026-11-19T15:00:00-03:00", 999), /^[0-9]{9}$/);
  assert.equal(codigoPedido("2026-11-19T15:00:00-03:00", 1000), "");
  assert.equal(codigoPedido("2026-11-19T15:00:00-03:00", 0), "");
});

test("telefone brasileiro vira DDD e número", () => {
  assert.deepEqual(telefoneMp("5531996099111"), { area_code: "31", number: "996099111" });
  assert.deepEqual(telefoneMp("(31) 3333-4444"), { area_code: "31", number: "33334444" });
  assert.equal(telefoneMp("123"), null);
});

test("assinatura do webhook confere o manifesto e o id em minúsculas", async () => {
  const secret = "segredo-teste";
  const ts = "1742505638683";
  const requestId = "2066ca19-c6f1-498a-be75-1923005edd06";
  const dataId = "ORD01JQ4S4KY8HWQ6NA5PXB65B3D3";
  const manifesto = manifestos(dataId, requestId, ts)[1];
  assert.equal(manifesto, `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`);
  const v1 = createHmac("sha256", secret).update(manifesto).digest("hex");

  const ok = await assinaturaValida({
    xSignature: `ts=${ts},v1=${v1}`,
    xRequestId: requestId,
    dataId,
    secret,
    agoraMs: Number(ts) + 1000,
  });
  assert.equal(ok, true);

  const fora = await assinaturaValida({
    xSignature: `ts=${ts},v1=${v1}`,
    xRequestId: requestId,
    dataId,
    secret,
    agoraMs: Number(ts) + 11 * 60 * 1000,
  });
  assert.equal(fora, false);

  const trocada = await assinaturaValida({
    xSignature: `ts=${ts},v1=${"ab".repeat(32)}`,
    xRequestId: requestId,
    dataId,
    secret,
    agoraMs: Number(ts),
  });
  assert.equal(trocada, false);

  const diag = await diagnosticarAssinatura({
    xSignature: `ts=${ts},v1=${"ab".repeat(32)}`,
    xRequestId: requestId,
    dataId,
    secret,
    agoraMs: Number(ts),
  });
  assert.equal(diag.motivo, "hmac");
  assert.equal(diag.v1Recebido8, "abababab");
  assert.equal(diag.variantes.length, 2);
  assert.equal(diag.calculados8.length, 2);
  assert.equal(JSON.stringify(diag).includes(secret), false);
});

test("cpf só passa com 11 dígitos e verificadores certos", () => {
  assert.equal(cpfDigitos("529.982.247-25"), "52998224725");
  assert.equal(cpfDigitos("52998224725"), "52998224725");
  assert.equal(cpfDigitos("111.444.777-35"), "11144477735");
  assert.equal(cpfDigitos("529.982.247-24"), null);
  assert.equal(cpfDigitos("529.982.247-15"), null);
  assert.equal(cpfDigitos("111.111.111-11"), null);
  assert.equal(cpfDigitos("00000000000"), null);
  assert.equal(cpfDigitos("5299822472"), null);
  assert.equal(cpfDigitos("529982247250"), null);
  assert.equal(cpfDigitos(""), null);
  assert.equal(cpfDigitos(undefined), null);
  assert.equal(cpfDigitos(52998224725), null);
});
