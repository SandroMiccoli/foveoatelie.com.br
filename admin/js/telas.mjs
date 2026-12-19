import {
  METRICA_PEDIDOS,
  METRICA_REAIS,
  METRICA_VELAS,
  descreverPonto,
  detalheFinanceiroPonto,
  formatarCpf,
  dataCampoDeIso,
  formatarData,
  formatarDataCurta,
  formatarPreco,
  notaFinanceiro,
  notaMetodosPagamento,
  taxaEfetivaDoBloco,
  resumoCupons,
  rotuloDescontoCupom,
  formatarQuantidadeMovimento,
  descreverTelefone,
  formatarVelas,
  contatoResposta,
  linkWhatsApp,
  nivelStatus,
  rotuloEntrega,
  rotuloEtiquetaEmbalar,
  rotuloVelas,
  tempoDesde,
  totaisPorVela,
  rotuloDia,
  rotuloDisponivel,
  rotuloMovimento,
  rotuloReservado,
  textoParaQuem,
  FILTROS_MOVIMENTO,
  MOTIVOS_SAIDA,
  TETO_MOVIMENTOS,
  rotuloStatus,
  rotuloTipoAviso,
  pedidoManual,
} from "./painel.mjs";

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [chave, valor] of Object.entries(attrs)) {
      if (valor == null || valor === false) continue;
      if (chave === "class") node.className = valor;
      else if (chave === "text") node.textContent = valor;
      else node.setAttribute(chave, valor);
    }
  }
  for (const filho of children || []) {
    if (filho == null || filho === false) continue;
    node.append(filho);
  }
  return node;
}

function svgEl(tag, attrs, children) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  if (attrs) {
    for (const [chave, valor] of Object.entries(attrs)) {
      if (valor == null || valor === false) continue;
      node.setAttribute(chave, valor);
    }
  }
  for (const filho of children || []) {
    if (filho == null || filho === false) continue;
    node.append(filho);
  }
  return node;
}

function titulo(texto) {
  return el("h1", { text: texto });
}

function iconeWhatsApp() {
  return svgEl("svg", {
    class: "wa-icone",
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    "aria-hidden": "true",
    focusable: "false",
  }, [
    svgEl("path", {
      d: "M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.99.59 3.84 1.6 5.4L2 22l4.95-1.63a9.9 9.9 0 0 0 5.09 1.4h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2zm5.76 14.04c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.78-4.17-4.93-4.36-.14-.2-1.18-1.57-1.18-3 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.17 0 .4-.06.62.48.24.56.8 1.94.87 2.08.07.14.12.3.02.48-.1.2-.15.32-.29.49-.14.17-.3.38-.43.51-.14.14-.29.29-.12.56.16.28.73 1.2 1.56 1.94 1.07.96 1.97 1.26 2.25 1.4.28.14.44.12.6-.07.17-.2.7-.81.89-1.09.19-.28.37-.23.63-.14.26.1 1.64.77 1.92.91.28.14.47.21.54.32.07.12.07.68-.17 1.36z",
      fill: "currentColor",
    }),
  ]);
}

function botaoWa(wa, nome) {
  if (!wa) return null;
  const pessoa = typeof nome === "string" ? nome.trim() : "";
  const rotulo = pessoa && pessoa !== "—" && pessoa !== "Sem nome"
    ? "Abrir WhatsApp de " + pessoa
    : "Abrir WhatsApp";
  return el("a", {
    class: "wa",
    href: wa,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": rotulo,
    title: rotulo,
  }, [iconeWhatsApp()]);
}

function ponto(nivel) {
  return el("span", { class: "ponto", "data-nivel": nivel, "aria-hidden": "true" });
}

function esqueleto(texto) {
  return el("div", { class: "esqueleto", "aria-busy": "true" }, [
    el("p", { text: texto }),
    el("span", { class: "barra" }),
    el("span", { class: "barra" }),
    el("span", { class: "barra" }),
    el("span", { class: "barra" }),
  ]);
}

function avisoErro(mensagem, recarregar) {
  return el("div", { class: "aviso" }, [
    el("p", { role: "alert", tabindex: "-1", text: mensagem }),
    el("button", { type: "button", class: "botao", "data-recarregar": recarregar, text: "Tentar de novo" }),
  ]);
}

