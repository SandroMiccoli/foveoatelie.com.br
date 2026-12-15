// Divisão visual dos descontos (combo vs cupom) no detalhe do pedido.
// Espelha a sacola (assets/js/cupom-desconto.js no branch da vitrine).
// O total cobrado fica nos campos gravados; daqui só saem as duas linhas
// que somam (subtotal − produtos).

const UNITARIO_PADRAO = 6000;

// Espelha public.calcular_preco_centavos (1=6000, 2=11000, 3=15000…).
export function calcularPrecoCentavos(qtd) {
  if (typeof qtd !== "number" || !Number.isInteger(qtd) || qtd < 1) return 0;
  const trios = Math.floor(qtd / 3);
  const resto = qtd % 3;
  const porResto = resto === 0 ? 0 : resto === 1 ? 6000 : 11000;
  return trios * 15000 + porResto;
}

function inteiro(valor, fallback) {
  const n = Math.round(Number(valor));
  if (!Number.isFinite(n)) return fallback;
  return n;
}

// Com max_velas: cupom = N × (unitário − unitário%). Combo = resto de
// (subtotal − produtos). Sem limite: combo cheio + % sobre o combo.
export function linhasDescontoExibicao(opts = {}) {
  const qtd = inteiro(opts.qtd, 0);
  let unitario = inteiro(opts.unitarioCentavos, UNITARIO_PADRAO);
  if (unitario < 1) unitario = UNITARIO_PADRAO;
  let subtotal = inteiro(opts.subtotalCentavos, qtd > 0 ? qtd * unitario : 0);
  if (subtotal < 0) subtotal = 0;

  let descontoComboFull = opts.descontoComboFullCentavos;
  if (descontoComboFull == null) {
    descontoComboFull = Math.max(0, subtotal - calcularPrecoCentavos(qtd));
  } else {
    descontoComboFull = Math.max(0, inteiro(descontoComboFull, 0));
  }

  const descontoCupomServidor = Math.max(0, inteiro(opts.descontoCupomServidorCentavos, 0));
  let produtos = opts.produtosCentavos;
  if (produtos == null) {
    produtos = Math.max(0, calcularPrecoCentavos(qtd) - descontoCupomServidor);
  } else {
    produtos = Math.max(0, inteiro(produtos, 0));
  }

  const totalDesconto = Math.max(0, subtotal - produtos);
  const percentual = inteiro(opts.percentual, 0);
  let maxVelas = opts.maxVelas == null ? null : inteiro(opts.maxVelas, 0);
  if (maxVelas != null && (maxVelas < 1 || maxVelas > 99)) maxVelas = null;

  if (maxVelas == null || percentual < 1 || percentual > 100 || qtd < 1) {
    let cupomSemLimite = Math.min(descontoCupomServidor, totalDesconto);
    let comboSemLimite = Math.max(0, totalDesconto - cupomSemLimite);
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
      unitario_com_desconto_centavos: 0,
    };
  }

  const n = Math.min(maxVelas, qtd);
  let unitarioDesc = Math.floor((unitario * (100 - percentual)) / 100);
  if (unitarioDesc < 0) unitarioDesc = 0;
  const restantes = qtd - n;
  let cupomLinha = n * (unitario - unitarioDesc);
  if (cupomLinha > totalDesconto) cupomLinha = totalDesconto;
  if (cupomLinha < 0) cupomLinha = 0;
  const comboLinha = totalDesconto - cupomLinha;

  return {
    combo_centavos: comboLinha,
    cupom_centavos: cupomLinha,
    produtos_centavos: produtos,
    velas_cupom: n,
    velas_restantes: restantes,
    unitario_com_desconto_centavos: unitarioDesc,
  };
}

function produtosEsperados(qtd, unitario, percentual, maxVelas) {
  if (!Number.isInteger(qtd) || qtd < 1) return null;
  if (!Number.isInteger(percentual) || percentual < 1 || percentual > 100) return null;
  const combo = calcularPrecoCentavos(qtd);
  if (maxVelas == null) {
    const desconto = Math.floor((combo * percentual) / 100);
    return Math.max(0, combo - desconto);
  }
  if (!Number.isInteger(maxVelas) || maxVelas < 1 || maxVelas > 99) return null;
  const n = Math.min(maxVelas, qtd);
  let unitarioDesc = Math.floor((unitario * (100 - percentual)) / 100);
  if (unitarioDesc < 0) unitarioDesc = 0;
  return Math.max(0, n * unitarioDesc + calcularPrecoCentavos(qtd - n));
}

