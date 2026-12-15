// Divisão visual dos descontos (combo vs cupom) na sacola e no resumo
// do pedido. O total cobrado continua vindo do servidor; daqui só saem
// as duas linhas verdes que somam (subtotal − produtos).
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.FoveoCupomDesconto = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var UNITARIO_PADRAO = 6000;

  // Espelha public.calcular_preco_centavos (1=6000, 2=11000, 3=15000…).
  function calcularPrecoCentavos(qtd) {
    if (typeof qtd !== "number" || !Number.isInteger(qtd) || qtd < 1) return 0;
    var trios = Math.floor(qtd / 3);
    var resto = qtd % 3;
    var porResto = resto === 0 ? 0 : resto === 1 ? 6000 : 11000;
    return trios * 15000 + porResto;
  }

  function inteiro(valor, fallback) {
    var n = Math.round(Number(valor));
    if (!isFinite(n)) return fallback;
    return n;
  }

  // Com max_velas: cupom = N × (unitário − unitário com %). Combo = o que
  // sobra de (subtotal − produtos), tipicamente o desconto de combo só
  // nas velas restantes. Sem limite: mantém combo cheio + % sobre o combo.
  function linhasDescontoExibicao(opts) {
    opts = opts || {};
    var qtd = inteiro(opts.qtd, 0);
    var unitario = inteiro(opts.unitarioCentavos, UNITARIO_PADRAO);
    if (unitario < 1) unitario = UNITARIO_PADRAO;
    var subtotal = inteiro(opts.subtotalCentavos, qtd > 0 ? qtd * unitario : 0);
    if (subtotal < 0) subtotal = 0;

    var descontoComboFull = opts.descontoComboFullCentavos;
    if (descontoComboFull == null) {
      descontoComboFull = Math.max(0, subtotal - calcularPrecoCentavos(qtd));
    } else {
      descontoComboFull = Math.max(0, inteiro(descontoComboFull, 0));
    }

    var descontoCupomServidor = Math.max(0, inteiro(opts.descontoCupomServidorCentavos, 0));
    var produtos = opts.produtosCentavos;
    if (produtos == null) {
      produtos = Math.max(0, calcularPrecoCentavos(qtd) - descontoCupomServidor);
    } else {
      produtos = Math.max(0, inteiro(produtos, 0));
    }

    var totalDesconto = Math.max(0, subtotal - produtos);
    var percentual = inteiro(opts.percentual, 0);
    var maxVelas = opts.maxVelas == null ? null : inteiro(opts.maxVelas, 0);
    if (maxVelas != null && (maxVelas < 1 || maxVelas > 99)) maxVelas = null;

    if (maxVelas == null || percentual < 1 || percentual > 100 || qtd < 1) {
      var cupomSemLimite = Math.min(descontoCupomServidor, totalDesconto);
      var comboSemLimite = Math.max(0, totalDesconto - cupomSemLimite);
      // Sem cupom, a linha de combo é o desconto cheio da sacola.
      if (descontoCupomServidor <= 0) {
        comboSemLimite = descontoComboFull;
        cupomSemLimite = 0;
      }
      return {
        combo_centavos: comboSemLimite,
        cupom_centavos: cupomSemLimite,
        produtos_centavos: produtos,
        velas_cupom: 0,
        velas_restantes: qtd,
        unitario_com_desconto_centavos: 0
      };
    }

    var n = Math.min(maxVelas, qtd);
    var unitarioDesc = Math.floor((unitario * (100 - percentual)) / 100);
    if (unitarioDesc < 0) unitarioDesc = 0;
    var restantes = qtd - n;
    var cupomLinha = n * (unitario - unitarioDesc);
    if (cupomLinha > totalDesconto) cupomLinha = totalDesconto;
    if (cupomLinha < 0) cupomLinha = 0;
    var comboLinha = totalDesconto - cupomLinha;

    return {
      combo_centavos: comboLinha,
      cupom_centavos: cupomLinha,
      produtos_centavos: produtos,
      velas_cupom: n,
      velas_restantes: restantes,
      unitario_com_desconto_centavos: unitarioDesc
    };
  }

  // Resumo do pedido: consultar-pedido só devolve os totais agregados.
  // Recupera a mesma divisão a partir de qtd + unitário + valores gravados.
  function linhasDescontoDoPedido(opts) {
    opts = opts || {};
    var subtotal = Math.max(0, inteiro(opts.subtotalCentavos, 0));
    var descontoCombo = Math.max(0, inteiro(opts.descontoComboCentavos, 0));
    var descontoCupom = Math.max(0, inteiro(opts.descontoCupomCentavos, 0));
    var qtd = inteiro(opts.qtd, 0);
    var unitario = inteiro(opts.unitarioCentavos, UNITARIO_PADRAO);
    if (unitario < 1) unitario = UNITARIO_PADRAO;

    if (descontoCupom <= 0) {
      return {
        combo_centavos: descontoCombo,
        cupom_centavos: 0,
        produtos_centavos: Math.max(0, subtotal - descontoCombo)
      };
    }

    var combo = Math.max(0, subtotal - descontoCombo);
    var produtos = Math.max(0, combo - descontoCupom);

    // Cupom sem limite de velas: % sobre o combo inteiro.
    var pct;
    for (pct = 1; pct <= 100; pct += 1) {
      if (Math.floor((combo * pct) / 100) === descontoCupom) {
        return {
          combo_centavos: descontoCombo,
          cupom_centavos: descontoCupom,
          produtos_centavos: produtos
        };
      }
    }

    if (qtd >= 1) {
      var n;
      for (n = 1; n <= qtd; n += 1) {
        for (pct = 1; pct <= 100; pct += 1) {
          var unitarioDesc = Math.floor((unitario * (100 - pct)) / 100);
          if (unitarioDesc < 0) unitarioDesc = 0;
          var restantes = qtd - n;
          var produtosCalc = n * unitarioDesc + calcularPrecoCentavos(restantes);
          if (produtosCalc !== produtos) continue;
          return linhasDescontoExibicao({
            qtd: qtd,
            unitarioCentavos: unitario,
            percentual: pct,
            maxVelas: n,
            subtotalCentavos: subtotal,
            descontoComboFullCentavos: descontoCombo,
            descontoCupomServidorCentavos: descontoCupom,
            produtosCentavos: produtos
          });
        }
      }
    }

    return {
      combo_centavos: descontoCombo,
      cupom_centavos: descontoCupom,
      produtos_centavos: produtos
    };
  }

  return {
    calcularPrecoCentavos: calcularPrecoCentavos,
    linhasDescontoExibicao: linhasDescontoExibicao,
    linhasDescontoDoPedido: linhasDescontoDoPedido
  };
});