function chevron(lado) {
  return svgEl("svg", {
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    "aria-hidden": "true",
    focusable: "false",
  }, [
    svgEl("path", {
      d: lado === "esquerda" ? "M14 6 L8 12 L14 18" : "M10 6 L16 12 L10 18",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.5",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  ]);
}

function rotuloEixo(valor, metrica) {
  if (metrica === METRICA_REAIS) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }).format((valor || 0) / 100);
  }
  return String(valor || 0);
}

function leituraDoPeriodo(serie, metrica, diaAtivo) {
  if (!serie || !serie.pontos) return "";
  const pontoAtivo = serie.pontos.find((ponto) => ponto.dia === diaAtivo);
  if (pontoAtivo) return descreverPonto(pontoAtivo, metrica);
  if (metrica === METRICA_PEDIDOS) {
    const total = serie.pontos.reduce((soma, ponto) => soma + ponto.valor, 0);
    return "No período · " + total + (total === 1 ? " pedido" : " pedidos");
  }
  if (metrica === METRICA_VELAS) {
    const total = serie.pontos.reduce((soma, ponto) => soma + ponto.valor, 0);
    return "No período · " + total + (total === 1 ? " vela" : " velas");
  }
  const bruto = formatarPreco(serie.totalReais || 0);
  if (serie.totalLiquidoVelas == null) return "No período · " + bruto;
  return "No período · bruto " + bruto + " · líquido " + formatarPreco(serie.totalLiquidoVelas || 0);
}

function eixoBonito(maximo, metrica) {
  const reais = metrica === METRICA_REAIS;
  const maxUnidade = reais ? (maximo || 0) / 100 : maximo || 0;
  if (maxUnidade <= 0) {
    const teto = reais ? 100 : 1;
    return { teto, marcas: [0, teto] };
  }
  const alvo = Math.max(maxUnidade / 2, 1);
  const potencia = 10 ** Math.floor(Math.log10(alvo));
  const fracao = alvo / potencia;
  const bonito = fracao <= 1 ? 1 : fracao <= 2 ? 2 : fracao <= 2.5 ? 2.5 : fracao <= 5 ? 5 : 10;
  const passo = bonito * potencia;
  const tetoUnidade = Math.max(passo, Math.ceil((maxUnidade - 1e-9) / passo) * passo);
  const marcas = [];
  for (let valor = 0; valor <= tetoUnidade + passo * 0.01; valor += passo) {
    marcas.push(Math.round(valor * (reais ? 100 : 1)));
  }
  return { teto: Math.round(tetoUnidade * (reais ? 100 : 1)), marcas };
}

function passoDosDias(total) {
  if (total > 20) return 5;
  if (total > 12) return 2;
  return 1;
}

function attrsFinanceiroDia(ponto, metrica) {
  if (metrica !== METRICA_REAIS) return {};
  const det = detalheFinanceiroPonto(ponto);
  return {
    "data-bruto": String(det.brutoCentavos),
    "data-frete": String(det.freteCentavos),
    "data-taxas": String(det.taxasMpCentavos),
    "data-taxa-padrao": String(det.taxaPadraoCentavos),
    "data-antecipacao": String(det.taxaAntecipacaoCentavos),
    "data-liquido": String(det.liquidoVelasCentavos),
    "data-sem-taxa": String(det.semTaxa),
  };
}

function graficoBarras(pontos, metrica, diaAtivo, larguraInformada) {
  const largura = Math.max(280, larguraInformada || 640);
  const altura = 232;
  const esquerda = 80;
  const direita = 16;
  const topo = 16;
  const base = 28;
  const mioloL = largura - esquerda - direita;
  const mioloA = altura - topo - base;
  const duplo = metrica === METRICA_REAIS;
  const maior = Math.max(
    0,
    ...pontos.map((ponto) => (
      duplo ? Math.max(ponto.valor || 0, ponto.liquidoVelas || 0) : (ponto.valor || 0)
    )),
  );
  const eixo = eixoBonito(maior, metrica);
  const maximo = Math.max(eixo.teto, 1);
  const n = Math.max(pontos.length, 1);
  const slot = mioloL / n;
  const passo = passoDosDias(n);
  const svg = svgEl("svg", {
    class: duplo ? "grafico grafico-duplo" : "grafico",
    viewBox: "0 0 " + largura + " " + altura,
    width: String(largura),
    height: String(altura),
    role: "group",
    "aria-label": duplo
      ? "Barras de faturamento bruto e líquido por dia"
      : "Barras de vendas por dia",
  });

  for (const marca of eixo.marcas) {
    const y = topo + mioloA - (marca / maximo) * mioloA;
    svg.append(svgEl("line", {
      x1: String(esquerda),
      x2: String(largura - direita),
      y1: String(y),
      y2: String(y),
      class: "grafico-fio",
    }));
    svg.append(svgEl("text", {
      x: String(esquerda - 8),
      y: String(y + 4),
      class: "grafico-eixo",
      "text-anchor": "end",
    }, [document.createTextNode(rotuloEixo(marca, metrica))]));
  }

  pontos.forEach((ponto, indice) => {
    const x = esquerda + slot * indice;
    const ativo = ponto.dia === diaAtivo;
    const grupo = svgEl("g", {
      class: ativo ? "grafico-dia ativo" : "grafico-dia",
      tabindex: "0",
      role: "button",
      "data-dia": ponto.dia,
      "aria-label": descreverPonto(ponto, metrica),
      "aria-pressed": ativo ? "true" : "false",
      ...attrsFinanceiroDia(ponto, metrica),
    });
    grupo.append(svgEl("rect", {
      x: String(x),
      y: String(topo),
      width: String(Math.max(slot, 1)),
      height: String(mioloA),
      class: "grafico-alvo",
    }));
    if (duplo) {
      const folgaExterna = Math.min(3, slot * 0.12);
      const folgaMeio = Math.min(2, slot * 0.08);
      const larguraPar = Math.max((slot - folgaExterna * 2 - folgaMeio) / 2, 1);
      const bruto = ponto.valor || 0;
      const liquido = ponto.liquidoVelas || 0;
      if (bruto > 0) {
        const alturaBruto = Math.max(2, (bruto / maximo) * mioloA);
        grupo.append(svgEl("rect", {
          x: String(x + folgaExterna),
          y: String(topo + mioloA - alturaBruto),
          width: String(larguraPar),
          height: String(alturaBruto),
          class: "grafico-barra grafico-barra-bruto",
        }));
      }
      if (liquido > 0) {
        const alturaLiquido = Math.max(2, (liquido / maximo) * mioloA);
        grupo.append(svgEl("rect", {
          x: String(x + folgaExterna + larguraPar + folgaMeio),
          y: String(topo + mioloA - alturaLiquido),
          width: String(larguraPar),
          height: String(alturaLiquido),
          class: "grafico-barra grafico-barra-liquido",
        }));
      }
    } else {
      const alturaBarra = ponto.valor > 0 ? Math.max(2, (ponto.valor / maximo) * mioloA) : 0;
      if (alturaBarra > 0) {
        const folga = Math.min(4, slot * 0.28);
        grupo.append(svgEl("rect", {
          x: String(x + folga / 2),
          y: String(topo + mioloA - alturaBarra),
          width: String(Math.max(slot - folga, 1)),
          height: String(alturaBarra),
          class: "grafico-barra",
        }));
      }
    }
    svg.append(grupo);
    const mostrar = indice % passo === 0 || indice === n - 1;
    if (mostrar) {
      svg.append(svgEl("text", {
        x: String(x + slot / 2),
        y: String(altura - 8),
        class: "grafico-dia-rotulo",
        "text-anchor": "middle",
      }, [document.createTextNode(String(Number(ponto.dia.slice(8))))]));
    }
  });
  return svg;
}

function legendaGraficoReais() {
  return el("ul", {
    class: "grafico-legenda",
    "aria-label": "Legenda do gráfico de faturamento",
  }, [
    el("li", { class: "grafico-legenda-item" }, [
      el("span", { class: "grafico-legenda-swatch bruto", "aria-hidden": "true" }),
      el("span", { text: "Bruto" }),
    ]),
    el("li", { class: "grafico-legenda-item" }, [
      el("span", { class: "grafico-legenda-swatch liquido", "aria-hidden": "true" }),
      el("span", { text: "Líquido das velas" }),
    ]),
  ]);
}

function dicaGrafico() {
  return el("div", {
    class: "grafico-dica",
    hidden: "hidden",
    role: "tooltip",
    "aria-hidden": "true",
  }, [
    el("p", { class: "grafico-dica-titulo", "data-dica": "titulo", text: "" }),
    el("dl", { class: "grafico-dica-lista" }, [
      el("div", {}, [
        el("dt", { text: "Faturamento bruto" }),
        el("dd", { "data-dica": "bruto", text: "" }),
      ]),
      el("div", {}, [
        el("dt", { text: "Frete" }),
        el("dd", { "data-dica": "frete", text: "" }),
      ]),
      el("div", {}, [
        el("dt", { text: "Taxas do Mercado Pago" }),
        el("dd", { "data-dica": "taxas", text: "" }),
      ]),
      el("div", { "data-dica-linha": "antecipacao", hidden: "hidden" }, [
        el("dt", { text: "Antecipação" }),
        el("dd", { "data-dica": "antecipacao", text: "" }),
      ]),
      el("div", {}, [
        el("dt", { text: "Valor líquido das velas" }),
        el("dd", { "data-dica": "liquido", text: "" }),
      ]),
    ]),
    el("p", { class: "grafico-dica-nota", "data-dica": "nota", hidden: "hidden", text: "" }),
  ]);
}

function tituloAcumulado(metrica) {
  if (metrica === METRICA_PEDIDOS) return "Acumulado de pedidos";
  if (metrica === METRICA_VELAS) return "Acumulado de velas";
  return "Acumulado em R$";
}

function notaAcumulado(metrica) {
  if (metrica === METRICA_PEDIDOS) return "Pedidos somados dia a dia, no mesmo período.";
  if (metrica === METRICA_VELAS) return "Velas somadas dia a dia, no mesmo período.";
  return "Valor vendido somado dia a dia, no mesmo período.";
}

function rotuloLinhaAcumulado(metrica) {
  if (metrica === METRICA_PEDIDOS) return "Linha dos pedidos acumulados no período";
  if (metrica === METRICA_VELAS) return "Linha das velas acumuladas no período";
  return "Linha do valor acumulado no período";
}

function formatarAcumulado(valor, metrica) {
  if (metrica === METRICA_REAIS) return formatarPreco(valor || 0);
  return String(valor || 0);
}

function graficoLinha(pontos, metrica, diaAtivo, larguraInformada) {
  const largura = Math.max(280, larguraInformada || 640);
  const altura = 180;
  const esquerda = 80;
  const direita = 16;
  const topo = 16;
  const base = 28;
  const mioloL = largura - esquerda - direita;
  const mioloA = altura - topo - base;
  const maior = Math.max(0, ...pontos.map((ponto) => ponto.acumulado));
  const eixo = eixoBonito(maior, metrica);
  const maximo = Math.max(eixo.teto, 1);
  const n = Math.max(pontos.length, 1);
  const slot = mioloL / n;
  const svg = svgEl("svg", {
    class: "grafico",
    viewBox: "0 0 " + largura + " " + altura,
    width: String(largura),
    height: String(altura),
    role: "img",
    "aria-label": rotuloLinhaAcumulado(metrica),
  });

  for (const marca of eixo.marcas) {
    const y = topo + mioloA - (marca / maximo) * mioloA;
    svg.append(svgEl("line", {
      x1: String(esquerda),
      x2: String(largura - direita),
      y1: String(y),
      y2: String(y),
      class: "grafico-fio",
    }));
    svg.append(svgEl("text", {
      x: String(esquerda - 8),
      y: String(y + 4),
      class: "grafico-eixo",
      "text-anchor": "end",
    }, [document.createTextNode(rotuloEixo(marca, metrica))]));
  }

  const coords = pontos.map((ponto, indice) => {
    const x = esquerda + slot * indice + slot / 2;
    const y = topo + mioloA - (ponto.acumulado / maximo) * mioloA;
    return x.toFixed(1) + "," + y.toFixed(1);
  });
  if (coords.length) {
    svg.append(svgEl("polyline", {
      points: coords.join(" "),
      class: "grafico-linha",
    }));
  }
  pontos.forEach((ponto, indice) => {
    if (ponto.dia !== diaAtivo) return;
    const x = esquerda + slot * indice + slot / 2;
    const y = topo + mioloA - (ponto.acumulado / maximo) * mioloA;
    svg.append(svgEl("circle", {
      cx: String(x),
      cy: String(y),
      r: "4",
      class: "grafico-ponto",
    }));
  });

  const passo = passoDosDias(n);
  pontos.forEach((ponto, indice) => {
    if (indice % passo !== 0 && indice !== n - 1) return;
    const x = esquerda + slot * indice + slot / 2;
    svg.append(svgEl("text", {
      x: String(x),
      y: String(altura - 8),
      class: "grafico-dia-rotulo",
      "text-anchor": "middle",
    }, [document.createTextNode(String(Number(ponto.dia.slice(8))))]));
  });
  return svg;
}

function captionTabela(metrica) {
  if (metrica === METRICA_PEDIDOS) return "Vendas do período, por dia, e o acumulado de pedidos.";
  if (metrica === METRICA_VELAS) return "Vendas do período, por dia, e o acumulado de velas.";
  return "Faturamento bruto e líquido do período, por dia, e o acumulado em reais.";
}

function tabelaOculta(pontos, metrica) {
  const reais = metrica === METRICA_REAIS;
  const corpo = pontos.map((ponto) => el("tr", {}, [
    el("td", { text: rotuloDia(ponto.dia) }),
    el("td", { text: reais ? formatarPreco(ponto.valor) : String(ponto.valor) }),
    reais ? el("td", { text: formatarPreco(ponto.liquidoVelas || 0) }) : null,
    el("td", { text: formatarAcumulado(ponto.acumulado, metrica) }),
  ]));
  return el("table", { class: "sr-only" }, [
    el("caption", { text: captionTabela(metrica) }),
    el("thead", {}, [
      el("tr", {}, [
        el("th", { scope: "col", text: "Dia" }),
        el("th", {
          scope: "col",
          text: metrica === METRICA_PEDIDOS ? "Pedidos" : metrica === METRICA_VELAS ? "Velas" : "Bruto",
        }),
        reais ? el("th", { scope: "col", text: "Líquido" }) : null,
        el("th", { scope: "col", text: "Acumulado" }),
      ]),
    ]),
    el("tbody", {}, corpo),
  ]);
}

function botaoMetrica(valor, nome, atual) {
  return el("button", {
    type: "button",
    "data-metrica": valor,
    "aria-pressed": atual === valor ? "true" : "false",
    text: nome,
  });
}

function notaSemLiquido(n) {
  if (!n) return "";
  if (n === 1) return "1 pedido sem o líquido salvo";
  return n + " pedidos sem o líquido salvo";
}

function cartaoFinanceiro(rotulo, bloco, faturamentoFallback) {
  const faturamento = bloco && bloco.faturamentoCentavos != null
    ? bloco.faturamentoCentavos
    : faturamentoFallback;
  const temLiquido = Boolean(bloco) && (bloco.semTaxa === 0 || bloco.liquidoVelasCentavos > 0);
  const liquidoParcial = Boolean(bloco) && bloco.semTaxa > 0;
  const nota = notaFinanceiro(bloco);
  const efetiva = taxaEfetivaDoBloco(bloco);
  const metodos = notaMetodosPagamento(bloco);
  const temTaxas = Boolean(bloco) && (bloco.taxasMpCentavos > 0 || bloco.faturamentoComTaxaCentavos > 0);
  const antecipacao = bloco && bloco.taxaAntecipacaoCentavos > 0
    ? formatarPreco(bloco.taxaAntecipacaoCentavos).replace(/\s/g, " ")
    : "";
  const padrao = bloco && temTaxas
    ? formatarPreco(bloco.taxaPadraoCentavos || 0).replace(/\s/g, " ")
    : "";
  return el("li", { class: "numero numero-financeiro" }, [
    el("span", { class: "numero-rotulo", text: rotulo }),
    el("span", { class: "numero-valor", text: formatarPreco(faturamento) }),
    el("span", { class: "numero-subrotulo", text: "Faturamento total" }),
    temLiquido
      ? el("span", { class: "numero-liquido" }, [
        el("span", {
          class: "numero-liquido-rotulo",
          text: liquidoParcial ? "Valor líquido (parcial)" : "Valor líquido",
        }),
        el("span", { class: "numero-liquido-valor", text: formatarPreco(bloco.liquidoVelasCentavos) }),
      ])
      : null,
    efetiva.texto
      ? el("span", { class: "numero-meta" }, [
        el("span", {
          class: "numero-meta-rotulo",
          text: efetiva.parcial ? "Taxa MP efetiva*" : "Taxa MP efetiva",
        }),
        el("span", { class: "numero-meta-valor", text: efetiva.texto }),
      ])
      : null,
    temTaxas
      ? el("span", {
        class: "numero-meta numero-meta-taxas",
        text: antecipacao
          ? "Padrão " + padrao + " · antecipação " + antecipacao
          : "Taxa padrão " + padrao,
      })
      : null,
    metodos ? el("span", { class: "numero-meta numero-meta-metodos", text: metodos }) : null,
    efetiva.parcial
      ? el("span", {
        class: "numero-meta numero-meta-sutil",
        text: "* Sobre pedidos com taxa registrada",
      })
      : null,
    nota ? el("span", { class: "numero-nota", text: nota }) : null,
  ]);
}

function cartoes(resumo) {
  const nota = notaSemLiquido(resumo.pagosSemLiquido);
  return el("ul", { class: "numeros" }, [
    el("li", { class: "numero numero-link" }, [
      el("a", { href: "/embalar", class: "numero-ancora" }, [
        el("span", { class: "numero-rotulo", text: "Para embalar" }),
        el("span", { class: "numero-valor", text: String(resumo.paraEmbalar) }),
        el("span", {
          class: "numero-nota",
          text: resumo.paraEmbalar
            ? rotuloVelas(resumo.velasParaEmbalar) + " a separar. Ver lista."
            : "Nada pago esperando. Ver lista.",
        }),
      ]),
    ]),
    el("li", { class: "numero numero-link" }, [
      el("a", { href: "/embalar", class: "numero-ancora" }, [
        el("span", { class: "numero-rotulo", text: "Aguardando envio" }),
        el("span", { class: "numero-valor", text: String(resumo.aguardandoEnvio) }),
        el("span", { class: "numero-nota", text: "Inclui retirada pronta." }),
      ]),
    ]),
    cartaoFinanceiro("Semana", resumo.semana, resumo.vendasSemanaCentavos),
    cartaoFinanceiro("Mês", resumo.mes, resumo.vendasMesCentavos),
    el("li", { class: "numero" }, [
      el("span", { class: "numero-rotulo", text: "Aguardando pagamento" }),
      el("span", { class: "numero-valor", text: String(resumo.aguardandoPagamento) }),
    ]),
    el("li", { class: "numero" }, [
      el("span", { class: "numero-rotulo", text: "A liberar" }),
      el("span", { class: "numero-valor", text: formatarPreco(resumo.aLiberarCentavos) }),
      nota ? el("span", { class: "numero-nota", text: nota }) : null,
    ]),
  ]);
}

function listaVelasInicio(grupos) {
  if (!grupos.length) {
    return el("p", { class: "vazio", text: "Nenhuma vela cadastrada." });
  }
  return el("div", { class: "colecoes" }, grupos.map((grupo) =>
    el("section", { class: "colecao" }, [
      el("h3", { class: "colecao-nome", text: grupo.colecao }),
      el("ul", { class: "velas-resumo" }, grupo.itens.map((vela) => {
        const qtd = el("span", { class: "vela-qtd" }, [
          vela.baixo ? ponto("para") : null,
          document.createTextNode(rotuloDisponivel(vela.disponivel)),
          vela.reservado > 0
            ? el("span", { class: "vela-reserva", text: rotuloReservado(vela.reservado) })
            : null,
          vela.baixo ? el("span", { class: "marca-baixo", text: "baixo" }) : null,
        ]);
        const nome = vela.ativo ? vela.nome : vela.nome + ", inativa";
        return el("li", { class: vela.baixo ? "vela-resumo baixo" : "vela-resumo" }, [
          el("span", { class: "vela-nome", text: nome }),
          qtd,
        ]);
      })),
    ]),
  ));
}

export function mioloInicio(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando o início.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "inicio");

  const serie = estado.serie;
  const pontos = serie && serie.pontos ? serie.pontos : [];
  const aviso = estado.avisoPeriodo
    ? el("p", { class: "alerta", role: "alert", text: estado.avisoPeriodo })
    : null;

  return el("div", {}, [
    cartoes(estado.resumo),
    el("section", { class: "bloco", "aria-labelledby": "titulo-estoque-inicio" }, [
      el("h2", { id: "titulo-estoque-inicio", text: "Estoque" }),
      estado.erroEstoque
        ? el("p", { class: "alerta", role: "alert", text: estado.erroEstoque })
        : listaVelasInicio(estado.grupos || []),
    ]),
    el("section", { class: "bloco", "aria-labelledby": "titulo-vendas" }, [
      el("h2", { id: "titulo-vendas", text: "Vendas" }),
      el("div", { class: "grafico-topo" }, [
        el("div", { class: "mes-nav" }, [
          el("button", {
            type: "button",
            class: "seta",
            "data-mes": "-1",
            "aria-label": "Mês anterior",
            disabled: estado.podeVoltar ? null : "disabled",
          }, [chevron("esquerda")]),
          el("p", { class: "mes-titulo", text: estado.tituloPeriodo }),
          el("button", {
            type: "button",
            class: "seta",
            "data-mes": "1",
            "aria-label": "Próximo mês",
            disabled: estado.podeAvancar ? null : "disabled",
          }, [chevron("direita")]),
        ]),
        el("div", { class: "segmento", role: "group", "aria-label": "Medida do gráfico" }, [
          botaoMetrica(METRICA_REAIS, "R$", estado.metrica),
          botaoMetrica(METRICA_PEDIDOS, "Pedidos", estado.metrica),
          botaoMetrica(METRICA_VELAS, "Velas", estado.metrica),
        ]),
      ]),
      el("form", { id: "periodo-grafico", class: "periodo" }, [
        el("div", { class: "filtro" }, [
          el("label", { for: "periodo-de", text: "De" }),
          el("input", { id: "periodo-de", name: "de", type: "date", value: estado.de || "" }),
        ]),
        el("div", { class: "filtro" }, [
          el("label", { for: "periodo-ate", text: "Até" }),
          el("input", { id: "periodo-ate", name: "ate", type: "date", value: estado.ate || "" }),
        ]),
        el("div", { class: "periodo-acoes" }, [
          el("button", { class: "botao botao-secundario", type: "submit", text: "Aplicar" }),
          estado.personalizado
            ? el("button", { type: "button", class: "botao-texto", "data-este-mes": "1", text: "Este mês" })
            : null,
        ]),
      ]),
      aviso,
      pontos.length
        ? el("div", { class: "grafico-caixa" }, [
          estado.metrica === METRICA_REAIS ? legendaGraficoReais() : null,
          graficoBarras(pontos, estado.metrica, estado.diaAtivo, estado.largura),
          estado.metrica === METRICA_REAIS ? dicaGrafico() : null,
          tabelaOculta(pontos, estado.metrica),
        ])
        : el("p", { class: "vazio", text: "Nenhuma venda neste período." }),
      el("p", {
        class: "grafico-leitura",
        "aria-live": "polite",
        text: leituraDoPeriodo(serie, estado.metrica, estado.diaAtivo),
      }),
    ]),
    el("section", { class: "bloco", "aria-labelledby": "titulo-acumulado" }, [
      el("h2", { id: "titulo-acumulado", text: tituloAcumulado(estado.metrica) }),
      el("p", { class: "grafico-nota", text: notaAcumulado(estado.metrica) }),
      pontos.length
        ? el("div", { class: "grafico-caixa" }, [graficoLinha(pontos, estado.metrica, estado.diaAtivo, estado.largura)])
        : null,
    ]),
  ]);
}