// Recupera a divisão a partir dos totais gravados. Se ilimitado e
// max_velas batem os dois, devolve null (precisa da meta do cupom).
export function linhasDescontoDoPedido(opts = {}) {
  const subtotal = Math.max(0, inteiro(opts.subtotalCentavos, 0));
  const descontoCombo = Math.max(0, inteiro(opts.descontoComboCentavos, 0));
  const descontoCupom = Math.max(0, inteiro(opts.descontoCupomCentavos, 0));
  const qtd = inteiro(opts.qtd, 0);
  let unitario = inteiro(opts.unitarioCentavos, UNITARIO_PADRAO);
  if (unitario < 1) unitario = UNITARIO_PADRAO;

  if (descontoCupom <= 0) {
    return {
      combo_centavos: descontoCombo,
      cupom_centavos: 0,
      produtos_centavos: Math.max(0, subtotal - descontoCombo),
    };
  }

  const combo = Math.max(0, subtotal - descontoCombo);
  const produtos = Math.max(0, combo - descontoCupom);

  let ilimitado = null;
  let pct;
  for (pct = 1; pct <= 100; pct += 1) {
    if (Math.floor((combo * pct) / 100) === descontoCupom) {
      ilimitado = {
        combo_centavos: descontoCombo,
        cupom_centavos: descontoCupom,
        produtos_centavos: produtos,
      };
      break;
    }
  }

  let limitado = null;
  if (qtd >= 1) {
    let n;
    for (n = 1; n <= qtd; n += 1) {
      for (pct = 1; pct <= 100; pct += 1) {
        let unitarioDesc = Math.floor((unitario * (100 - pct)) / 100);
        if (unitarioDesc < 0) unitarioDesc = 0;
        const restantes = qtd - n;
        const produtosCalc = n * unitarioDesc + calcularPrecoCentavos(restantes);
        if (produtosCalc !== produtos) continue;
        limitado = linhasDescontoExibicao({
          qtd,
          unitarioCentavos: unitario,
          percentual: pct,
          maxVelas: n,
          subtotalCentavos: subtotal,
          descontoComboFullCentavos: descontoCombo,
          descontoCupomServidorCentavos: descontoCupom,
          produtosCentavos: produtos,
        });
        break;
      }
      if (limitado) break;
    }
  }

  if (ilimitado && limitado) {
    // Ambíguo sem percentual/max_velas do cupom.
    if (
      ilimitado.combo_centavos === limitado.combo_centavos &&
      ilimitado.cupom_centavos === limitado.cupom_centavos
    ) {
      return ilimitado;
    }
    return null;
  }
  if (ilimitado) return ilimitado;
  if (limitado) return limitado;

  return {
    combo_centavos: descontoCombo,
    cupom_centavos: descontoCupom,
    produtos_centavos: produtos,
  };
}

function qtdEUnitarioDosItens(itens) {
  let qtd = 0;
  let unitario = UNITARIO_PADRAO;
  if (!Array.isArray(itens)) return { qtd, unitario };
  for (const item of itens) {
    const itemQtd = inteiro(item && item.qtd, 0);
    if (itemQtd > 0) qtd += itemQtd;
    const preco = inteiro(item && item.preco_unitario_centavos, 0);
    if (preco > 0) unitario = preco;
  }
  return { qtd, unitario };
}

function fallbackGravado(pedido) {
  const subtotal = Math.max(0, inteiro(pedido && pedido.subtotal_centavos, 0));
  const descontoCombo = Math.max(0, inteiro(pedido && pedido.desconto_centavos, 0));
  const descontoCupom = Math.max(0, inteiro(pedido && pedido.cupom_desconto_centavos, 0));
  return {
    combo_centavos: descontoCombo,
    cupom_centavos: descontoCupom,
    produtos_centavos: Math.max(0, subtotal - descontoCombo - descontoCupom),
  };
}

// Pedido do painel (+ meta opcional do cupom em cupons). Sem crash: se
// faltar dado, devolve os valores gravados.
export function linhasDescontoPedido(pedido, metaCupom) {
  try {
    if (!pedido || typeof pedido !== "object") {
      return { combo_centavos: 0, cupom_centavos: 0, produtos_centavos: 0 };
    }
    const { qtd, unitario } = qtdEUnitarioDosItens(pedido.itens);
    const subtotal = Math.max(0, inteiro(pedido.subtotal_centavos, 0));
    const descontoCombo = Math.max(0, inteiro(pedido.desconto_centavos, 0));
    const descontoCupom = Math.max(0, inteiro(pedido.cupom_desconto_centavos, 0));
    const produtos = Math.max(0, subtotal - descontoCombo - descontoCupom);

    const pctMeta = metaCupom ? inteiro(metaCupom.percentual, 0) : 0;
    let maxMeta = metaCupom && metaCupom.max_velas != null
      ? inteiro(metaCupom.max_velas, 0)
      : null;
    if (maxMeta != null && (maxMeta < 1 || maxMeta > 99)) maxMeta = null;

    if (pctMeta >= 1 && pctMeta <= 100 && qtd >= 1) {
      const esperado = produtosEsperados(qtd, unitario, pctMeta, maxMeta);
      if (esperado === produtos) {
        return linhasDescontoExibicao({
          qtd,
          unitarioCentavos: unitario,
          percentual: pctMeta,
          maxVelas: maxMeta,
          subtotalCentavos: subtotal,
          descontoComboFullCentavos: descontoCombo,
          descontoCupomServidorCentavos: descontoCupom,
          produtosCentavos: produtos,
        });
      }
    }

    const derivado = linhasDescontoDoPedido({
      subtotalCentavos: subtotal,
      descontoComboCentavos: descontoCombo,
      descontoCupomCentavos: descontoCupom,
      qtd,
      unitarioCentavos: unitario,
    });
    return derivado || fallbackGravado(pedido);
  } catch (_err) {
    return fallbackGravado(pedido);
  }
}