export function paginaInicio(estado) {
  return el("div", { class: "pagina pagina-inicio" }, [
    titulo("Início"),
    el("div", { id: "regiao-inicio" }, [mioloInicio(estado)]),
  ]);
}

function linhaHistorico(mov) {
  const data = formatarData(mov.created_at);
  const texto = data ? data.texto.replace(/\/\d{4},/, "") : "—";
  const tempo = el("time", { text: texto });
  if (data) tempo.setAttribute("datetime", data.iso);
  const nota = textoParaQuem(mov);
  return {
    data: tempo,
    tipo: rotuloMovimento(mov.tipo, mov.motivo),
    vela: mov.produto_nome || mov.produto_id || "—",
    pedido: mov.pedido_codigo || "—",
    qtd: formatarQuantidadeMovimento(mov.quantidade),
    saldo: String(mov.saldo_disponivel),
    obs: nota || "—",
  };
}

function historicoTabela(movimentos, opcoes) {
  const comVela = Boolean(opcoes && opcoes.comVela);
  const vazio = (opcoes && opcoes.vazio) || "Nenhum movimento ainda. Entrada, saída e ajuste aparecem aqui.";
  const legenda = (opcoes && opcoes.legenda) || "Movimentos desta vela, do mais recente ao mais antigo.";
  const obsTitulo = (opcoes && opcoes.obsTitulo) || "Observação";
  if (!movimentos.length) {
    return el("p", { class: "vazio", text: vazio });
  }
  const linhas = movimentos.map((mov) => {
    const item = linhaHistorico(mov);
    return el("tr", {}, [
      el("td", { "data-campo": "data" }, [item.data]),
      comVela ? el("td", { "data-campo": "vela", text: item.vela }) : null,
      el("td", { "data-campo": "tipo", text: item.tipo }),
      el("td", { "data-campo": "pedido", text: item.pedido }),
      el("td", { "data-campo": "qtd", text: item.qtd }),
      el("td", { "data-campo": "saldo", text: item.saldo }),
      el("td", { "data-campo": "obs", text: item.obs }),
    ]);
  });
  const cards = movimentos.map((mov) => {
    const item = linhaHistorico(mov);
    return el("li", {}, [
      el("article", { class: "pedido movimento" }, [
        el("h3", { class: "codigo", text: item.tipo }),
        el("dl", {}, [
          el("dt", { text: "Data" }),
          el("dd", {}, [item.data.cloneNode(true)]),
          comVela ? el("dt", { text: "Vela" }) : null,
          comVela ? el("dd", { text: item.vela }) : null,
          el("dt", { text: "Pedido" }),
          el("dd", { text: item.pedido }),
          el("dt", { text: "Quantidade" }),
          el("dd", { text: item.qtd }),
          el("dt", { text: "Saldo depois" }),
          el("dd", { text: item.saldo }),
          el("dt", { text: "Observação" }),
          el("dd", { text: item.obs }),
        ]),
      ]),
    ]);
  });
  const cabecalho = [
    el("th", { scope: "col", text: "Data" }),
    comVela ? el("th", { scope: "col", text: "Vela" }) : null,
    el("th", { scope: "col", text: "Tipo" }),
    el("th", { scope: "col", text: "Pedido" }),
    el("th", { scope: "col", class: "th-num", text: "Quantidade" }),
    el("th", { scope: "col", class: "th-num", text: "Saldo depois" }),
    el("th", { scope: "col", text: obsTitulo }),
  ];
  return el("div", {}, [
    el("div", { class: "rolagem so-larga" }, [
      el("table", { class: comVela ? "tabela-historico tabela-movimentos" : "tabela-historico" }, [
        el("caption", { class: "sr-only", text: legenda }),
        el("thead", {}, [el("tr", {}, cabecalho)]),
        el("tbody", {}, linhas),
      ]),
    ]),
    el("ol", { class: "pedidos-pilha so-estreita" }, cards),
  ]);
}

function painelVela(estado) {
  const vela = estado.vela;
  if (!vela) return null;
  const aviso = estado.aviso
    ? el("p", { class: "alerta", role: "alert", text: estado.aviso })
    : null;
  const nota = estado.nota
    ? el("p", { class: "nota-ok", role: "status", text: estado.nota })
    : null;
  const travado = estado.salvando ? "disabled" : null;
  const forms = vela.temLinha
    ? [
      el("form", { id: "form-entrada", class: "form-estoque", "data-produto": vela.id }, [
        el("h3", { text: "Entrada de produção" }),
        el("label", { for: "entrada-quantidade", text: "Quantidade" }),
        el("input", {
          id: "entrada-quantidade",
          name: "quantidade",
          type: "number",
          min: "1",
          max: "100000",
          step: "1",
          inputmode: "numeric",
          value: estado.rascunhoQuantidade || "",
        }),
        el("label", { for: "entrada-obs", text: "Observação" }),
        el("input", {
          id: "entrada-obs",
          name: "observacao",
          type: "text",
          maxlength: "400",
          value: estado.rascunhoObs || "",
          autocomplete: "off",
        }),
        el("button", {
          class: "botao",
          type: "submit",
          disabled: travado,
          text: estado.salvando ? "Salvando…" : "Registrar entrada",
        }),
      ]),
      el("form", { id: "form-saida", class: "form-estoque", "data-produto": vela.id }, [
        el("h3", { text: "Registrar saída" }),
        el("p", {
          id: "saida-nota",
          class: "form-nota",
          text: "Vela que saiu sem venda. Não vira pedido e não entra no faturamento.",
        }),
        el("label", { for: "saida-quantidade", text: "Quantidade" }),
        el("input", {
          id: "saida-quantidade",
          name: "quantidade",
          type: "number",
          min: "1",
          max: "100000",
          step: "1",
          inputmode: "numeric",
          required: "required",
          value: estado.rascunhoSaidaQtd || "",
          "aria-describedby": "saida-nota",
        }),
        el("label", { for: "saida-motivo", text: "Motivo" }),
        el("select", {
          id: "saida-motivo",
          name: "motivo",
          required: "required",
        }, [
          el("option", {
            value: "",
            text: "Escolha",
            selected: estado.rascunhoSaidaMotivo ? null : "selected",
          }),
          ...MOTIVOS_SAIDA.map((item) => el("option", {
            value: item.valor,
            text: item.rotulo,
            selected: estado.rascunhoSaidaMotivo === item.valor ? "selected" : null,
          })),
        ]),
        el("label", { for: "saida-para", text: "Para quem" }),
        el("input", {
          id: "saida-para",
          name: "destinatario",
          type: "text",
          maxlength: "80",
          value: estado.rascunhoSaidaPara || "",
          autocomplete: "off",
          placeholder: "Opcional",
        }),
        el("label", { for: "saida-obs", text: "Observação" }),
        el("input", {
          id: "saida-obs",
          name: "observacao",
          type: "text",
          maxlength: "400",
          value: estado.rascunhoSaidaObs || "",
          autocomplete: "off",
        }),
        el("button", {
          class: "botao",
          type: "submit",
          disabled: travado,
          text: estado.salvando ? "Salvando…" : "Registrar saída",
        }),
      ]),
      el("form", { id: "form-ajuste", class: "form-estoque", "data-produto": vela.id }, [
        el("h3", { text: "Ajuste rápido" }),
        el("label", { for: "ajuste-disponivel", text: "Disponível correto" }),
        el("input", {
          id: "ajuste-disponivel",
          name: "disponivel",
          type: "number",
          min: "0",
          max: "100000",
          step: "1",
          inputmode: "numeric",
          value: estado.rascunhoAjuste != null && estado.rascunhoAjuste !== ""
            ? estado.rascunhoAjuste
            : String(vela.disponivel),
        }),
        el("label", { for: "ajuste-motivo", text: "Motivo" }),
        el("input", {
          id: "ajuste-motivo",
          name: "motivo",
          type: "text",
          maxlength: "400",
          value: estado.rascunhoMotivo || "",
          autocomplete: "off",
        }),
        el("button", {
          class: "botao botao-secundario",
          type: "submit",
          disabled: travado,
          text: estado.salvando ? "Salvando…" : "Ajustar",
        }),
      ]),
    ]
    : [el("p", { class: "vazio", text: "Essa vela ainda não tem linha de estoque." })];

  return el("aside", {
    class: "detalhe detalhe-estoque",
    id: "painel-estoque",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": "estoque-titulo",
  }, [
    el("div", { class: "detalhe-topo" }, [
      el("h2", { id: "estoque-titulo", text: vela.nome }),
      el("button", {
        type: "button",
        class: "fechar",
        "data-fechar-vela": "1",
        "aria-label": "Fechar estoque",
        text: "Fechar",
      }),
    ]),
    el("p", { class: "detalhe-meta", text: vela.colecao }),
    el("p", { class: "estoque-saldos" }, [
      document.createTextNode(rotuloDisponivel(vela.disponivel)),
      vela.baixo ? el("span", { class: "marca-baixo", text: "baixo" }) : null,
      document.createTextNode(" · " + rotuloReservado(vela.reservado)),
    ]),
    aviso,
    nota,
    ...forms,
    el("div", { class: "detalhe-bloco" }, [
      el("h3", { text: "Histórico" }),
      estado.historicoCarregando
        ? el("p", { class: "vazio", text: "Carregando o histórico." })
        : historicoTabela(estado.movimentos || []),
    ]),
  ]);
}

function textoParaEmbalar(qtd) {
  if (qtd == null) return document.createTextNode("—");
  if (!qtd) return document.createTextNode("0");
  return el("a", {
    href: "/embalar",
    class: "link-embalar",
    "aria-label": rotuloVelas(qtd) + " pagas aguardando embalagem. Abrir Para embalar.",
    text: String(qtd),
  });
}

function tabelaEstoque(grupos, abertaId) {
  const blocos = grupos.map((grupo) => {
    const linhas = grupo.itens.map((vela) => {
      const aberta = vela.id === abertaId;
      const nome = el("span", {}, [
        document.createTextNode(vela.nome),
        vela.ativo ? null : el("span", { class: "marca-baixo", text: "inativa" }),
      ]);
      const disponivel = el("span", { class: "status" }, [
        vela.baixo ? ponto("para") : null,
        document.createTextNode(String(vela.disponivel)),
        vela.baixo ? el("span", { class: "marca-baixo", text: "baixo" }) : null,
      ]);
      return el("tr", {
        class: aberta ? "pedido-linha aberta" : "pedido-linha",
        "data-vela": vela.id,
        tabindex: "0",
        role: "button",
        "aria-pressed": aberta ? "true" : "false",
        "aria-label": vela.nome + ", " + rotuloDisponivel(vela.disponivel),
      }, [
        el("td", { "data-campo": "vela" }, [nome]),
        el("td", { "data-campo": "disponivel" }, [disponivel]),
        el("td", { "data-campo": "reservado", text: String(vela.reservado) }),
        el("td", { "data-campo": "para-embalar" }, [textoParaEmbalar(vela.paraEmbalar)]),
      ]);
    });
    return el("section", { class: "colecao" }, [
      el("h3", { class: "colecao-nome", text: grupo.colecao }),
      el("div", { class: "rolagem so-larga" }, [
        el("table", {}, [
          el("caption", { class: "sr-only", text: "Velas de " + grupo.colecao + "." }),
          el("thead", {}, [
            el("tr", {}, [
              el("th", { scope: "col", text: "Vela" }),
              el("th", { scope: "col", text: "Disponível" }),
              el("th", { scope: "col", text: "Reservado" }),
              el("th", { scope: "col", text: "Paga, aguardando embalagem" }),
            ]),
          ]),
          el("tbody", {}, linhas),
        ]),
      ]),
      el("ol", { class: "pedidos-pilha so-estreita" }, grupo.itens.map((vela) => {
        const aberta = vela.id === abertaId;
        return el("li", {}, [
          el("article", {
            class: aberta ? "pedido aberta" : "pedido",
            "data-vela": vela.id,
            tabindex: "0",
            role: "button",
            "aria-pressed": aberta ? "true" : "false",
          }, [
            el("h2", {}, [
              el("span", { class: "codigo", text: vela.nome }),
              vela.baixo ? el("span", { class: "marca-baixo", text: "baixo" }) : null,
            ]),
            el("dl", {}, [
              el("dt", { text: "Coleção" }),
              el("dd", { text: vela.colecao }),
              el("dt", { text: "Disponível" }),
              el("dd", { text: String(vela.disponivel) }),
              el("dt", { text: "Reservado" }),
              el("dd", { text: String(vela.reservado) }),
              el("dt", { text: "Paga, a embalar" }),
              el("dd", {}, [textoParaEmbalar(vela.paraEmbalar)]),
            ]),
          ]),
        ]);
      })),
    ]);
  });
  return el("div", { class: "lista-estoque" }, blocos);
}

export function mioloEstoque(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando o estoque.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "estoque");
  const grupos = estado.grupos || [];
  const lista = grupos.length
    ? tabelaEstoque(grupos, estado.vela && estado.vela.id)
    : el("p", { class: "vazio", text: "Nenhuma vela cadastrada." });
  return el("div", { class: estado.vela ? "pedidos-com-detalhe" : "pedidos-so-lista" }, [
    lista,
    estado.vela
      ? el("div", { class: "detalhe-camada", "data-fechar-fundo": "vela" }, [painelVela(estado)])
      : null,
  ]);
}

export function paginaEstoque(estado) {
  return el("div", { class: "pagina pagina-estoque" }, [
    titulo("Estoque"),
    el("p", { class: "lede" }, [
      document.createTextNode("Pagas, aguardando embalagem: "),
      el("a", { href: "/embalar", text: "ver pedidos para embalar" }),
      document.createTextNode("."),
    ]),
    el("div", { id: "regiao-estoque" }, [mioloEstoque(estado)]),
  ]);
}

function filtrosMovimentos(estado) {
  const velas = (estado.velas || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return el("form", { class: "filtros", id: "filtros-movimentos" }, [
    el("div", { class: "filtro" }, [
      el("label", { for: "mov-tipo", text: "Tipo" }),
      el("select", { id: "mov-tipo", name: "tipo" }, FILTROS_MOVIMENTO.map((item) => el("option", {
        value: item.valor,
        text: item.rotulo,
        selected: (estado.filtroTipo || "") === item.valor ? "selected" : null,
      }))),
    ]),
    el("div", { class: "filtro" }, [
      el("label", { for: "mov-vela", text: "Vela" }),
      el("select", { id: "mov-vela", name: "vela" }, [
        el("option", { value: "", text: "Todas", selected: estado.filtroVela ? null : "selected" }),
        ...velas.map((vela) => el("option", {
          value: vela.id,
          text: vela.nome,
          selected: estado.filtroVela === vela.id ? "selected" : null,
        })),
      ]),
    ]),
  ]);
}

function listaMovimentos(estado) {
  const linhas = estado.linhas || [];
  const vazio = (estado.filtroTipo || estado.filtroVela)
    ? "Nenhum movimento com esse filtro."
    : "Nenhum movimento ainda.";
  const tabela = historicoTabela(linhas, {
    comVela: true,
    vazio,
    legenda: "Movimentos de todas as velas, do mais recente ao mais antigo.",
    obsTitulo: "Para quem / observação",
  });
  const noTeto = estado.temMais && estado.limite >= TETO_MOVIMENTOS;
  const mais = estado.temMais && !noTeto
    ? el("button", {
      type: "button",
      class: "botao botao-secundario",
      "data-movimentos-mais": "1",
      text: "Ver mais antigos",
    })
    : null;
  const teto = noTeto
    ? el("p", { class: "grafico-nota", text: "Há movimentos mais antigos. Afine o filtro por vela ou tipo." })
    : null;
  return el("div", {}, [tabela, mais, teto]);
}

export function mioloMovimentos(estado) {
  const corpo = estado.tipo === "carregando"
    ? esqueleto("Carregando os movimentos.")
    : estado.tipo === "erro"
      ? avisoErro(estado.mensagem, "movimentos")
      : listaMovimentos(estado);
  return el("div", {}, [filtrosMovimentos(estado), corpo]);
}

export function paginaMovimentos(estado) {
  return el("div", { class: "pagina pagina-movimentos" }, [
    titulo("Movimentos"),
    el("p", {
      class: "lede",
      text: "Vendas, saídas sem venda, produção, ajustes, devoluções e reservas. Saída não entra em pedido nem em faturamento.",
    }),
    el("div", { id: "regiao-movimentos" }, [mioloMovimentos(estado)]),
  ]);
}

function cartaoEmbalar(pedido, estado) {
  const quando = pedido.pago_em || pedido.created_at;
  const data = formatarData(quando);
  const tempo = tempoDesde(quando, estado.agora);
  const salvando = estado.salvandoId === pedido.id;
  const itens = el("ul", { class: "embalar-itens" }, pedido.itens.map((item) =>
    el("li", {}, [
      el("span", { class: "embalar-qtd", text: item.qtd + "×" }),
      document.createTextNode(" " + item.nome),
    ]),
  ));
  return el("li", {}, [
    el("article", { class: "pedido embalar-cartao", "aria-labelledby": "embalar-" + pedido.id }, [
      el("h2", { id: "embalar-" + pedido.id }, [
        el("span", { class: "codigo", text: pedido.codigo || "—" }),
        pedidoManual(pedido) ? el("span", { class: "selo", text: "Manual" }) : null,
        pedido.teste ? el("span", { class: "marca-baixo", text: "teste" }) : null,
      ]),
      el("dl", {}, [
        el("dt", { text: "Cliente" }),
        el("dd", { text: pedido.cliente_nome || "—" }),
        el("dt", { text: "Velas" }),
        el("dd", {}, [itens]),
        el("dt", { text: "Entrega" }),
        el("dd", { text: rotuloEntrega(pedido) }),
        el("dt", { text: "Pago" }),
        el("dd", {}, [
          data
            ? el("time", { datetime: data.iso, title: data.texto, text: tempo || data.texto })
            : document.createTextNode("—"),
        ]),
        el("dt", { text: "Etiqueta" }),
        el("dd", { text: rotuloEtiquetaEmbalar(pedido) }),
      ]),
      el("div", { class: "embalar-acoes" }, [
        el("button", {
          type: "button",
          class: "botao",
          "data-embalar": pedido.id,
          disabled: salvando ? "disabled" : null,
          "aria-label": "Marcar o pedido " + (pedido.codigo || "") + " como embalado",
          text: salvando ? "Salvando…" : "Marcar como embalado",
        }),
      ]),
    ]),
  ]);
}

function cartaoEmbalado(pedido, estado) {
  const data = formatarData(pedido.embalado_em);
  const salvando = estado.salvandoId === pedido.id;
  return el("li", { class: "embalado-linha" }, [
    el("span", { class: "codigo", text: pedido.codigo || "—" }),
    el("span", { text: pedido.cliente_nome || "—" }),
    el("span", { class: "embalado-quando", text: data ? "embalado em " + data.texto : "embalado" }),
    el("button", {
      type: "button",
      class: "botao-texto",
      "data-desembalar": pedido.id,
      disabled: salvando ? "disabled" : null,
      "aria-label": "Desfazer embalado do pedido " + (pedido.codigo || ""),
      text: salvando ? "Salvando…" : "Desfazer embalado",
    }),
  ]);
}

function totaisEmbalar(linhas) {
  const { velas, total } = totaisPorVela(linhas);
  if (!velas.length) return null;
  return el("section", { class: "bloco embalar-totais", "aria-labelledby": "titulo-separar" }, [
    el("h2", { id: "titulo-separar", text: "Velas a separar" }),
    el("ul", { class: "velas-resumo" }, velas.map((vela) =>
      el("li", { class: "vela-resumo" }, [
        el("span", { class: "vela-nome", text: vela.nome }),
        el("span", { class: "vela-qtd", text: String(vela.qtd) }),
      ]),
    )),
    el("p", { class: "embalar-total", text: "Total: " + rotuloVelas(total) + " em " + linhas.length + (linhas.length === 1 ? " pedido." : " pedidos.") }),
  ]);
}

export function mioloEmbalar(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando os pedidos para embalar.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "embalar");
  const linhas = estado.linhas || [];
  const aviso = estado.aviso
    ? el("p", { class: "alerta", role: "alert", text: estado.aviso })
    : null;
  const nota = estado.nota
    ? el("p", { class: "nota-ok", role: "status", text: estado.nota })
    : null;
  return el("div", {}, [
    aviso,
    nota,
    el("div", { class: "filtro filtro-toggle" }, [
      el("button", {
        type: "button",
        class: "toggle",
        "data-toggle-testes": "1",
        "aria-pressed": estado.mostrarTestes ? "true" : "false",
        text: estado.mostrarTestes ? "Esconder testes" : "Mostrar testes",
      }),
    ]),
    linhas.length
      ? el("div", {}, [
        totaisEmbalar(linhas),
        el("p", { class: "lede", text: linhas.length + (linhas.length === 1 ? " pedido" : " pedidos") + " para embalar. O mais antigo vem primeiro." }),
        el("ol", { class: "pedidos-pilha embalar-lista" }, linhas.map((pedido) => cartaoEmbalar(pedido, estado))),
      ])
      : el("p", { class: "vazio", text: "Nenhum pedido pago esperando embalagem." }),
    (estado.embalados || []).length
      ? el("section", { class: "bloco embalados", "aria-labelledby": "titulo-embalados" }, [
        el("h2", { id: "titulo-embalados", text: "Embalados, ainda não enviados" }),
        el("ul", { class: "embalados-lista" }, estado.embalados.map((p) => cartaoEmbalado(p, estado))),
      ])
      : null,
  ]);
}

export function paginaEmbalar(estado) {
  return el("div", { class: "pagina pagina-embalar" }, [
    titulo("Para embalar"),
    el("div", { id: "regiao-embalar" }, [mioloEmbalar(estado)]),
  ]);
}

function resumoClientes(lista, total) {
  if (!total) return "Nenhum cliente ainda.";
  if (lista.length !== total) {
    return lista.length + " de " + total + (total === 1 ? " cliente." : " clientes.");
  }
  return total + (total === 1 ? " cliente." : " clientes.");
}

function marcaTelefone(info) {
  return el("span", { class: "tel-pais" }, [
    el("span", { class: "tel-bandeira", "aria-hidden": "true", text: info.bandeira }),
    el("span", { class: "tel-rotulo", text: info.texto }),
  ]);
}

function grupoContato(telefone, nome) {
  const wa = botaoWa(linkWhatsApp(telefone), nome);
  const info = descreverTelefone(telefone);
  if (!info.internacional) return wa;
  return el("div", { class: "contato-tel" }, [marcaTelefone(info), wa]);
}

function tabelaClientes(clientes, aberta) {
  const corpo = clientes.map((cliente) => {
    const ultima = formatarDataCurta(cliente.ultimaCompra);
    const tempo = el("time", { text: ultima ? ultima.texto : "—" });
    if (ultima) tempo.setAttribute("datetime", ultima.iso);
    const wa = grupoContato(cliente.telefone, cliente.nome);
    const marcada = aberta && aberta.chave === cliente.chave;
    return el("tr", {
      class: marcada ? "pedido-linha aberta" : "pedido-linha",
      "data-cliente": cliente.chave,
      tabindex: "0",
      role: "button",
      "aria-pressed": marcada ? "true" : "false",
    }, [
      el("td", { "data-campo": "cliente", text: cliente.nome }),
      el("td", { "data-campo": "contato" }, [wa]),
      el("td", { "data-campo": "qtd", text: String(cliente.quantidade) }),
      el("td", { "data-campo": "total", text: formatarPreco(cliente.totalCentavos) }),
      el("td", { "data-campo": "data" }, [tempo]),
    ]);
  });
  const cards = clientes.map((cliente) => {
    const ultima = formatarDataCurta(cliente.ultimaCompra);
    const tempo = el("time", { text: ultima ? ultima.texto : "—" });
    if (ultima) tempo.setAttribute("datetime", ultima.iso);
    const marcada = aberta && aberta.chave === cliente.chave;
    const info = descreverTelefone(cliente.telefone);
    const wa = linkWhatsApp(cliente.telefone);
    return el("li", {}, [
      el("article", {
        class: marcada ? "pedido aberta" : "pedido",
        "data-cliente": cliente.chave,
        tabindex: "0",
        role: "button",
        "aria-pressed": marcada ? "true" : "false",
      }, [
        el("h2", { text: cliente.nome }),
        el("dl", {}, [
          el("dt", { text: "Pedidos" }),
          el("dd", { text: String(cliente.quantidade) }),
          el("dt", { text: "Total" }),
          el("dd", { text: formatarPreco(cliente.totalCentavos) }),
          el("dt", { text: "Última compra" }),
          el("dd", {}, [tempo]),
        ]),
        info.internacional ? el("p", { class: "pedido-pais" }, [marcaTelefone(info)]) : null,
        wa ? el("p", { class: "pedido-wa" }, [botaoWa(wa, cliente.nome)]) : null,
      ]),
    ]);
  });
  return el("div", { class: "lista-clientes" }, [
    el("div", { class: "rolagem so-larga" }, [
      el("table", {}, [
        el("caption", { class: "sr-only", text: "Clientes, pela última compra." }),
        el("thead", {}, [
          el("tr", {}, [
            el("th", { scope: "col", text: "Cliente" }),
            el("th", { scope: "col", class: "th-contato", text: "WhatsApp" }),
            el("th", { scope: "col", class: "th-num", text: "Pedidos" }),
            el("th", { scope: "col", class: "th-num", text: "Total" }),
            el("th", { scope: "col", text: "Última compra" }),
          ]),
        ]),
        el("tbody", {}, corpo),
      ]),
    ]),
    el("ol", { class: "pedidos-pilha so-estreita" }, cards),
  ]);
}

function painelCliente(cliente) {
  const info = descreverTelefone(cliente.telefone);
  const wa = linkWhatsApp(cliente.telefone);
  const numero = info.internacional
    ? marcaTelefone(info)
    : document.createTextNode(info.numero || cliente.telefone);
  const compras = cliente.pedidos.length
    ? el("ol", { class: "compras" }, cliente.pedidos.map((pedido) => {
      const data = formatarData(pedido.created_at);
      const tempo = el("time", { text: data ? data.texto : "—" });
      if (data) tempo.setAttribute("datetime", data.iso);
      return el("li", {}, [
        el("button", {
          type: "button",
          class: "compra",
          "data-abrir-pedido": pedido.id,
        }, [
          el("span", { class: "compra-codigo", text: pedido.codigo ? "#" + pedido.codigo : "Pedido" }),
          tempo,
          el("span", { class: "compra-velas", text: formatarVelas(pedido.itens) }),
          el("span", { class: "compra-total", text: formatarPreco(pedido.total_centavos) }),
          el("span", { class: "status" }, [
            ponto(nivelStatus(pedido.status)),
            document.createTextNode(rotuloStatus(pedido.status)),
          ]),
        ]),
      ]);
    }))
    : el("p", { class: "vazio", text: "Nenhuma compra ainda." });

  return el("aside", {
    class: "detalhe",
    id: "painel-cliente",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": "cliente-titulo",
  }, [
    el("div", { class: "detalhe-topo" }, [
      el("h2", { id: "cliente-titulo", text: cliente.nome }),
      el("button", {
        type: "button",
        class: "fechar",
        "data-fechar-cliente": "1",
        "aria-label": "Fechar cliente",
        text: "Fechar",
      }),
    ]),
    el("div", { class: "detalhe-lista" }, [
      el("div", { class: "detalhe-campo" }, [
        el("span", { class: "detalhe-rotulo", text: "E-mail" }),
        el("div", { class: "detalhe-valor", text: cliente.email || "—" }),
      ]),
      el("div", { class: "detalhe-campo" }, [
        el("span", { class: "detalhe-rotulo", text: "CPF" }),
        el("div", { class: "detalhe-valor", text: cliente.cpf ? formatarCpf(cliente.cpf) : "—" }),
      ]),
      el("div", { class: "detalhe-campo" }, [
        el("span", { class: "detalhe-rotulo", text: "WhatsApp" }),
        el("div", { class: "detalhe-valor" }, [
          wa
            ? info.internacional
              ? el("a", {
                href: wa,
                class: "tel-link",
                target: "_blank",
                rel: "noopener noreferrer",
              }, [numero])
              : el("a", {
                href: wa,
                target: "_blank",
                rel: "noopener noreferrer",
                text: info.numero || cliente.telefone,
              })
            : el("span", { text: "—" }),
        ]),
      ]),
      el("div", { class: "detalhe-campo" }, [
        el("span", { class: "detalhe-rotulo", text: "Total" }),
        el("div", { class: "detalhe-valor", text: formatarPreco(cliente.totalCentavos) }),
      ]),
    ]),
    el("div", { class: "detalhe-bloco" }, [
      el("h3", { text: "Compras" }),
      compras,
    ]),
  ]);
}

export function mioloClientes(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando os clientes.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "clientes");

  const clientes = estado.clientes || [];
  const lista = clientes.length
    ? tabelaClientes(clientes, estado.cliente)
    : el("p", {
      class: "vazio",
      text: estado.total
        ? "Nenhum cliente com essa busca."
        : "Nenhuma compra ainda. Quando alguém comprar, a pessoa aparece aqui.",
    });

  return el("div", { class: estado.cliente ? "pedidos-com-detalhe" : "pedidos-so-lista" }, [
    el("form", { id: "busca-clientes", class: "filtros", role: "search" }, [
      el("div", { class: "filtro filtro-busca" }, [
        el("label", { for: "busca-clientes-campo", text: "Busca" }),
        el("input", {
          id: "busca-clientes-campo",
          name: "busca",
          type: "search",
          placeholder: "Nome, e-mail ou CPF",
          value: estado.busca || "",
          autocomplete: "off",
        }),
      ]),
    ]),
    el("p", { class: "resumo", text: resumoClientes(clientes, estado.total || 0) }),
    el("div", { class: "pedidos-miolo" }, [
      lista,
      estado.cliente
        ? el("div", { class: "detalhe-camada", "data-fechar-fundo": "cliente" }, [painelCliente(estado.cliente)])
        : null,
      estado.detalhePedido
        ? el("div", { class: "detalhe-camada camada-pedido", "data-fechar-fundo": "pedido" }, [estado.detalhePedido])
        : null,
    ]),
  ]);
}

export function paginaClientes(estado) {
  return el("div", { class: "pagina pagina-clientes" }, [
    titulo("Clientes"),
    el("div", { id: "regiao-clientes" }, [mioloClientes(estado)]),
  ]);
}

function resumoAvisos(lista) {
  const abertos = lista.filter((aviso) => !aviso.resolvido).length;
  if (!lista.length) return "";
  if (!abertos) return "Nada em aberto.";
  return abertos + (abertos === 1 ? " em aberto." : " em aberto.");
}

function linhaAviso(aviso, salvandoId) {
  const data = formatarData(aviso.created_at);
  const tempo = el("time", { text: data ? data.texto : "—" });
  if (data) tempo.setAttribute("datetime", data.iso);
  const resolvido = aviso.resolvido === true;
  const ocupado = salvandoId === aviso.id;
  const botao = el("button", {
    type: "button",
    class: "botao-texto aviso-acao",
    "data-resolver-aviso": aviso.id,
    "data-resolvido": resolvido ? "true" : "false",
    "aria-pressed": resolvido ? "true" : "false",
    text: resolvido ? "Reabrir" : "Resolver",
  });
  if (ocupado) botao.setAttribute("disabled", "disabled");
  return { tempo, botao, resolvido };
}

function tabelaAvisos(avisos, salvandoId) {
  const corpo = avisos.map((aviso) => {
    const { tempo, botao, resolvido } = linhaAviso(aviso, salvandoId);
    return el("tr", { class: resolvido ? "aviso-linha resolvido" : "aviso-linha" }, [
      el("td", { "data-campo": "data" }, [tempo]),
      el("td", { "data-campo": "tipo", text: rotuloTipoAviso(aviso.tipo) }),
      el("td", { "data-campo": "mensagem", text: aviso.mensagem }),
      el("td", { "data-campo": "acao" }, [botao]),
    ]);
  });
  const cards = avisos.map((aviso) => {
    const { tempo, botao, resolvido } = linhaAviso(aviso, salvandoId);
    return el("li", {}, [
      el("article", { class: resolvido ? "pedido aviso-card resolvido" : "pedido aviso-card" }, [
        el("p", { class: "aviso-meta" }, [
          tempo,
          el("span", { class: "aviso-tipo", text: rotuloTipoAviso(aviso.tipo) }),
        ]),
        el("p", { class: "aviso-mensagem", text: aviso.mensagem }),
        botao,
      ]),
    ]);
  });
  return el("div", { class: "lista-avisos" }, [
    el("div", { class: "rolagem so-larga" }, [
      el("table", {}, [
        el("caption", { class: "sr-only", text: "Avisos recentes." }),
        el("thead", {}, [
          el("tr", {}, [
            el("th", { scope: "col", text: "Data" }),
            el("th", { scope: "col", text: "Tipo" }),
            el("th", { scope: "col", text: "Mensagem" }),
            el("th", { scope: "col", class: "th-acao", text: "Situação" }),
          ]),
        ]),
        el("tbody", {}, corpo),
      ]),
    ]),
    el("ol", { class: "pedidos-pilha so-estreita" }, cards),
  ]);
}

export function mioloAvisos(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando os avisos.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "avisos");
  const lista = estado.avisos || [];
  if (!lista.length) return el("p", { class: "vazio", text: "Nenhum aviso por aqui." });
  return el("div", {}, [
    el("p", { class: "resumo", text: resumoAvisos(lista) }),
    tabelaAvisos(lista, estado.salvandoId || ""),
    estado.aviso ? el("p", { class: "aviso", role: "alert", text: estado.aviso }) : null,
  ]);
}

export function paginaAvisos(estado) {
  return el("div", { class: "pagina pagina-avisos" }, [
    titulo("Avisos"),
    el("div", { id: "regiao-avisos" }, [mioloAvisos(estado)]),
  ]);
}

function textoUsosCupom(cupom) {
  if (cupom.max_usos == null) return String(cupom.usos) + " / ∞";
  return String(cupom.usos) + " / " + String(cupom.max_usos);
}

function textoExpiraCupom(cupom) {
  if (!cupom.expira_em) return "Sem validade";
  const data = formatarDataCurta(cupom.expira_em);
  return data && data.texto ? data.texto : "Sem validade";
}

function linhaCupom(cupom) {
  const situacao = cupom.ativo ? "Ativo" : "Inativo";
  return {
    codigo: el("span", { class: "codigo", text: cupom.codigo }),
    desconto: rotuloDescontoCupom(cupom.percentual, cupom.max_velas),
    usos: textoUsosCupom(cupom),
    expira: textoExpiraCupom(cupom),
    regra: cupom.um_por_cliente ? "1 por cliente" : "Livre",
    situacao,
    ativo: cupom.ativo,
  };
}

function tabelaCupons(cupons, abertoId) {
  const corpo = cupons.map((cupom) => {
    const linha = linhaCupom(cupom);
    return el("tr", {
      class: cupom.id === abertoId ? "cupom-linha aberta" : "cupom-linha",
      "data-cupom": cupom.id,
      tabindex: "0",
    }, [
      el("td", { "data-campo": "codigo" }, [linha.codigo]),
      el("td", { "data-campo": "desconto", text: linha.desconto }),
      el("td", { "data-campo": "usos", text: linha.usos }),
      el("td", { "data-campo": "expira", text: linha.expira }),
      el("td", { "data-campo": "regra", text: linha.regra }),
      el("td", {
        "data-campo": "situacao",
        class: linha.ativo ? "cupom-ativo" : "cupom-inativo",
        text: linha.situacao,
      }),
    ]);
  });
  const cards = cupons.map((cupom) => {
    const linha = linhaCupom(cupom);
    return el("li", {}, [
      el("article", {
        class: cupom.id === abertoId
          ? "pedido cupom-card aberta"
          : (linha.ativo ? "pedido cupom-card" : "pedido cupom-card inativo"),
        "data-cupom": cupom.id,
        tabindex: "0",
      }, [
        el("p", { class: "cupom-meta" }, [
          linha.codigo,
          el("span", { class: linha.ativo ? "cupom-ativo" : "cupom-inativo", text: linha.situacao }),
        ]),
        el("p", { class: "cupom-detalhe", text: linha.desconto + " · " + linha.usos + " · " + linha.regra }),
        el("p", { class: "cupom-detalhe", text: linha.expira }),
      ]),
    ]);
  });
  return el("div", { class: "lista-cupons" }, [
    el("div", { class: "rolagem so-larga" }, [
      el("table", {}, [
        el("caption", { class: "sr-only", text: "Cupons de desconto." }),
        el("thead", {}, [
          el("tr", {}, [
            el("th", { scope: "col", text: "Código" }),
            el("th", { scope: "col", text: "Desconto" }),
            el("th", { scope: "col", text: "Usos" }),
            el("th", { scope: "col", text: "Validade" }),
            el("th", { scope: "col", text: "Regra" }),
            el("th", { scope: "col", text: "Situação" }),
          ]),
        ]),
        el("tbody", {}, corpo),
      ]),
    ]),
    el("ol", { class: "pedidos-pilha so-estreita" }, cards),
  ]);
}

function formularioCupom(estado) {
  const cupom = estado.cupom;
  const novo = !cupom;
  const salvando = estado.salvando === true;
  return el("aside", {
    class: "detalhe",
    "aria-labelledby": "cupom-titulo",
  }, [
    el("div", { class: "detalhe-topo" }, [
      el("h2", { id: "cupom-titulo", text: novo ? "Novo cupom" : "Editar cupom" }),
      el("button", {
        type: "button",
        class: "botao-texto",
        "data-fechar-cupom": "1",
        text: "Fechar",
      }),
    ]),
    el("form", {
      id: "form-cupom",
      class: "form-estoque form-cupom",
      "data-cupom-id": cupom ? cupom.id : "",
    }, [
      el("label", { for: "cupom-codigo", text: "Código" }),
      el("input", {
        id: "cupom-codigo",
        name: "codigo",
        type: "text",
        maxlength: "40",
        autocomplete: "off",
        spellcheck: "false",
        required: "true",
        value: cupom ? cupom.codigo : "",
      }),
      el("label", { for: "cupom-percentual", text: "Desconto (%)" }),
      el("input", {
        id: "cupom-percentual",
        name: "percentual",
        type: "number",
        min: "1",
        max: "100",
        step: "1",
        required: "true",
        value: cupom ? String(cupom.percentual) : "100",
      }),
      el("label", { for: "cupom-max-velas", text: "Máximo de velas com desconto (opcional)" }),
      el("input", {
        id: "cupom-max-velas",
        name: "max_velas",
        type: "number",
        min: "1",
        max: "99",
        step: "1",
        value: cupom && cupom.max_velas != null ? String(cupom.max_velas) : "",
      }),
      el("p", {
        class: "form-nota",
        text: "Ex.: 100% em até 1 vela tira 1 unidade do combo (fica grátis) e as demais seguem a tabela normal. Vazio aplica o percentual sobre o combo inteiro.",
      }),
      el("label", { for: "cupom-max-usos", text: "Máximo de usos do cupom (opcional)" }),
      el("input", {
        id: "cupom-max-usos",
        name: "max_usos",
        type: "number",
        min: "1",
        step: "1",
        value: cupom && cupom.max_usos != null ? String(cupom.max_usos) : "",
      }),
      el("label", { for: "cupom-expira", text: "Validade (opcional)" }),
      el("input", {
        id: "cupom-expira",
        name: "expira_em",
        type: "date",
        value: cupom ? dataCampoDeIso(cupom.expira_em) : "",
      }),
      el("label", { class: "campo-check", for: "cupom-um-por-cliente" }, [
        el("input", {
          id: "cupom-um-por-cliente",
          name: "um_por_cliente",
          type: "checkbox",
          checked: cupom ? cupom.um_por_cliente : false,
        }),
        el("span", { text: "Um uso por cliente (e-mail ou CPF)" }),
      ]),
      el("label", { class: "campo-check", for: "cupom-ativo" }, [
        el("input", {
          id: "cupom-ativo",
          name: "ativo",
          type: "checkbox",
          checked: cupom ? cupom.ativo : true,
        }),
        el("span", { text: "Ativo" }),
      ]),
      cupom
        ? el("p", {
          class: "form-nota",
          text: "Usos confirmados: " + String(cupom.usos) + ". Só sobem quando o pedido é pago.",
        })
        : el("p", {
          class: "form-nota",
          text: "O desconto vale só nas velas. Frete nunca entra no cupom.",
        }),
      estado.aviso
        ? el("p", { class: "aviso", role: "alert", text: estado.aviso })
        : null,
      el("button", {
        class: "botao",
        type: "submit",
        disabled: salvando ? "true" : null,
        text: salvando ? "Salvando…" : (novo ? "Criar cupom" : "Salvar"),
      }),
    ]),
  ]);
}

export function mioloCupons(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando os cupons.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "cupons");
  const lista = estado.cupons || [];
  const listaNode = lista.length
    ? el("div", {}, [
      el("p", { class: "resumo", text: resumoCupons(lista) }),
      tabelaCupons(lista, estado.cupom && estado.cupom.id ? estado.cupom.id : ""),
    ])
    : el("p", { class: "vazio", text: "Nenhum cupom ainda. Crie o primeiro para as promoções." });

  const acoes = el("div", { class: "acoes-topo" }, [
    el("button", {
      type: "button",
      class: "botao",
      "data-novo-cupom": "1",
      text: "Novo cupom",
    }),
  ]);

  const miolo = el("div", {}, [
    acoes,
    estado.avisoLista ? el("p", { class: "aviso", role: "alert", text: estado.avisoLista }) : null,
    listaNode,
  ]);

  if (!estado.editando) return miolo;
  return el("div", { class: estado.cupom || estado.novo ? "pedidos-com-detalhe" : "pedidos-so-lista" }, [
    miolo,
    el("div", { class: "detalhe-camada", "data-fechar-fundo": "cupom" }, [
      formularioCupom({
        cupom: estado.novo ? null : estado.cupom,
        salvando: estado.salvando,
        aviso: estado.aviso,
      }),
    ]),
  ]);
}

export function paginaCupons(estado) {
  return el("div", { class: "pagina pagina-cupons" }, [
    titulo("Cupons"),
    el("div", { id: "regiao-cupons" }, [mioloCupons(estado)]),
  ]);
}

function botaoAba(id, nome, ativa) {
  return el("button", {
    type: "button",
    role: "tab",
    id: "aba-" + id,
    "data-aba": id,
    "aria-selected": ativa ? "true" : "false",
    "aria-controls": "painel-" + id,
    tabindex: ativa ? "0" : "-1",
    text: nome,
  });
}

function botaoModo(id, nome, ativo) {
  return el("button", {
    type: "button",
    "data-periodo-respostas": id,
    "aria-pressed": ativo ? "true" : "false",
    text: nome,
  });
}

function tabelaContagem(itens, legenda) {
  return el("table", { class: "sr-only" }, [
    el("caption", { text: legenda }),
    el("thead", {}, [
      el("tr", {}, [
        el("th", { scope: "col", text: "Item" }),
        el("th", { scope: "col", text: "Quantidade" }),
      ]),
    ]),
    el("tbody", {}, itens.map((item) => el("tr", {}, [
      el("td", { text: item.rotulo }),
      el("td", { text: String(item.valor) }),
    ]))),
  ]);
}

function graficoCategorias(itens, descricao, larguraInformada) {
  const largura = Math.max(280, larguraInformada || 640);
  const esquerda = Math.min(168, Math.round(largura * 0.42));
  const direita = 36;
  const topo = 8;
  const linha = 36;
  const altura = topo + itens.length * linha + 8;
  const miolo = Math.max(24, largura - esquerda - direita);
  const maior = Math.max(1, ...itens.map((item) => item.valor));
  const svg = svgEl("svg", {
    class: "grafico grafico-categorias",
    viewBox: "0 0 " + largura + " " + altura,
    width: String(largura),
    height: String(altura),
    role: "img",
    "aria-label": descricao,
  });
  itens.forEach((item, indice) => {
    const y = topo + indice * linha;
    const meio = y + 18;
    const comprimento = item.valor <= 0 ? 0 : Math.max(2, (item.valor / maior) * miolo);
    svg.append(svgEl("text", {
      class: "grafico-eixo",
      x: String(esquerda - 10),
      y: String(meio + 4),
      "text-anchor": "end",
    }, [document.createTextNode(item.curto || item.rotulo)]));
    svg.append(svgEl("rect", {
      class: "grafico-barra",
      x: String(esquerda),
      y: String(y + 8),
      width: String(comprimento),
      height: "16",
    }));
    svg.append(svgEl("text", {
      class: "grafico-dia-rotulo",
      x: String(esquerda + comprimento + 8),
      y: String(meio + 4),
    }, [document.createTextNode(String(item.valor))]));
  });
  return el("div", { class: "grafico-caixa" }, [
    svg,
    tabelaContagem(itens, descricao),
  ]);
}

function listaTextos(itens) {
  if (!itens.length) {
    return el("p", { class: "vazio", text: "Nenhuma resposta escrita neste período." });
  }
  return el("ul", { class: "lista-textos" }, itens.map((item) => {
    const data = formatarData(item.created_at);
    const tempo = el("time", { text: data ? data.texto : "—" });
    if (data) tempo.setAttribute("datetime", data.iso);
    return el("li", {}, [tempo, el("p", { text: item.texto })]);
  }));
}

function controlesRespostas(estado) {
  const aviso = estado.avisoPeriodo
    ? el("p", { class: "alerta", role: "alert", text: estado.avisoPeriodo })
    : null;
  const periodo = estado.modo === "personalizado"
    ? el("form", { id: "periodo-respostas", class: "periodo" }, [
      el("div", { class: "filtro" }, [
        el("label", { for: "respostas-de", text: "De" }),
        el("input", { id: "respostas-de", name: "de", type: "date", value: estado.de || "" }),
      ]),
      el("div", { class: "filtro" }, [
        el("label", { for: "respostas-ate", text: "Até" }),
        el("input", { id: "respostas-ate", name: "ate", type: "date", value: estado.ate || "" }),
      ]),
      el("div", { class: "periodo-acoes" }, [
        el("button", { class: "botao botao-secundario", type: "submit", text: "Aplicar" }),
      ]),
    ])
    : null;
  const notaMes = estado.modo === "mes" && estado.tituloPeriodo
    ? el("p", { class: "grafico-nota", text: estado.tituloPeriodo })
    : null;
  return el("div", { class: "respostas-controles" }, [
    el("div", { class: "grafico-topo" }, [
      el("div", { class: "segmento", role: "group", "aria-label": "Período" }, [
        botaoModo("tudo", "Tudo", estado.modo === "tudo"),
        botaoModo("mes", "Este mês", estado.modo === "mes"),
        botaoModo("personalizado", "Período", estado.modo === "personalizado"),
      ]),
      el("button", {
        type: "button",
        class: "botao-texto",
        "data-toggle-testes-respostas": "1",
        "aria-pressed": estado.mostrarTestes ? "false" : "true",
        text: estado.mostrarTestes ? "Esconder testes" : "Mostrar testes",
      }),
    ]),
    notaMes,
    periodo,
    aviso,
    estado.cortada
      ? el("p", { class: "grafico-nota", text: "Mostrando as 2.000 respostas mais recentes." })
      : null,
  ]);
}

function cartoesRespostas(resumo) {
  return el("div", { class: "numeros" }, [
    el("p", { class: "numero" }, [
      el("span", { class: "numero-rotulo", text: "Respostas" }),
      el("span", { class: "numero-valor", text: String(resumo.total) }),
    ]),
    el("p", { class: "numero" }, [
      el("span", { class: "numero-rotulo", text: "Nota média" }),
      el("span", { class: "numero-valor", text: resumo.media }),
    ]),
    el("p", { class: "numero" }, [
      el("span", { class: "numero-rotulo", text: "Querem novidade" }),
      el("span", { class: "numero-valor", text: String(resumo.querem) }),
    ]),
  ]);
}

function painelResumo(estado) {
  const resumo = estado.resumo;
  if (!resumo || !resumo.total) {
    const ocultas = estado.ocultas
      ? " Há " + estado.ocultas + (estado.ocultas === 1 ? " de teste oculta." : " de teste ocultas.")
      : "";
    return el("p", { class: "vazio", text: "Nenhuma resposta neste período." + ocultas });
  }
  const contatos = resumo.contatos.length
    ? el("section", { class: "bloco", "aria-labelledby": "titulo-contatos" }, [
      el("h2", { id: "titulo-contatos", text: "Contato para novidades" }),
      el("ul", { class: "lista-textos" }, resumo.contatos.map((item) => {
        const data = formatarData(item.created_at);
        const tempo = el("time", { text: data ? data.texto : "—" });
        if (data) tempo.setAttribute("datetime", data.iso);
        const nome = item.nome || "Sem nome";
        const pedacos = [];
        if (item.whatsapp) {
          const info = descreverTelefone(item.whatsapp);
          if (info.numero) pedacos.push(info.internacional ? marcaTelefone(info) : info.numero);
          else pedacos.push(item.whatsapp);
        }
        if (item.email) pedacos.push(item.email);
        if (!pedacos.length && item.contato) pedacos.push(item.contato);
        if (!pedacos.length) pedacos.push("Sem contato");
        const paragrafo = el("p");
        paragrafo.append(document.createTextNode(nome + " — "));
        pedacos.forEach((pedaco, indice) => {
          if (indice) paragrafo.append(document.createTextNode(" · "));
          paragrafo.append(typeof pedaco === "string" ? document.createTextNode(pedaco) : pedaco);
        });
        return el("li", {}, [tempo, paragrafo]);
      })),
    ])
    : null;
  return el("div", {}, [
    cartoesRespostas(resumo),
    el("section", { class: "bloco", "aria-labelledby": "titulo-notas" }, [
      el("h2", { id: "titulo-notas", text: "Nota" }),
      graficoCategorias(resumo.notas, "Distribuição das notas de 1 a 5", estado.largura),
    ]),
    el("section", { class: "bloco", "aria-labelledby": "titulo-velas" }, [
      el("h2", { id: "titulo-velas", text: "Velas" }),
      el("p", { class: "grafico-nota", text: "Uma resposta pode marcar mais de uma." }),
      graficoCategorias(resumo.velas, "Velas mencionadas", estado.largura),
    ]),
    el("section", { class: "bloco", "aria-labelledby": "titulo-share" }, [
      el("h2", { id: "titulo-share", text: "Compartilhar no site ou no Instagram" }),
      graficoCategorias(resumo.shares, "Autorização para compartilhar", estado.largura),
    ]),
    ...resumo.textos.map((pergunta) => el("section", { class: "bloco" }, [
      el("h2", { text: pergunta.titulo }),
      listaTextos(pergunta.itens),
    ])),
    contatos,
  ]);
}

function campoResposta(rotulo, valor) {
  return [
    el("dt", { text: rotulo }),
    el("dd", { text: valor && String(valor).trim() ? String(valor) : "—" }),
  ];
}

function campoLink(rotulo, href, texto, rotuloAcessivel) {
  const dd = el("dd");
  if (!href || !texto) {
    dd.textContent = "—";
  } else {
    const attrs = { href };
    if (rotuloAcessivel) attrs["aria-label"] = rotuloAcessivel;
    if (href.startsWith("http")) {
      attrs.target = "_blank";
      attrs.rel = "noopener noreferrer";
    }
    if (typeof texto !== "string") attrs.class = "tel-link";
    const a = el("a", attrs);
    a.append(typeof texto === "string" ? document.createTextNode(texto) : texto);
    dd.append(a);
  }
  return [el("dt", { text: rotulo }), dd];
}

function camposDeContato(resposta) {
  const contato = contatoResposta(resposta);
  if (contato.modo === "novo") {
    const pessoa = contato.nome.trim();
    const info = descreverTelefone(contato.whatsapp);
    const rotuloWa = pessoa ? "WhatsApp de " + pessoa : "Abrir WhatsApp";
    return [
      ...campoResposta("Nome completo", contato.nome),
      ...campoLink(
        "WhatsApp",
        linkWhatsApp(contato.whatsapp),
        info.internacional ? marcaTelefone(info) : info.numero,
        info.internacional ? rotuloWa + ", " + info.texto : rotuloWa,
      ),
      ...campoLink(
        "E-mail",
        contato.email ? "mailto:" + contato.email : "",
        contato.email,
        pessoa ? "E-mail de " + pessoa : "Enviar e-mail",
      ),
    ];
  }
  return [
    ...campoResposta("Nome", contato.nome),
    ...campoResposta("Contato", contato.contato),
  ];
}

function painelIndividual(estado) {
  const lista = estado.respostas || [];
  if (!lista.length) {
    return el("p", { class: "vazio", text: "Nenhuma resposta neste período." });
  }
  const indice = Math.min(Math.max(estado.indice || 0, 0), lista.length - 1);
  const resposta = lista[indice];
  const opcoes = lista.map((item, i) => {
    const option = el("option", { value: String(i), text: rotuloLista(item) });
    if (i === indice) option.setAttribute("selected", "selected");
    return option;
  });
  const botoes = lista.map((item, i) => el("li", {}, [
    el("button", {
      type: "button",
      class: i === indice ? "item-resposta atual" : "item-resposta",
      "data-indice-resposta": String(i),
      "aria-current": i === indice ? "true" : "false",
      text: rotuloLista(item),
    }),
  ]));
  const data = formatarData(resposta.created_at);
  const tempo = el("time", { text: data ? data.texto : "—" });
  if (data) tempo.setAttribute("datetime", data.iso);
  const confirmacao = estado.confirmacao && estado.confirmacao.id === resposta.id
    ? el("div", { class: "confirmacao", role: "alertdialog", "aria-labelledby": "confirm-resposta" }, [
      el("p", { id: "confirm-resposta", tabindex: "-1", text: "Apagar esta resposta? Ela sai da lista e não volta." }),
      el("div", { class: "confirmacao-acoes" }, [
        el("button", {
          type: "button",
          class: "botao botao-perigoso",
          "data-confirmar-resposta": "apagar",
          text: "Apagar",
        }),
        el("button", { type: "button", class: "botao-texto", "data-cancelar-resposta": "1", text: "Voltar" }),
      ]),
    ])
    : null;
  const travado = estado.salvando ? "disabled" : null;
  return el("div", { class: "resposta-corpo" }, [
    el("div", { class: "resposta-nav", role: "group", "aria-label": "Navegar respostas" }, [
      el("button", {
        type: "button",
        class: "seta",
        "data-passo-resposta": "-1",
        "aria-label": "Resposta anterior",
        disabled: indice === 0 ? "disabled" : null,
      }, [chevron("esquerda")]),
      el("p", { class: "resposta-posicao", "aria-live": "polite", text: (indice + 1) + " de " + lista.length }),
      el("button", {
        type: "button",
        class: "seta",
        "data-passo-resposta": "1",
        "aria-label": "Próxima resposta",
        disabled: indice === lista.length - 1 ? "disabled" : null,
      }, [chevron("direita")]),
    ]),
    el("label", { class: "so-estreita", for: "lista-respostas", text: "Resposta" }),
    el("select", { id: "lista-respostas", class: "so-estreita select-respostas" }, opcoes),
    el("ol", { class: "lista-individual so-larga" }, botoes),
    el("article", { class: "resposta-ficha", "aria-labelledby": "titulo-resposta" }, [
      el("h2", { id: "titulo-resposta" }, [
        tempo,
        resposta.is_test ? el("span", { class: "selo", text: "teste" }) : null,
      ]),
      el("dl", { class: "resposta-dl" }, [
        ...campoResposta("Velas", resposta.candles.join(", ")),
        ...campoResposta("Nota", String(resposta.rating)),
        ...campoResposta("Na pele", resposta.sensacao),
        ...campoResposta("O que mudaria", resposta.mudaria),
        ...campoResposta("Pra uma amiga", resposta.depoimento),
        ...campoResposta("Compartilhar", resposta.instagram_share),
        ...campoResposta("Novidades", resposta.novidades),
        ...camposDeContato(resposta),
        ...campoResposta("Origem", resposta.source),
      ]),
      el("div", { class: "acoes-resposta" }, [
        el("button", {
          type: "button",
          class: "botao botao-secundario",
          "data-marcar-teste": resposta.id,
          "data-teste": resposta.is_test ? "1" : "0",
          disabled: travado,
          text: resposta.is_test ? "Desmarcar teste" : "Marcar como teste",
        }),
        el("button", {
          type: "button",
          class: "botao-texto botao-perigoso-texto",
          "data-apagar-resposta": resposta.id,
          disabled: travado,
          text: "Apagar",
        }),
      ]),
      confirmacao,
      estado.aviso ? el("p", { class: "alerta", role: "alert", text: estado.aviso }) : null,
    ]),
  ]);
}

function rotuloLista(resposta) {
  const data = formatarDataCurta(resposta.created_at);
  const quando = data ? data.texto : "—";
  const marca = resposta.is_test ? " · teste" : "";
  return quando + " · " + resposta.rating + " · " + resposta.candles.join(", ") + marca;
}

export function mioloRespostas(estado) {
  if (estado.tipo === "carregando") return esqueleto("Carregando as respostas.");
  if (estado.tipo === "erro") return avisoErro(estado.mensagem, "respostas");
  const abas = el("div", { class: "segmento abas-respostas", role: "tablist", "aria-label": "Visão das respostas" }, [
    botaoAba("resumo", "Resumo", estado.aba === "resumo"),
    botaoAba("individual", "Individual", estado.aba === "individual"),
  ]);
  const painel = estado.aba === "individual" ? painelIndividual(estado) : painelResumo(estado);
  return el("div", {}, [
    controlesRespostas(estado),
    abas,
    el("div", {
      id: "painel-" + estado.aba,
      role: "tabpanel",
      "aria-labelledby": "aba-" + estado.aba,
    }, [painel]),
  ]);
}

export function paginaRespostas(estado) {
  return el("div", { class: "pagina pagina-respostas" }, [
    titulo("Respostas"),
    el("div", { id: "regiao-respostas" }, [mioloRespostas(estado)]),
  ]);
}
