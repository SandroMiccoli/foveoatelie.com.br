import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./config.mjs";
import {
  CHAVE_DEPOIS,
  CHAVE_SESSAO,
  RAIL_ABERTO,
  RAIL_AUTO,
  RAIL_RECOLHIDO,
  ROTAS,
  STATUS,
  alterarStatusPedido,
  apagarPedidoTeste,
  caminhoDepois,
  confirmarReembolso,
  emailEhAdmin,
  entrar,
  filtrarPedidos,
  filtrosVazios,
  mascararCpf,
  formatarData,
  formatarEnderecoCompleto,
  formatarPreco,
  descreverTelefone,
  formatarTelefone,
  formatarVelas,
  chamarEtiquetas,
  linhasFalhasEtiquetas,
  linksRastreio,
  notificarCliente,
  podeGerarEtiqueta,
  podeImprimirEtiqueta,
  precisaConferirEtiqueta,
  resumoEtiquetas,
  rotuloMeStatus,
  gravarMostrarTestes,
  gravarRail,
  gravarSessao,
  lerMostrarTestes,
  lerRail,
  lerSessao,
  limparSessao,
  linkWhatsApp,
  listarHistorico,
  listarPedidos,
  mensagemApagarTeste,
  mensagemCancelar,
  mensagemDeAcao,
  mensagemDePedidos,
  mensagemDeResposta,
  mensagemJaReembolsado,
  mensagemReembolsar,
  nivelStatus,
  normalizarCaminho,
  proximoRail,
  reembolsarPedido,
  METRICA_REAIS,
  ajusteEstoque,
  registrarSaida,
  LIMITE_MOVIMENTOS,
  TETO_MOVIMENTOS,
  listarMovimentosGerais,
  mensagemDeMovimentos,
  validarSaida,
  agruparClientes,
  agruparEstoque,
  deslocarMes,
  entradaProducao,
  filtrarClientes,
  juntarEstoque,
  listarAvisos,
  listarCupons,
  criarCupom,
  atualizarCupom,
  mensagemDeCupom,
  linhasDescontoPedido,
  metaCupomPorCodigo,
  isoFimDoDiaSp,
  listarRespostas,
  marcarRespostaTeste,
  apagarResposta,
  filtrarRespostas,
  resumoRespostas,
  lerMostrarTestesRespostas,
  gravarMostrarTestesRespostas,
  validarPeriodoFeedback,
  listarLinhasEstoque,
  listarMovimentos,
  listarParaEmbalar,
  listarEmbalados,
  desfazerEmbalado,
  listarPedidosParaEmbalar,
  marcarEmbalado,
  rotuloHistorico,
  velasParaEmbalarPorProduto,
  listarProdutos,
  dispararAvisos,
  resolverAviso,
  mensagemDeLeitura,
  mesAtualSp,
  periodoMes,
  podeAvancarMes,
  renovar,
  resumoInicio,
  liquidoVelasPedido,
  liquidoMpPedido,
  taxaAntecipacaoPedido,
  taxaMpPedido,
  resumoPedidos,
  rotuloDia,
  rotuloEntrega,
  rotuloMes,
  rotuloOrigem,
  rotuloRail,
  rotuloStatus,
  sair,
  salvarCpfPedido,
  salvarNotasPedido,
  serieVendas,
  sessaoPrecisaRenovar,
  tituloDaRota,
  validarAjuste,
  validarEntrada,
  validarCpf,
  validarMotivo,
  validarPeriodo,
  ENTREGAS_MANUAL,
  FORMAS_PAGAMENTO_MANUAL,
  diaSp,
  gerarChaveVenda,
  mensagemVendaRegistrada,
  opcoesStatusPedido,
  pedidoManual,
  pedidoNotificaCliente,
  precoSugeridoCentavos,
  rascunhoVendaVazio,
  reaisParaCampo,
  registrarVendaManual,
  totalVelasRascunho,
  validarVendaManual,
} from "./painel.mjs";
import { mioloAvisos, mioloClientes, mioloCupons, mioloEmbalar, mioloEstoque, mioloInicio, mioloMovimentos, mioloRespostas, paginaAvisos, paginaClientes, paginaCupons, paginaEmbalar, paginaEstoque, paginaInicio, paginaMovimentos, paginaRespostas } from "./telas.mjs";

const config = { url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY };
const app = document.querySelector("#app");

let sessao = null;
let caminhoAtual = "/";
let avisoEntrada = "";
let cargaPedidos = 0;
let controladorPedidos = null;
let pedidosBrutos = [];
let filtros = filtrosVazios();
let pedidoAbertoId = "";
let historicoAberto = [];
let avisoPedido = "";
let confirmacao = null;
let etiquetasUi = null;
let vendaUi = null;
let vendaVelas = [];
let vendaErros = {};
let vendaAviso = "";
let vendaSalvando = false;
let notasRascunho = "";
let cpfEditando = false;
let cpfRascunho = "";
let cpfErro = "";
let railEstado = RAIL_AUTO;
let railHoverTimer = 0;
const RAIL_HOVER_MS = 300;

let cargaInicio = 0;
let cargaEstoque = 0;
let cargaMovimentos = 0;
let cargaClientes = 0;
let cargaAvisos = 0;
let cargaEmbalar = 0;
let embalarTipo = "carregando";
let embalarMensagem = "";
let embalarLinhas = [];
let embalarSalvandoId = "";
let embalarAviso = "";
let embalarNota = "";
let embalarParaEstoque = null;
let pedidosInicio = [];
let velasBrutas = [];
let inicioTipo = "carregando";
let inicioMensagem = "";
let inicioErroEstoque = "";
let estoqueTipo = "carregando";
let estoqueMensagem = "";
let clientesTipo = "carregando";
let clientesMensagem = "";
let cargaRespostas = 0;
let respostasTipo = "carregando";
let respostasMensagem = "";
let respostasBrutas = [];
let respostasCortada = false;
let respostasAba = "resumo";
let respostasModo = "tudo";
let respostasDe = "";
let respostasAte = "";
let respostasAvisoPeriodo = "";
let respostasMostrarTestes = false;
let respostasIndice = 0;
let respostasConfirmacao = null;
let respostasAviso = "";
let respostasSalvando = false;
let avisosTipo = "carregando";
let avisosMensagem = "";
let avisosLista = [];
let avisoAvisos = "";
let avisoSalvandoId = "";
let cargaCupons = 0;
let cuponsTipo = "carregando";
let cuponsMensagem = "";
let cuponsLista = [];
let cupomAbertoId = "";
let cupomNovo = false;
let cupomSalvando = false;
let avisoCupom = "";
let avisoCuponsLista = "";
let velaAbertaId = "";
let movimentosAbertos = [];
let historicoEstoqueCarregando = false;
let avisoEstoque = "";
let notaEstoque = "";
let estoqueSalvando = false;
let rascunhoQuantidade = "";
let rascunhoObs = "";
let rascunhoAjuste = null;
let rascunhoMotivo = "";
let rascunhoSaidaQtd = "";
let rascunhoSaidaMotivo = "";
let rascunhoSaidaPara = "";
let rascunhoSaidaObs = "";
let movimentosTipo = "carregando";
let movimentosMensagem = "";
let movimentosLinhas = [];
let movimentosVelas = [];
let movimentosFiltroTipo = "";
let movimentosFiltroVela = "";
let movimentosLimite = LIMITE_MOVIMENTOS;
let movimentosTemMais = false;
let clienteAbertoChave = "";
let buscaCliente = "";
let graficoMetrica = METRICA_REAIS;
let graficoAno = null;
let graficoMes = null;
let graficoPersonalizado = false;
let graficoDe = "";
let graficoAte = "";
let graficoDia = "";
let avisoPeriodo = "";

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [chave, valor] of Object.entries(attrs)) {
      if (valor == null || valor === false) continue;
      if (chave === "class") node.className = valor;
      else if (chave === "text") node.textContent = valor;
      else if (chave === "html") node.innerHTML = valor;
      else node.setAttribute(chave, valor);
    }
  }
  for (const filho of children || []) {
    if (filho == null || filho === false) continue;
    node.append(filho);
  }
  return node;
}

function caminhoAgora() {
  return normalizarCaminho(location.pathname);
}

function lembrarDepois(caminho) {
  try {
    sessionStorage.setItem(CHAVE_DEPOIS, caminhoDepois(caminho));
  } catch (_err) {
    // Sessão privada pode recusar sessionStorage. O destino volta a ser Início.
  }
}

function consumirDepois() {
  let valor = "/";
  try {
    valor = sessionStorage.getItem(CHAVE_DEPOIS) || "/";
    sessionStorage.removeItem(CHAVE_DEPOIS);
  } catch (_err) {
    valor = "/";
  }
  return caminhoDepois(valor);
}

function ir(caminho, { substituir = false } = {}) {
  const destino = normalizarCaminho(caminho);
  if (destino === caminhoAgora()) {
    pintar();
    return;
  }
  const metodo = substituir ? "replaceState" : "pushState";
  history[metodo]({}, "", destino);
  pintar();
}

function exigirEntrada() {
  const caminho = caminhoAgora();
  if (sessao || caminho === "/entrar" || !ROTAS[caminho]) return;
  lembrarDepois(caminho);
  history.replaceState({}, "", "/entrar");
}

async function garantirSessao() {
  sessao = lerSessao(localStorage);
  if (!sessao) return null;
  if (!emailEhAdmin(sessao.email) || sessaoPrecisaRenovar(sessao, Date.now())) {
    const renovada = await renovar(config, sessao, fetch, Date.now());
    if (!renovada.ok) {
      limparSessao(localStorage);
      sessao = null;
      return null;
    }
    sessao = renovada.sessao;
    gravarSessao(localStorage, sessao);
  }
  return sessao;
}

async function encerrar() {
  const token = sessao && sessao.access_token;
  sessao = null;
  limparSessao(localStorage);
  if (token) await sair(config, token, fetch);
  ir("/entrar", { substituir: true });
}

function focarTitulo() {
  const titulo = document.querySelector("#conteudo h1");
  if (!titulo) return;
  titulo.setAttribute("tabindex", "-1");
  titulo.focus({ preventScroll: true });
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

function iconeSvg(paths, viewBox = "0 0 24 24") {
  return svgEl("svg", {
    class: "nav-icone",
    viewBox,
    width: "20",
    height: "20",
    "aria-hidden": "true",
    focusable: "false",
  }, paths.map((d) => svgEl("path", {
    d,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.25",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  })));
}

const ICONES = {
  inicio: ["M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"],
  embalar: ["M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z", "M4 8.5 12 13l8-4.5", "M12 13v7", "M8 6.3l8 4.5"],
  pedidos: ["M7 4h10a1 1 0 0 1 1 1v15l-3.5-2-3.5 2-3.5-2L4 20V5a1 1 0 0 1 1-1z", "M8 9h8", "M8 13h6"],
  estoque: ["M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5z", "M12 12v8", "M3.5 8.5 12 12l8.5-3.5"],
  movimentos: ["M4 7h10", "M4 12h10", "M4 17h6", "M15 15.5h5", "M17.5 13 20 15.5 17.5 18"],
  clientes: ["M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M5 20a7 7 0 0 1 14 0"],
  avisos: ["M6 9a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9", "M10 21a2 2 0 0 0 4 0"],
  cupons: ["M4 9h16v10H4z", "M4 9l2.5-4h11L20 9", "M9 14h6"],
  respostas: ["M6 4h12a1 1 0 0 1 1 1v9H8l-3 3V5a1 1 0 0 1 1-1z", "M9 8h6", "M9 11h4"],
  sair: ["M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4", "M14 12H8", "M14 12l3-3", "M14 12l3 3"],
  fixar: ["M12 3v7", "M8.5 7.5h7", "M9 10.5 12 21l3-10.5"],
};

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
      // Glyph monocromático do WhatsApp (preenchido, herda a cor do tema).
      d: "M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.99.59 3.84 1.6 5.4L2 22l4.95-1.63a9.9 9.9 0 0 0 5.09 1.4h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2zm5.76 14.04c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.78-4.17-4.93-4.36-.14-.2-1.18-1.57-1.18-3 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.17 0 .4-.06.62.48.24.56.8 1.94.87 2.08.07.14.12.3.02.48-.1.2-.15.32-.29.49-.14.17-.3.38-.43.51-.14.14-.29.29-.12.56.16.28.73 1.2 1.56 1.94 1.07.96 1.97 1.26 2.25 1.4.28.14.44.12.6-.07.17-.2.7-.81.89-1.09.19-.28.37-.23.63-.14.26.1 1.64.77 1.92.91.28.14.47.21.54.32.07.12.07.68-.17 1.36z",
      fill: "currentColor",
    }),
  ]);
}

function marca(corte) {
  const img = el("img", {
    src: "/assets/logo-claro.svg",
    alt: "Foveō Ateliê",
    width: "1014",
    height: "586",
  });
  return el("span", { class: corte ? "marca-corte" : "marca-cheia" }, [img]);
}

function marcaSelo() {
  // Selo Ō do favicon, versão clara para o fundo escuro do rail.
  return svgEl("svg", {
    class: "marca-selo-svg",
    viewBox: "142 85 796 910",
    width: "28",
    height: "32",
    "aria-hidden": "true",
    focusable: "false",
  }, [
    svgEl("path", {
      class: "selo-o",
      d: "M158.4,611c0-217.13,162.85-383.23,386.48-383.23,250.78,0,376.72,181.3,376.72,372.37C921.6,819.42,754.41,979,544.88,979,303.88,979,158.4,806.39,158.4,611ZM813,633.77c0-179.13-79.26-372.36-286.61-372.36C413.52,261.41,267,338.49,267,576.24c0,160.67,78.17,369.11,292,369.11C689.27,945.35,813,847.64,813,633.77Z",
      fill: "currentColor",
    }),
    svgEl("rect", {
      class: "selo-barra",
      x: "349.12",
      y: "101",
      width: "377.53",
      height: "59.81",
      rx: "0.99",
      fill: "#c87431",
    }),
  ]);
}

function aplicarClasseRail(cascaNode) {
  if (!cascaNode) return;
  cascaNode.classList.remove("rail-aberta", "rail-recolhida", "rail-hover");
  if (railEstado === RAIL_ABERTO) cascaNode.classList.add("rail-aberta");
  else if (railEstado === RAIL_RECOLHIDO) cascaNode.classList.add("rail-recolhida");
  cascaNode.dataset.rail = railEstado;
  const botao = cascaNode.querySelector("[data-rail-fixar]");
  if (botao) {
    botao.setAttribute("aria-pressed", railEstado === RAIL_AUTO ? "false" : "true");
    botao.setAttribute("aria-label", rotuloRail(railEstado));
    botao.setAttribute("title", rotuloRail(railEstado));
  }
}

function ligarHoverRail(cascaNode) {
  const rail = cascaNode.querySelector(".rail");
  if (!rail || rail.dataset.hoverPronto) return;
  rail.dataset.hoverPronto = "1";
  rail.addEventListener("mouseenter", () => {
    if (railEstado !== RAIL_AUTO) return;
    window.clearTimeout(railHoverTimer);
    railHoverTimer = window.setTimeout(() => {
      cascaNode.classList.add("rail-hover");
    }, RAIL_HOVER_MS);
  });
  rail.addEventListener("mouseleave", () => {
    window.clearTimeout(railHoverTimer);
    cascaNode.classList.remove("rail-hover");
  });
  rail.addEventListener("focusin", () => {
    if (railEstado !== RAIL_AUTO) return;
    window.clearTimeout(railHoverTimer);
    cascaNode.classList.add("rail-hover");
  });
  rail.addEventListener("focusout", (event) => {
    if (rail.contains(event.relatedTarget)) return;
    window.clearTimeout(railHoverTimer);
    cascaNode.classList.remove("rail-hover");
  });
}

function casca() {
  const itens = [
    ["/", "Início", "inicio"],
    ["/pedidos", "Pedidos", "pedidos"],
    ["/embalar", "Embalar", "embalar"],
    ["/estoque", "Estoque", "estoque"],
    ["/movimentos", "Movimentos", "movimentos"],
    ["/clientes", "Clientes", "clientes"],
    ["/avisos", "Avisos", "avisos"],
    ["/cupons", "Cupons", "cupons"],
    ["/respostas", "Respostas", "respostas"],
  ].map(([href, nome, chave]) => {
    const a = el("a", {
      href,
      "aria-label": chave === "embalar" ? "Para embalar" : nome,
    }, [
      iconeSvg(ICONES[chave]),
      el("span", { class: "nav-rotulo", text: nome }),
    ]);
    if (href === caminhoAgora()) a.setAttribute("aria-current", "page");
    return a;
  });

  const fixar = el("button", {
    type: "button",
    class: "rail-fixar",
    "data-rail-fixar": "1",
    "aria-pressed": "false",
    "aria-label": rotuloRail(RAIL_AUTO),
    title: rotuloRail(RAIL_AUTO),
  }, [
    iconeSvg(ICONES.fixar),
    el("span", { class: "nav-rotulo", text: "Fixar" }),
  ]);

  const sairRail = el("button", {
    class: "sair sair-rail",
    type: "button",
    "data-sair": "1",
    "aria-label": "Sair",
    title: "Sair",
  }, [
    iconeSvg(ICONES.sair),
    el("span", { class: "nav-rotulo", text: "Sair" }),
  ]);

  const node = el("div", { class: "casca", "data-rail": railEstado }, [
    el("div", { class: "rail" }, [
      el("div", { class: "topo" }, [
        el("a", { class: "marca marca-larga", href: "/", "aria-label": "Foveō Ateliê" }, [marca(true)]),
        el("a", { class: "marca marca-selo", href: "/", "aria-label": "Foveō Ateliê", title: "Foveō Ateliê" }, [marcaSelo()]),
        el("button", { class: "sair sair-topo", type: "button", "data-sair": "1", text: "Sair" }),
      ]),
      el("nav", { class: "nav", "aria-label": "Seções" }, itens),
      el("div", { class: "rail-rodape" }, [sairRail, fixar]),
    ]),
    el("main", { id: "conteudo", tabindex: "-1" }),
  ]);
  aplicarClasseRail(node);
  ligarHoverRail(node);
  return node;
}

function titulo(texto) {
  return el("h1", { text: texto });
}

function limparSobrepostos() {
  pedidoAbertoId = "";
  historicoAberto = [];
  avisoPedido = "";
  confirmacao = null;
  notasRascunho = "";
  fecharCpf();
  fecharVendaManual();
  velaAbertaId = "";
  clienteAbertoChave = "";
  movimentosAbertos = [];
  avisoEstoque = "";
  notaEstoque = "";
  rascunhoQuantidade = "";
  rascunhoObs = "";
  rascunhoAjuste = null;
  rascunhoMotivo = "";
  rascunhoSaidaQtd = "";
  rascunhoSaidaMotivo = "";
  rascunhoSaidaPara = "";
  rascunhoSaidaObs = "";
  cupomNovo = false;
  cupomAbertoId = "";
  avisoCupom = "";
  document.body.classList.remove("detalhe-aberto");
}

function sincronizarSobreposto() {
  const aberto = Boolean(pedidoAbertoId || velaAbertaId || clienteAbertoChave || cupomNovo || cupomAbertoId);
  document.body.classList.toggle("detalhe-aberto", aberto);
}

function pontoStatus(nivel) {
  return el("span", { class: "ponto", "data-nivel": nivel, "aria-hidden": "true" });
}

function seloTeste() {
  return el("span", { class: "selo", text: "teste" });
}

function seloManual() {
  return el("span", { class: "selo", text: "Manual" });
}

function vista(linha) {
  const data = formatarData(linha.created_at);
  const telefone = formatarTelefone(linha.cliente_telefone);
  const wa = linkWhatsApp(linha.cliente_telefone);
  return {
    id: linha.id,
    codigo: linha.codigo ? "#" + linha.codigo : "—",
    teste: linha.teste,
    manual: pedidoManual(linha),
    dataTexto: data ? data.texto : "—",
    dataIso: data ? data.iso : "",
    cliente: linha.cliente_nome || "—",
    velas: formatarVelas(linha.itens),
    entrega: rotuloEntrega(linha),
    total: formatarPreco(linha.total_centavos),
    status: rotuloStatus(linha.status),
    nivel: nivelStatus(linha.status),
    telefone,
    wa,
  };
}

function rotuloWa(nome) {
  const pessoa = typeof nome === "string" ? nome.trim() : "";
  return pessoa && pessoa !== "—"
    ? `Abrir WhatsApp de ${pessoa}`
    : "Abrir WhatsApp";
}

function botaoWa(wa, nome) {
  if (!wa) return null;
  const rotulo = rotuloWa(nome);
  const a = el("a", {
    class: "wa",
    href: wa,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": rotulo,
    title: rotulo,
  });
  a.append(iconeWhatsApp());
  return a;
}

function marcaTelefone(info) {
  return el("span", { class: "tel-pais" }, [
    el("span", { class: "tel-bandeira", "aria-hidden": "true", text: info.bandeira }),
    el("span", { class: "tel-rotulo", text: info.texto }),
  ]);
}

function linkWaComNumero(wa, nome, telefone) {
  const info = descreverTelefone(telefone);
  if (!wa || !info.numero) return null;
  const rotulo = info.internacional ? rotuloWa(nome) + ", " + info.texto : rotuloWa(nome);
  const a = el("a", {
    class: "wa wa-com-numero",
    href: wa,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": rotulo,
    title: rotulo,
  });
  const numero = info.internacional ? marcaTelefone(info) : document.createTextNode(info.numero);
  a.append(numero, iconeWhatsApp());
  return a;
}

function grupoContato(telefone, nome) {
  const wa = botaoWa(linkWhatsApp(telefone), nome);
  const info = descreverTelefone(telefone);
  if (!info.internacional) return wa;
  return el("div", { class: "contato-tel" }, [marcaTelefone(info), wa]);
}

function linhaPaisTelefone(telefone) {
  const info = descreverTelefone(telefone);
  const box = el("p", {
    id: "venda-pais-telefone",
    class: "ajuda venda-pais",
    "aria-live": "polite",
  });
  if (info.internacional && info.numero) box.append(marcaTelefone(info));
  return box;
}

function pintarPaisTelefone(telefone) {
  const box = document.getElementById("venda-pais-telefone");
  if (!box) return;
  const info = descreverTelefone(telefone);
  box.replaceChildren();
  if (info.internacional && info.numero) box.append(marcaTelefone(info));
}

function celulaCodigo(item) {
  const partes = [document.createTextNode(item.codigo)];
  if (item.manual) partes.push(seloManual());
  if (item.teste) partes.push(seloTeste());
  const td = el("td", { "data-campo": "codigo" });
  td.append(...partes);
  return td;
}

function filtrosPedidos() {
  const statusOpts = [
    el("option", { value: "", text: "Todos os status" }),
    ...Object.entries(STATUS).map(([valor, nome]) =>
      el("option", { value: valor, text: nome, selected: filtros.status === valor ? "selected" : null }),
    ),
  ];
  return el("form", { class: "filtros", id: "filtros-pedidos" }, [
    el("div", { class: "filtro" }, [
      el("label", { for: "filtro-status", text: "Status" }),
      el("select", { id: "filtro-status", name: "status" }, statusOpts),
    ]),
    el("div", { class: "filtro" }, [
      el("label", { for: "filtro-de", text: "De" }),
      el("input", { id: "filtro-de", name: "de", type: "date", value: filtros.de || "" }),
    ]),
    el("div", { class: "filtro" }, [
      el("label", { for: "filtro-ate", text: "Até" }),
      el("input", { id: "filtro-ate", name: "ate", type: "date", value: filtros.ate || "" }),
    ]),
    el("div", { class: "filtro" }, [
      el("label", { for: "filtro-entrega", text: "Entrega" }),
      el("select", { id: "filtro-entrega", name: "entrega" }, [
        el("option", { value: "todos", text: "Todas", selected: filtros.entrega === "todos" ? "selected" : null }),
        el("option", { value: "envio", text: "Envio", selected: filtros.entrega === "envio" ? "selected" : null }),
        el("option", {
          value: "retirada",
          text: "Retirada",
          selected: filtros.entrega === "retirada" ? "selected" : null,
        }),
      ]),
    ]),
    el("div", { class: "filtro filtro-busca" }, [
      el("label", { for: "filtro-busca", text: "Busca" }),
      el("input", {
        id: "filtro-busca",
        name: "busca",
        type: "search",
        placeholder: "Nome, código, e-mail ou CPF",
        value: filtros.busca || "",
        autocomplete: "off",
      }),
    ]),
    el("div", { class: "filtro filtro-toggle" }, [
      el("button", {
        type: "button",
        class: "toggle",
        "data-toggle-testes": "1",
        "aria-pressed": filtros.mostrarTestes ? "true" : "false",
        text: filtros.mostrarTestes ? "Esconder testes" : "Mostrar testes",
      }),
    ]),
  ]);
}

function tabela(linhas) {
  const cabecalho = el("tr", {}, [
    el("th", { scope: "col", text: "Código" }),
    el("th", { scope: "col", text: "Data" }),
    el("th", { scope: "col", text: "Cliente" }),
    el("th", { scope: "col", text: "Velas" }),
    el("th", { scope: "col", text: "Entrega" }),
    el("th", { scope: "col", text: "Total" }),
    el("th", { scope: "col", text: "Status" }),
    el("th", { scope: "col", class: "th-contato", text: "WhatsApp" }),
  ]);
  const corpo = linhas.map((linha) => {
    const item = vista(linha);
    const tempo = el("time", { text: item.dataTexto });
    if (item.dataIso) tempo.setAttribute("datetime", item.dataIso);
    const status = el("span", { class: "status" }, [
      pontoStatus(item.nivel),
      document.createTextNode(item.status),
    ]);
    const aberta = pedidoAbertoId === item.id;
    return el("tr", {
      class: aberta ? "pedido-linha aberta" : "pedido-linha",
      "data-pedido": item.id,
      tabindex: "0",
      role: "button",
      "aria-pressed": aberta ? "true" : "false",
    }, [
      celulaCodigo(item),
      el("td", { "data-campo": "data" }, [tempo]),
      el("td", { "data-campo": "cliente", text: item.cliente }),
      el("td", { "data-campo": "velas", text: item.velas }),
      el("td", { "data-campo": "entrega", text: item.entrega }),
      el("td", { "data-campo": "total", text: item.total }),
      el("td", { "data-campo": "status" }, [status]),
      el("td", { "data-campo": "contato" }, [grupoContato(linha.cliente_telefone, item.cliente)]),
    ]);
  });

  return el("div", { class: "rolagem so-larga" }, [
    el("table", {}, [
      el("caption", { class: "sr-only", text: "Pedidos, do mais recente ao mais antigo." }),
      el("thead", {}, [cabecalho]),
      el("tbody", {}, corpo),
    ]),
  ]);
}

function pilha(linhas) {
  const itens = linhas.map((linha) => {
    const item = vista(linha);
    const tempo = el("time", { text: item.dataTexto });
    if (item.dataIso) tempo.setAttribute("datetime", item.dataIso);
    const codigo = el("h2", {}, [
      el("span", { class: "codigo", text: item.codigo }),
      item.manual ? seloManual() : null,
      item.teste ? seloTeste() : null,
    ]);
    const aberta = pedidoAbertoId === item.id;
    return el("li", {}, [
      el("article", {
        class: aberta ? "pedido aberta" : "pedido",
        "data-pedido": item.id,
        tabindex: "0",
        role: "button",
        "aria-pressed": aberta ? "true" : "false",
      }, [
        codigo,
        el("dl", {}, [
          el("dt", { text: "Data" }),
          el("dd", {}, [tempo]),
          el("dt", { text: "Cliente" }),
          el("dd", { text: item.cliente }),
          el("dt", { text: "Velas" }),
          el("dd", { text: item.velas }),
          el("dt", { text: "Entrega" }),
          el("dd", { text: item.entrega }),
          el("dt", { text: "Total" }),
          el("dd", { text: item.total }),
          el("dt", { text: "Status" }),
          el("dd", {}, [
            el("span", { class: "status" }, [
              pontoStatus(item.nivel),
              document.createTextNode(item.status),
            ]),
          ]),
          ...(item.wa && item.telefone
            ? [
              el("dt", { text: "WhatsApp" }),
              el("dd", {}, [linkWaComNumero(item.wa, item.cliente, linha.cliente_telefone)]),
            ]
            : []),
        ]),
      ]),
    ]);
  });
  return el("ol", { class: "pedidos-pilha so-estreita" }, itens);
}

function campoDetalhe(rotulo, valorNode) {
  return el("div", { class: "detalhe-campo" }, [
    el("span", { class: "detalhe-rotulo", text: rotulo }),
    el("div", { class: "detalhe-valor" }, [valorNode]),
  ]);
}

function tracoOu(texto) {
  return el("span", { text: texto || "—" });
}

function valorCpf(pedido) {
  if (!cpfEditando) {
    return el("span", { class: "cpf-valor" }, [
      el("span", { text: mascararCpf(pedido.cliente_cpf) || "—" }),
      el("button", {
        type: "button",
        class: "botao-texto",
        "data-editar-cpf": pedido.id,
        text: pedido.cliente_cpf ? "Trocar" : "Adicionar CPF",
      }),
    ]);
  }
  return el("form", { id: "form-cpf", class: "cpf-form", "data-pedido-id": pedido.id, novalidate: "novalidate" }, [
    el("input", {
      id: "cpf-pedido",
      name: "cpf",
      type: "text",
      inputmode: "numeric",
      autocomplete: "off",
      maxlength: "14",
      placeholder: "000.000.000-00",
      "aria-label": "CPF da cliente",
      "aria-invalid": cpfErro ? "true" : null,
      "aria-describedby": cpfErro ? "cpf-erro" : null,
      value: cpfRascunho,
    }),
    cpfErro ? el("p", { id: "cpf-erro", class: "alerta", role: "alert", text: cpfErro }) : null,
    el("div", { class: "confirmacao-acoes" }, [
      el("button", { type: "submit", class: "botao botao-secundario", text: "Salvar CPF" }),
      el("button", { type: "button", class: "botao-texto", "data-cancelar-cpf": "1", text: "Cancelar" }),
    ]),
  ]);
}

function camposDescontoPedido(pedido) {
  const meta = metaCupomPorCodigo(cuponsLista, pedido.cupom_codigo);
  const linhas = linhasDescontoPedido(pedido, meta);
  const campos = [];
  if (linhas.combo_centavos > 0) {
    campos.push(campoDetalhe("Desconto combo", tracoOu(formatarPreco(linhas.combo_centavos))));
  }
  if (linhas.cupom_centavos > 0) {
    const rotulo = pedido.cupom_codigo
      ? "Cupom " + pedido.cupom_codigo
      : "Cupom";
    campos.push(campoDetalhe(rotulo, tracoOu(formatarPreco(linhas.cupom_centavos))));
  }
  return campos;
}

function painelDetalhe(pedido) {
  if (!pedido) return null;
  const wa = linkWhatsApp(pedido.cliente_telefone);
  const waValor = linkWaComNumero(wa, pedido.cliente_nome, pedido.cliente_telefone) || tracoOu("");
  const data = formatarData(pedido.created_at);
  const liberacao = pedido.mp_liberacao_em ? formatarData(pedido.mp_liberacao_em) : null;
  const frete = pedido.frete || {};
  const opcoes = opcoesStatusPedido(pedido).map((valor) =>
    el("option", {
      value: valor,
      text: rotuloStatus(valor),
      selected: pedido.status === valor ? "selected" : null,
    }),
  );

  const historicoItens = historicoAberto.length
    ? historicoAberto.map((h) => {
      const quando = formatarData(h.created_at);
      return el("li", {}, [
        el("span", { class: "hist-status", text: rotuloHistorico(h) }),
        el("time", { text: quando ? quando.texto : "—" }),
        el("span", { class: "hist-origem", text: rotuloOrigem(h.origem) }),
      ]);
    })
    : [el("li", { class: "hist-vazio", text: "Sem histórico ainda." })];

  const aviso = avisoPedido
    ? el("p", { class: "alerta", role: "alert", text: avisoPedido })
    : null;

  const confirmBox = confirmacao && confirmacao.pedidoId === pedido.id
    ? el("div", { class: "confirmacao", role: "alertdialog", "aria-labelledby": "confirm-titulo" }, [
      el("p", { id: "confirm-titulo", text: confirmacao.texto }),
      el("div", { class: "confirmacao-acoes" }, [
        el("button", {
          type: "button",
          class: "botao botao-perigoso",
          "data-confirmar-sim": confirmacao.tipo,
          text: confirmacao.simLabel || "Confirmar",
        }),
        el("button", {
          type: "button",
          class: "botao-texto",
          "data-confirmar-nao": "1",
          text: confirmacao.naoLabel || "Voltar",
        }),
      ]),
    ])
    : null;

  return el("aside", {
    class: "detalhe",
    id: "painel-detalhe",
    role: "dialog",
    "aria-modal": "true",
    "aria-labelledby": "detalhe-titulo",
  }, [
    el("div", { class: "detalhe-topo" }, [
      el("h2", { id: "detalhe-titulo" }, [
        el("span", { class: "codigo", text: pedido.codigo ? "#" + pedido.codigo : "Pedido" }),
        pedidoManual(pedido) ? seloManual() : null,
        pedido.teste ? seloTeste() : null,
      ]),
      el("button", {
        type: "button",
        class: "fechar",
        "data-fechar-detalhe": "1",
        "aria-label": "Fechar detalhe",
        text: "Fechar",
      }),
    ]),
    el("p", { class: "detalhe-meta", text: data ? data.texto : "—" }),
    aviso,
    confirmBox,
    el("div", { class: "detalhe-lista" }, [
      campoDetalhe("Cliente", tracoOu(pedido.cliente_nome)),
      campoDetalhe("WhatsApp", waValor),
      campoDetalhe("E-mail", tracoOu(pedido.cliente_email)),
      campoDetalhe("CPF", valorCpf(pedido)),
      campoDetalhe(
        "Entrega",
        pedidoManual(pedido)
          ? tracoOu(rotuloEntrega(pedido))
          : pedido.entrega_tipo === "retirada"
          ? tracoOu("Retirada em BH")
          : tracoOu(formatarEnderecoCompleto(pedido.endereco)),
      ),
      pedido.entrega_tipo === "envio" && !pedidoManual(pedido)
        ? campoDetalhe(
          "Transportadora",
          tracoOu(
            [frete.transportadora, frete.servico].filter(Boolean).join(" · ")
              || "",
          ),
        )
        : null,
      campoDetalhe("Velas", tracoOu(formatarVelas(pedido.itens))),
      campoDetalhe("Subtotal", tracoOu(formatarPreco(pedido.subtotal_centavos))),
      ...camposDescontoPedido(pedido),
      pedido.cupom_revisao
        ? campoDetalhe("Revisão do cupom", "Sim: conferir usos e notas internas")
        : null,
      campoDetalhe("Frete", tracoOu(formatarPreco(pedido.frete_centavos))),
      campoDetalhe("Total", tracoOu(formatarPreco(pedido.total_centavos))),
      campoDetalhe("Pagamento", tracoOu(pedido.forma_pagamento)),
      pedidoManual(pedido)
        ? null
        : campoDetalhe("Taxa Mercado Pago", tracoOu(formatarPreco(taxaMpPedido(pedido)))),
      pedidoManual(pedido)
        ? null
        : (() => {
          const ant = taxaAntecipacaoPedido(pedido);
          return ant != null && ant > 0
            ? campoDetalhe("Taxa de antecipação", tracoOu(formatarPreco(ant)))
            : null;
        })(),
      pedidoManual(pedido)
        ? null
        : campoDetalhe("Líquido recebido do MP", tracoOu(formatarPreco(liquidoMpPedido(pedido)))),
      campoDetalhe("Valor líquido", tracoOu(formatarPreco(liquidoVelasPedido(pedido)))),
      pedidoManual(pedido)
        ? null
        : campoDetalhe("Liberação", tracoOu(liberacao ? liberacao.texto : "")),
      pedido.entrega_tipo === "envio" && !pedidoManual(pedido)
        ? campoDetalhe(
          "Rastreio",
          pedido.rastreio
            ? el("span", { class: "rastreio-valor" }, [
              el("span", { class: "codigo", text: pedido.rastreio }),
              ...linksRastreio(pedido.rastreio).map((l) =>
                el("a", {
                  class: "rastreio-link",
                  href: l.url,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  text: l.rotulo,
                })
              ),
            ])
            : tracoOu(""),
        )
        : null,
      pedido.me_status
        ? campoDetalhe("Melhor Envio", tracoOu(rotuloMeStatus(pedido.me_status)))
        : null,
    ].filter(Boolean)),
    pedido.entrega_tipo === "envio" && !pedido.teste && !pedidoManual(pedido)
      ? el("div", { class: "detalhe-bloco" }, [
        el("h3", { text: "Etiqueta" }),
        precisaConferirEtiqueta(pedido)
          ? el("p", {
            class: "alerta",
            role: "alert",
            text: "Essa etiqueta pode já estar paga. Não compre outra. Confira no Melhor Envio.",
          })
          : null,
        precisaConferirEtiqueta(pedido)
          ? el("button", {
            type: "button",
            class: "botao",
            "data-conferir-etiqueta": pedido.id,
            text: "Conferir etiqueta",
          })
          : null,
        podeGerarEtiqueta(pedido)
          ? el("button", {
            type: "button",
            class: "botao",
            "data-gerar-etiqueta": pedido.id,
            text: pedido.me_order_id ? "Gerar rastreio" : "Gerar etiqueta",
          })
          : null,
        podeImprimirEtiqueta(pedido)
          ? el("div", { class: "acoes-etiquetas" }, [
            el("button", {
              type: "button",
              class: "botao",
              "data-imprimir-uma": "a4",
              "data-pedido-id": pedido.id,
              text: "Imprimir em A4",
            }),
            el("button", {
              type: "button",
              class: "botao botao-secundario",
              "data-imprimir-uma": "termica",
              "data-pedido-id": pedido.id,
              text: "Imprimir na térmica",
            }),
          ])
          : null,
      ])
      : null,
    el("div", { class: "detalhe-bloco" }, [
      el("label", { for: "status-pedido", text: "Status" }),
      el("select", { id: "status-pedido", "data-status-pedido": pedido.id }, opcoes),
    ]),
    el("div", { class: "detalhe-bloco" }, [
      el("h3", { text: "Histórico" }),
      el("ol", { class: "historico" }, historicoItens),
    ]),
    el("div", { class: "detalhe-bloco" }, [
      el("label", { for: "notas-pedido", text: "Notas internas" }),
      el("textarea", {
        id: "notas-pedido",
        rows: "4",
        maxlength: "4000",
        text: notasRascunho,
      }),
      el("button", {
        type: "button",
        class: "botao botao-secundario",
        "data-salvar-notas": pedido.id,
        text: "Salvar notas",
      }),
    ]),
    pedidoManual(pedido) && pedido.status !== "cancelado"
      ? el("div", { class: "detalhe-bloco" }, [
        el("button", {
          type: "button",
          class: "botao-texto botao-perigoso-texto",
          "data-cancelar-manual": pedido.id,
          text: "Cancelar venda manual",
        }),
      ])
      : null,
    pedido.teste
      ? el("div", { class: "detalhe-bloco" }, [
        el("button", {
          type: "button",
          class: "botao-texto botao-perigoso-texto",
          "data-apagar-teste": pedido.id,
          text: "Apagar pedido",
        }),
      ])
      : null,
  ]);
}

function mioloPedidos(estado) {
  if (estado.tipo === "carregando") {
    return el("div", { class: "esqueleto", "aria-busy": "true" }, [
      el("p", { text: "Carregando os pedidos." }),
      el("span", { class: "barra" }),
      el("span", { class: "barra" }),
      el("span", { class: "barra" }),
      el("span", { class: "barra" }),
    ]);
  }
  if (estado.tipo === "erro") {
    return el("div", { class: "aviso" }, [
      el("p", { role: "alert", tabindex: "-1", text: estado.mensagem }),
      el("button", { type: "button", class: "botao", "data-recarregar": "1", text: "Tentar de novo" }),
    ]);
  }

  const filtradas = filtrarPedidos(estado.linhas, filtros);
  const pedidoAberto = estado.linhas.find((p) => p.id === pedidoAbertoId) || null;
  const lista = filtradas.length
    ? el("div", { class: "lista-pedidos" }, [
      el("p", { class: "resumo", text: resumoPedidos(filtradas) }),
      tabela(filtradas),
      pilha(filtradas),
    ])
    : el("p", {
      class: "vazio",
      text: estado.linhas.length
        ? "Nenhum pedido com esses filtros."
        : "Nenhum pedido ainda. Quando alguém comprar, o pedido aparece aqui.",
    });

  return el("div", { class: pedidoAberto ? "pedidos-com-detalhe" : "pedidos-so-lista" }, [
    filtrosPedidos(),
    el("div", { class: "pedidos-miolo" }, [
      lista,
      pedidoAberto
        ? el("div", { class: "detalhe-camada", "data-fechar-fundo": "1" }, [painelDetalhe(pedidoAberto)])
        : null,
    ]),
    dialogoEtiquetas(),
    dialogoVendaManual(),
  ]);
}

function paginaPedidos(estado) {
  return el("div", { class: "pagina pagina-pedidos" }, [
    titulo("Pedidos"),
    el("div", { class: "acoes-pedidos" }, [
      el("button", {
        type: "button",
        class: "botao botao-secundario",
        "data-venda-manual": "1",
        text: "Registrar venda manual",
      }),
      el("button", {
        type: "button",
        class: "botao",
        "data-etiquetas-quarta": "1",
        text: "Gerar etiquetas da quarta",
      }),
      el("button", {
        type: "button",
        class: "botao botao-secundario",
        "data-imprimir-lote": "1",
        text: "Imprimir etiquetas",
      }),
    ]),
    el("div", { id: "regiao-pedidos" }, [mioloPedidos(estado)]),
  ]);
}

function listaFalhasEtiquetas(linhas) {
  if (!Array.isArray(linhas) || !linhas.length) return null;
  return el("ul", { class: "fora-lista" }, linhas.map((linha) => el("li", { text: linha })));
}


function campoErro(id, texto) {
  return texto
    ? el("p", { id: id, class: "alerta", role: "alert", text: texto })
    : null;
}

function dialogoVendaManual() {
  if (!vendaUi) return null;
  const rascunho = vendaUi;
  const velas = vendaVelas;
  const salvando = vendaSalvando;
  const aviso = vendaAviso
    ? el("p", { class: "alerta", role: "alert", text: vendaAviso })
    : null;
  const linhasVelas = velas.length
    ? velas.map((vela) => {
      const qtd = rascunho.quantidades[vela.id] || "";
      const idCampo = "venda-qtd-" + vela.id;
      return el("div", { class: "venda-vela" }, [
        el("div", { class: "venda-vela-info" }, [
          el("label", { for: idCampo, text: vela.nome }),
          el("span", {
            class: "venda-vela-estoque",
            text: vela.disponivel == null
              ? ""
              : (vela.disponivel < 1 ? "Sem estoque" : vela.disponivel + " no estoque"),
          }),
        ]),
        el("input", {
          id: idCampo,
          name: "qtd-" + vela.id,
          type: "number",
          inputmode: "numeric",
          min: "0",
          max: "99",
          step: "1",
          value: qtd,
          "data-venda-qtd": vela.id,
          "aria-label": "Quantidade de " + vela.nome,
          disabled: salvando ? "disabled" : null,
        }),
      ]);
    })
    : [el("p", { text: "Carregando as velas." }), el("span", { class: "barra" })];

  const formaOpts = FORMAS_PAGAMENTO_MANUAL.map((valor) =>
    el("option", {
      value: valor,
      text: valor,
      selected: rascunho.forma === valor ? "selected" : null,
    }),
  );
  const entregaOpts = ENTREGAS_MANUAL.map((item) =>
    el("option", {
      value: item.valor,
      text: item.rotulo,
      selected: rascunho.entrega === item.valor ? "selected" : null,
    }),
  );

  return el("div", { class: "etiquetas-camada venda-camada", "data-venda-fundo": "1" }, [
    el("div", {
      class: "dialogo-etiquetas dialogo-venda",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "venda-titulo",
    }, [
      el("h2", { id: "venda-titulo", tabindex: "-1", text: "Registrar venda manual" }),
      el("p", {
        class: "venda-lede",
        text: "Venda feita fora do site: Pix direto, dinheiro ou maquininha. Entra na lista como paga e baixa o estoque.",
      }),
      aviso,
      el("form", { id: "form-venda-manual", novalidate: "novalidate" }, [
        el("fieldset", { class: "venda-velas", disabled: salvando || !velas.length ? "disabled" : null }, [
          el("legend", { text: "Velas" }),
          ...linhasVelas,
          campoErro("venda-erro-velas", vendaErros.velas),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-nome", text: "Nome da cliente" }),
          el("input", {
            id: "venda-nome",
            name: "nome",
            type: "text",
            autocomplete: "name",
            maxlength: "120",
            required: "required",
            value: rascunho.nome,
            "aria-invalid": vendaErros.nome ? "true" : null,
            "aria-describedby": vendaErros.nome ? "venda-erro-nome" : null,
            disabled: salvando ? "disabled" : null,
          }),
          campoErro("venda-erro-nome", vendaErros.nome),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-telefone", text: "Telefone (opcional)" }),
          el("input", {
            id: "venda-telefone",
            name: "telefone",
            type: "tel",
            inputmode: "tel",
            autocomplete: "tel",
            maxlength: "24",
            placeholder: "(31) 99999-0000 ou +54 9 11 2345-6789",
            value: rascunho.telefone,
            "aria-invalid": vendaErros.telefone ? "true" : null,
            "aria-describedby": vendaErros.telefone
              ? "venda-erro-telefone venda-ajuda-telefone"
              : "venda-ajuda-telefone",
            disabled: salvando ? "disabled" : null,
          }),
          el("p", {
            id: "venda-ajuda-telefone",
            class: "ajuda",
            text: "Número de fora do Brasil vai com + e o código do país. Ex.: +54 9 11 2345-6789.",
          }),
          linhaPaisTelefone(rascunho.telefone),
          campoErro("venda-erro-telefone", vendaErros.telefone),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-email", text: "E-mail (opcional)" }),
          el("input", {
            id: "venda-email",
            name: "email",
            type: "email",
            autocomplete: "email",
            maxlength: "120",
            value: rascunho.email,
            "aria-invalid": vendaErros.email ? "true" : null,
            "aria-describedby": vendaErros.email ? "venda-erro-email" : null,
            disabled: salvando ? "disabled" : null,
          }),
          campoErro("venda-erro-email", vendaErros.email),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-total", text: "Valor total (R$)" }),
          el("input", {
            id: "venda-total",
            name: "total",
            type: "text",
            inputmode: "decimal",
            autocomplete: "off",
            value: rascunho.total,
            "aria-invalid": vendaErros.total ? "true" : null,
            "aria-describedby": vendaErros.total ? "venda-erro-total" : "venda-ajuda-total",
            disabled: salvando ? "disabled" : null,
          }),
          el("p", {
            id: "venda-ajuda-total",
            class: "ajuda",
            text: "Sugestão da loja: R$ 60 cada, 2 por R$ 110, 3 por R$ 150. Pode editar.",
          }),
          campoErro("venda-erro-total", vendaErros.total),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-forma", text: "Forma de pagamento" }),
          el("select", {
            id: "venda-forma",
            name: "forma",
            disabled: salvando ? "disabled" : null,
          }, formaOpts),
          campoErro("venda-erro-forma", vendaErros.forma),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-entrega", text: "Entrega" }),
          el("select", {
            id: "venda-entrega",
            name: "entrega",
            disabled: salvando ? "disabled" : null,
          }, entregaOpts),
          campoErro("venda-erro-entrega", vendaErros.entrega),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-data", text: "Data da venda" }),
          el("input", {
            id: "venda-data",
            name: "data",
            type: "date",
            value: rascunho.data,
            max: diaSp(new Date()),
            "aria-invalid": vendaErros.data ? "true" : null,
            "aria-describedby": vendaErros.data ? "venda-erro-data" : null,
            disabled: salvando ? "disabled" : null,
          }),
          campoErro("venda-erro-data", vendaErros.data),
        ]),
        el("div", { class: "campo" }, [
          el("label", { for: "venda-obs", text: "Observações (opcional)" }),
          el("textarea", {
            id: "venda-obs",
            name: "observacoes",
            rows: "3",
            maxlength: "1000",
            text: rascunho.observacoes,
            "aria-invalid": vendaErros.observacoes ? "true" : null,
            "aria-describedby": vendaErros.observacoes ? "venda-erro-obs" : null,
            disabled: salvando ? "disabled" : null,
          }),
          campoErro("venda-erro-obs", vendaErros.observacoes),
        ]),
        el("div", { class: "confirmacao-acoes" }, [
          el("button", {
            type: "submit",
            class: "botao",
            disabled: salvando || !velas.length ? "disabled" : null,
            text: salvando ? "Registrando…" : "Registrar venda",
          }),
          el("button", {
            type: "button",
            class: "botao-texto",
            "data-venda-fechar": "1",
            disabled: salvando ? "disabled" : null,
            text: "Cancelar",
          }),
        ]),
      ]),
    ]),
  ]);
}

function dialogoEtiquetas() {
  if (!etiquetasUi) return null;
  const ui = etiquetasUi;
  let corpo = [];
  if (ui.fase === "carregando" || ui.fase === "comprando" || ui.fase === "imprimindo") {
    const texto = ui.fase === "comprando"
      ? "Comprando as etiquetas no Melhor Envio."
      : ui.fase === "imprimindo"
      ? "Pedindo o PDF."
      : "Conferindo saldo e pedidos.";
    corpo = [el("p", { text: texto }), el("span", { class: "barra" })];
  } else if (ui.fase === "erro") {
    corpo = [
      el("p", { class: "alerta", role: "alert", text: ui.mensagem || "Não deu certo." }),
      listaFalhasEtiquetas(ui.falhas),
      el("button", { type: "button", class: "botao-texto", "data-etiquetas-fechar": "1", text: "Fechar" }),
    ];
  } else if (ui.fase === "resumo") {
    const resumo = resumoEtiquetas(ui.resumo || {});
    const fora = Array.isArray(ui.resumo && ui.resumo.fora) ? ui.resumo.fora : [];
    corpo = [
      el("p", { text: resumo.frase }),
      ui.resumo && ui.resumo.quantidade
        ? el("p", { text: "Custo no Melhor Envio: " + resumo.custo + "." })
        : null,
      el("p", { text: "Saldo: " + resumo.saldo + "." }),
      resumo.falta
        ? el("p", { class: "alerta", role: "alert", text: "Falta " + resumo.falta + " no saldo. Não vou comprar." })
        : null,
      ui.resumo && ui.resumo.remetente_ok === false
        ? el("p", { class: "alerta", role: "alert", text: "Faltam os dados do remetente. Não vou comprar." })
        : null,
      fora.length
        ? el("ul", { class: "fora-lista" }, fora.map((item) =>
          el("li", { text: (item.codigo ? "#" + item.codigo + ": " : "") + (item.motivo || "Ficou de fora.") })
        ))
        : null,
      Array.isArray(ui.resumo && ui.resumo.conferir) && ui.resumo.conferir.length
        ? el("p", {
          class: "alerta",
          role: "alert",
          text: "Algum pedido precisa de conferência. Não compre outra etiqueta para ele.",
        })
        : null,
      Array.isArray(ui.resumo && ui.resumo.conferir)
        ? el("div", { class: "confirmacao-acoes" }, ui.resumo.conferir.map((item) =>
          el("button", {
            type: "button",
            class: "botao botao-secundario",
            "data-conferir-etiqueta": item.id,
            text: "Conferir etiqueta" + (item.codigo ? " #" + item.codigo : ""),
          })
        ))
        : null,
      el("div", { class: "confirmacao-acoes" }, [
        resumo.podeComprar
          ? el("button", {
            type: "button",
            class: "botao",
            "data-etiquetas-comprar": "1",
            text: ui.resumo && ui.resumo.quantidade > 0 ? "Comprar etiquetas" : "Gerar rastreio",
          })
          : null,
        el("button", { type: "button", class: "botao-texto", "data-etiquetas-fechar": "1", text: "Voltar" }),
      ]),
    ];
  } else if (ui.fase === "pronto") {
    corpo = [
      el("p", { text: ui.mensagem || "Etiquetas geradas." }),
      listaFalhasEtiquetas(ui.falhas),
      el("div", { class: "confirmacao-acoes" }, [
        el("button", { type: "button", class: "botao", "data-imprimir-formato": "a4", text: "Imprimir em A4" }),
        el("button", {
          type: "button",
          class: "botao botao-secundario",
          "data-imprimir-formato": "termica",
          text: "Imprimir na térmica",
        }),
        el("button", { type: "button", class: "botao-texto", "data-etiquetas-fechar": "1", text: "Fechar" }),
      ]),
    ];
  } else if (ui.fase === "formato") {
    corpo = [
      el("p", { text: ui.mensagem || "Escolha o papel. Sai um PDF só, com todas as etiquetas." }),
      el("div", { class: "confirmacao-acoes" }, [
        el("button", { type: "button", class: "botao", "data-imprimir-formato": "a4", text: "Imprimir em A4" }),
        el("button", {
          type: "button",
          class: "botao botao-secundario",
          "data-imprimir-formato": "termica",
          text: "Imprimir na térmica",
        }),
        el("button", { type: "button", class: "botao-texto", "data-etiquetas-fechar": "1", text: "Voltar" }),
      ]),
    ];
  }
  return el("div", { class: "etiquetas-camada", "data-etiquetas-fundo": "1" }, [
    el("div", {
      class: "dialogo-etiquetas",
      role: "alertdialog",
      "aria-modal": "true",
      "aria-labelledby": "etiquetas-titulo",
    }, [
      el("h2", { id: "etiquetas-titulo", tabindex: "-1", text: ui.titulo || "Etiquetas da quarta" }),
      ...corpo,
    ]),
  ]);
}

function telaEntrar(mensagem) {
  const alerta = mensagem
    ? el("p", { class: "alerta", role: "alert", tabindex: "-1", text: mensagem })
    : null;
  const form = el("form", { id: "form-entrar", method: "post", action: "/entrar", novalidate: "novalidate" }, [
    el("div", { class: "campo" }, [
      el("label", { for: "email", text: "E-mail" }),
      el("input", {
        id: "email",
        name: "email",
        type: "email",
        autocomplete: "username",
        autocapitalize: "none",
        spellcheck: "false",
        inputmode: "email",
        required: "required",
      }),
    ]),
    el("div", { class: "campo" }, [
      el("div", { class: "campo-topo" }, [
        el("label", { for: "senha", text: "Senha" }),
        el("button", {
          type: "button",
          class: "mostrar",
          "data-mostrar-senha": "1",
          "aria-pressed": "false",
          text: "Mostrar",
        }),
      ]),
      el("input", {
        id: "senha",
        name: "senha",
        type: "password",
        autocomplete: "current-password",
        required: "required",
      }),
    ]),
    alerta,
    el("button", { class: "botao", type: "submit", text: "Entrar" }),
  ]);

  return el("main", { id: "conteudo", class: "entrar", tabindex: "-1" }, [
    el("a", { class: "marca marca-entrada", href: "/entrar", "aria-label": "Foveō Ateliê" }, [marca(false)]),
    el("h1", { class: "sr-only", text: "Entrar" }),
    form,
  ]);
}

function telaSumida() {
  return el("main", { id: "conteudo", class: "pagina pagina-sola", tabindex: "-1" }, [
    titulo("Página não encontrada"),
    el("p", { class: "lede", text: "Esse endereço não faz parte do painel." }),
    el("a", { class: "botao botao-link", href: "/", text: "Ir para o início" }),
  ]);
}

function pintarConteudo(node, focar) {
  let cascaNode = document.querySelector(".casca");
  if (!cascaNode) {
    app.replaceChildren(casca());
    cascaNode = document.querySelector(".casca");
  } else {
    ligarHoverRail(cascaNode);
    aplicarClasseRail(cascaNode);
  }
  document.querySelectorAll(".nav a").forEach((a) => {
    const href = a.getAttribute("href");
    if (href === caminhoAgora()) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.getElementById("conteudo").replaceChildren(node);
  if (focar) focarTitulo();
}

function pintarRegiao() {
  const caminho = caminhoAgora();
  if (caminho === "/pedidos") renderPedidos();
  else if (caminho === "/") pintarRegiaoInicio();
  else if (caminho === "/estoque") pintarRegiaoEstoque();
  else if (caminho === "/movimentos") pintarRegiaoMovimentos();
  else if (caminho === "/embalar") pintarRegiaoEmbalar();
  else if (caminho === "/clientes") pintarRegiaoClientes();
  else if (caminho === "/avisos") pintarRegiaoAvisos();
  else if (caminho === "/cupons") pintarRegiaoCupons();
}

function renderPedidos() {
  const regiao = document.getElementById("regiao-pedidos");
  if (!regiao) return;
  regiao.replaceChildren(mioloPedidos({ tipo: "pronto", linhas: pedidosBrutos }));
  if (pedidoAbertoId && caminhoAgora() === "/pedidos") {
    const fechar = document.querySelector("[data-fechar-detalhe]");
    if (fechar && document.activeElement !== fechar) fechar.focus();
  }
}

function fecharDetalhe() {
  pedidoAbertoId = "";
  historicoAberto = [];
  avisoPedido = "";
  confirmacao = null;
  notasRascunho = "";
  fecharCpf();
  sincronizarSobreposto();
  pintarRegiao();
}

async function abrirPedido(id) {
  if (!id) return;
  if (pedidoAbertoId === id) {
    fecharDetalhe();
    return;
  }
  const pedido = pedidosBrutos.find((p) => p.id === id);
  if (!pedido) return;
  pedidoAbertoId = id;
  avisoPedido = "";
  confirmacao = null;
  notasRascunho = pedido.notas_internas || "";
  fecharCpf();
  historicoAberto = [];
  document.body.classList.add("detalhe-aberto");
  pintarRegiao();

  // Meta do cupom (percentual/max_velas) desambigua o split visual.
  if (pedido.cupom_codigo) {
    await garantirCuponsLista();
    if (pedidoAbertoId !== id) return;
    pintarRegiao();
  }

  const hist = await listarHistorico(config, sessao.access_token, id, fetch);
  if (pedidoAbertoId !== id) return;
  if (hist.ok) historicoAberto = hist.linhas;
  pintarRegiao();
  if (caminhoAgora() === "/clientes") {
    const fecharPedido = document.querySelector("[data-fechar-detalhe]");
    if (fecharPedido) fecharPedido.focus();
  }
}

function garantirMesGrafico(agora = new Date()) {
  if (graficoAno == null || graficoMes == null) {
    const atual = mesAtualSp(agora);
    graficoAno = atual.ano;
    graficoMes = atual.mes;
  }
}

function periodoAtual(agora = new Date()) {
  if (graficoPersonalizado && graficoDe && graficoAte) {
    return { de: graficoDe, ate: graficoAte };
  }
  garantirMesGrafico(agora);
  return periodoMes(graficoAno, graficoMes);
}

function estadoInicio(agora = new Date()) {
  const periodo = periodoAtual(agora);
  const serie = serieVendas(pedidosInicio, periodo.de, periodo.ate, graficoMetrica);
  if (graficoDia && !serie.pontos.some((ponto) => ponto.dia === graficoDia)) graficoDia = "";
  return {
    tipo: inicioTipo,
    mensagem: inicioMensagem,
    erroEstoque: inicioErroEstoque,
    resumo: resumoInicio(pedidosInicio, agora),
    grupos: agruparEstoque(velasBrutas),
    serie,
    metrica: graficoMetrica,
    tituloPeriodo: graficoPersonalizado
      ? rotuloDia(periodo.de) + " – " + rotuloDia(periodo.ate)
      : rotuloMes(graficoAno, graficoMes),
    personalizado: graficoPersonalizado,
    podeVoltar: !graficoPersonalizado,
    podeAvancar: !graficoPersonalizado && podeAvancarMes(graficoAno, graficoMes, agora),
    de: periodo.de,
    ate: periodo.ate,
    diaAtivo: graficoDia,
    avisoPeriodo,
  };
}

function larguraDoGrafico(regiao) {
  const pagina = regiao.closest(".pagina") || regiao;
  const estilo = getComputedStyle(pagina);
  const pad = (parseFloat(estilo.paddingLeft) || 0) + (parseFloat(estilo.paddingRight) || 0);
  return Math.max(280, Math.round(pagina.clientWidth - pad));
}

function pintarRegiaoInicio() {
  const regiao = document.getElementById("regiao-inicio");
  if (!regiao) return;
  const estado = estadoInicio();
  estado.largura = larguraDoGrafico(regiao);
  regiao.replaceChildren(mioloInicio(estado));
  if (graficoDia && graficoMetrica === METRICA_REAIS) {
    const diaEl = regiao.querySelector('.grafico-dia[data-dia="' + graficoDia + '"]');
    if (diaEl) mostrarDicaGrafico(diaEl);
  }
}

function fecharDicaGrafico() {
  const dica = document.querySelector(".grafico-dica");
  if (!dica) return;
  dica.hidden = true;
  dica.setAttribute("aria-hidden", "true");
  dica.classList.remove("aberta");
  delete dica.dataset.dia;
}

function preencherDicaGrafico(dica, diaEl) {
  const dia = diaEl.getAttribute("data-dia") || "";
  const bruto = Number(diaEl.getAttribute("data-bruto") || 0);
  const frete = Number(diaEl.getAttribute("data-frete") || 0);
  const taxas = Number(diaEl.getAttribute("data-taxas") || 0);
  const padrao = Number(diaEl.getAttribute("data-taxa-padrao") || 0);
  const antecipacao = Number(diaEl.getAttribute("data-antecipacao") || 0);
  const liquido = Number(diaEl.getAttribute("data-liquido") || 0);
  const semTaxa = Number(diaEl.getAttribute("data-sem-taxa") || 0);

  const setTexto = (chave, texto) => {
    const no = dica.querySelector('[data-dica="' + chave + '"]');
    if (no) no.textContent = texto;
  };
  setTexto("titulo", rotuloDia(dia));
  setTexto("bruto", formatarPreco(bruto));
  setTexto("frete", formatarPreco(frete));
  const taxasTxt = antecipacao > 0
    ? formatarPreco(taxas) + " (padrão " + formatarPreco(padrao) + ")"
    : formatarPreco(taxas);
  setTexto("taxas", taxasTxt);
  setTexto("antecipacao", formatarPreco(antecipacao));
  setTexto("liquido", formatarPreco(liquido));

  const linhaAnt = dica.querySelector('[data-dica-linha="antecipacao"]');
  if (linhaAnt) {
    if (antecipacao > 0) linhaAnt.removeAttribute("hidden");
    else linhaAnt.setAttribute("hidden", "hidden");
  }
  const nota = dica.querySelector('[data-dica="nota"]');
  if (nota) {
    if (semTaxa > 0) {
      nota.textContent = semTaxa === 1
        ? "Líquido parcial: 1 pedido sem taxa registrada."
        : "Líquido parcial: " + semTaxa + " pedidos sem taxa registrada.";
      nota.removeAttribute("hidden");
    } else {
      nota.textContent = "";
      nota.setAttribute("hidden", "hidden");
    }
  }
  dica.dataset.dia = dia;
}

function posicionarDicaGrafico(dica, diaEl) {
  const caixa = dica.closest(".grafico-caixa") || dica.parentElement;
  if (!caixa) return;
  const caixaRet = caixa.getBoundingClientRect();
  const alvo = diaEl.querySelector(".grafico-alvo") || diaEl;
  const alvoRet = alvo.getBoundingClientRect();
  dica.hidden = false;
  dica.style.left = "0px";
  dica.style.top = "0px";
  const dicaRet = dica.getBoundingClientRect();
  const margem = 8;
  let left = alvoRet.left - caixaRet.left + alvoRet.width / 2 - dicaRet.width / 2;
  let top = alvoRet.top - caixaRet.top - dicaRet.height - margem;
  if (top < margem) top = alvoRet.bottom - caixaRet.top + margem;
  const maxLeft = Math.max(margem, caixaRet.width - dicaRet.width - margem);
  left = Math.min(Math.max(margem, left), maxLeft);
  const maxTop = Math.max(margem, caixaRet.height - dicaRet.height - margem);
  top = Math.min(Math.max(0, top), maxTop);
  // Evita cortar na viewport do celular.
  const viewportW = window.innerWidth || document.documentElement.clientWidth;
  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  let absLeft = caixaRet.left + left;
  let absTop = caixaRet.top + top;
  if (absLeft + dicaRet.width > viewportW - margem) {
    left -= (absLeft + dicaRet.width) - (viewportW - margem);
    absLeft = caixaRet.left + left;
  }
  if (absLeft < margem) {
    left += margem - absLeft;
    absLeft = caixaRet.left + left;
  }
  if (absTop + dicaRet.height > viewportH - margem) {
    top = Math.max(0, alvoRet.top - caixaRet.top - dicaRet.height - margem);
    absTop = caixaRet.top + top;
  }
  if (absTop < margem) {
    top = alvoRet.bottom - caixaRet.top + margem;
  }
  dica.style.left = Math.round(left) + "px";
  dica.style.top = Math.round(top) + "px";
}

function mostrarDicaGrafico(diaEl) {
  if (!diaEl || !diaEl.hasAttribute("data-bruto")) return;
  const caixa = diaEl.closest(".grafico-caixa");
  const dica = caixa && caixa.querySelector(".grafico-dica");
  if (!dica) return;
  preencherDicaGrafico(dica, diaEl);
  dica.classList.add("aberta");
  dica.setAttribute("aria-hidden", "false");
  posicionarDicaGrafico(dica, diaEl);
}

function estadoEmbalar() {
  return {
    tipo: embalarTipo,
    mensagem: embalarMensagem,
    linhas: listarParaEmbalar(embalarLinhas, filtros.mostrarTestes),
    embalados: listarEmbalados(embalarLinhas, filtros.mostrarTestes),
    mostrarTestes: filtros.mostrarTestes,
    salvandoId: embalarSalvandoId,
    aviso: embalarAviso,
    nota: embalarNota,
    agora: new Date(),
  };
}

function pintarRegiaoEmbalar() {
  const regiao = document.getElementById("regiao-embalar");
  if (!regiao) return;
  const ativo = document.activeElement;
  const marca = ativo && ativo.getAttribute ? ativo.getAttribute("data-toggle-testes") : null;
  regiao.replaceChildren(mioloEmbalar(estadoEmbalar()));
  if (marca) {
    const botao = regiao.querySelector("[data-toggle-testes]");
    if (botao) botao.focus();
  }
}

function estadoEstoque() {
  const grupos = agruparEstoque(velasBrutas);
  const vela = velasBrutas.find((item) => item.id === velaAbertaId) || null;
  return {
    tipo: estoqueTipo,
    mensagem: estoqueMensagem,
    grupos,
    vela,
    movimentos: movimentosAbertos,
    historicoCarregando: historicoEstoqueCarregando,
    aviso: avisoEstoque,
    nota: notaEstoque,
    salvando: estoqueSalvando,
    rascunhoQuantidade,
    rascunhoObs,
    rascunhoAjuste,
    rascunhoMotivo,
    rascunhoSaidaQtd,
    rascunhoSaidaMotivo,
    rascunhoSaidaPara,
    rascunhoSaidaObs,
  };
}

function pintarRegiaoEstoque() {
  const regiao = document.getElementById("regiao-estoque");
  if (!regiao) return;
  const ativo = document.activeElement;
  const idAtivo = ativo && ativo.id ? ativo.id : "";
  const selecao = ativo && typeof ativo.selectionStart === "number" ? ativo.selectionStart : null;
  regiao.replaceChildren(mioloEstoque(estadoEstoque()));
  if (idAtivo) {
    const novo = document.getElementById(idAtivo);
    if (novo) {
      novo.focus();
      if (selecao != null && novo.setSelectionRange) {
        const fim = Math.min(selecao, novo.value.length);
        novo.setSelectionRange(fim, fim);
      }
    }
  }
}

function clientesAgrupados() {
  return agruparClientes(pedidosBrutos);
}

function estadoClientes() {
  const todos = clientesAgrupados();
  const clientes = filtrarClientes(todos, buscaCliente);
  const cliente = todos.find((item) => item.chave === clienteAbertoChave) || null;
  const pedido = pedidosBrutos.find((item) => item.id === pedidoAbertoId) || null;
  return {
    tipo: clientesTipo,
    mensagem: clientesMensagem,
    clientes,
    total: todos.length,
    busca: buscaCliente,
    cliente,
    detalhePedido: pedido ? painelDetalhe(pedido) : null,
  };
}

function pintarRegiaoClientes() {
  const regiao = document.getElementById("regiao-clientes");
  if (!regiao) return;
  const campo = document.getElementById("busca-clientes-campo");
  const tinhaFoco = campo && document.activeElement === campo;
  const selecao = campo ? campo.selectionStart : null;
  regiao.replaceChildren(mioloClientes(estadoClientes()));
  if (tinhaFoco) {
    const novo = document.getElementById("busca-clientes-campo");
    if (novo) {
      novo.focus();
      if (selecao != null && novo.setSelectionRange) novo.setSelectionRange(selecao, selecao);
    }
  }
}

async function comSessaoRenovada(chamar) {
  const resposta = await chamar(sessao.access_token);
  if (resposta.ok || resposta.rede || resposta.status !== 401) return resposta;
  const renovada = await renovar(config, sessao, fetch, Date.now());
  if (!renovada.ok) return resposta;
  sessao = renovada.sessao;
  gravarSessao(localStorage, sessao);
  return chamar(sessao.access_token);
}

async function renovarSePreciso(resposta) {
  const codigo = resposta && resposta.body && resposta.body.code;
  if (!resposta || resposta.ok || resposta.abortado || resposta.rede || resposta.status !== 401 || codigo === "42501") {
    return "segue";
  }
  const renovada = await renovar(config, sessao, fetch, Date.now());
  if (!renovada.ok) {
    sessao = null;
    limparSessao(localStorage);
    avisoEntrada = "A sessão expirou. Entre de novo.";
    ir("/entrar", { substituir: true });
    return "saiu";
  }
  sessao = renovada.sessao;
  gravarSessao(localStorage, sessao);
  return "renovou";
}

async function carregarInicio() {
  const id = ++cargaInicio;
  inicioTipo = "carregando";
  const sinal = undefined;
  let pedidos = await listarPedidos(config, sessao.access_token, fetch, sinal);
  let produtos = await listarProdutos(config, sessao.access_token, fetch, sinal);
  let linhas = await listarLinhasEstoque(config, sessao.access_token, fetch, sinal);
  if (id !== cargaInicio || caminhoAgora() !== "/") return;
  const algum401 = [pedidos, produtos, linhas].find((item) => item.status === 401 && !(item.body && item.body.code === "42501"));
  if (algum401) {
    const seguiu = await renovarSePreciso(algum401);
    if (seguiu === "saiu" || id !== cargaInicio || caminhoAgora() !== "/") return;
    if (seguiu === "renovou") {
      pedidos = await listarPedidos(config, sessao.access_token, fetch, sinal);
      produtos = await listarProdutos(config, sessao.access_token, fetch, sinal);
      linhas = await listarLinhasEstoque(config, sessao.access_token, fetch, sinal);
      if (id !== cargaInicio || caminhoAgora() !== "/") return;
    }
  }
  if (!pedidos.ok) {
    inicioTipo = "erro";
    inicioMensagem = pedidos.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(pedidos.status, pedidos.body, "do início");
    pintarRegiaoInicio();
    const alerta = document.querySelector("#regiao-inicio [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  pedidosInicio = pedidos.linhas;
  if (produtos.ok && linhas.ok) {
    velasBrutas = juntarEstoque(produtos.linhas, linhas.linhas);
    inicioErroEstoque = "";
  } else {
    velasBrutas = [];
    const falha = !produtos.ok ? produtos : linhas;
    inicioErroEstoque = falha.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(falha.status, falha.body, "do estoque");
  }
  inicioTipo = "pronto";
  garantirMesGrafico();
  pintarRegiaoInicio();
}

async function carregarEstoque() {
  const id = ++cargaEstoque;
  estoqueTipo = "carregando";
  let produtos = await listarProdutos(config, sessao.access_token, fetch);
  let linhas = await listarLinhasEstoque(config, sessao.access_token, fetch);
  let paraEmbalar = await listarPedidosParaEmbalar(config, sessao.access_token, fetch);
  if (id !== cargaEstoque || caminhoAgora() !== "/estoque") return;
  const algum401 = [produtos, linhas].find((item) => item.status === 401 && !(item.body && item.body.code === "42501"));
  if (algum401) {
    const seguiu = await renovarSePreciso(algum401);
    if (seguiu === "saiu" || id !== cargaEstoque || caminhoAgora() !== "/estoque") return;
    if (seguiu === "renovou") {
      produtos = await listarProdutos(config, sessao.access_token, fetch);
      linhas = await listarLinhasEstoque(config, sessao.access_token, fetch);
      paraEmbalar = await listarPedidosParaEmbalar(config, sessao.access_token, fetch);
      if (id !== cargaEstoque || caminhoAgora() !== "/estoque") return;
    }
  }
  if (!produtos.ok || !linhas.ok) {
    const falha = !produtos.ok ? produtos : linhas;
    estoqueTipo = "erro";
    estoqueMensagem = falha.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(falha.status, falha.body, "do estoque");
    pintarRegiaoEstoque();
    const alerta = document.querySelector("#regiao-estoque [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  embalarParaEstoque = paraEmbalar.ok ? velasParaEmbalarPorProduto(paraEmbalar.linhas) : null;
  velasBrutas = juntarEstoque(produtos.linhas, linhas.linhas, embalarParaEstoque);
  if (velaAbertaId && !velasBrutas.some((vela) => vela.id === velaAbertaId)) velaAbertaId = "";
  estoqueTipo = "pronto";
  pintarRegiaoEstoque();
}

async function carregarEmbalar() {
  const id = ++cargaEmbalar;
  embalarTipo = "carregando";
  let resposta = await listarPedidosParaEmbalar(config, sessao.access_token, fetch);
  if (id !== cargaEmbalar || caminhoAgora() !== "/embalar") return;
  if (resposta.status === 401 && !(resposta.body && resposta.body.code === "42501")) {
    const seguiu = await renovarSePreciso(resposta);
    if (seguiu === "saiu" || id !== cargaEmbalar || caminhoAgora() !== "/embalar") return;
    if (seguiu === "renovou") {
      resposta = await listarPedidosParaEmbalar(config, sessao.access_token, fetch);
      if (id !== cargaEmbalar || caminhoAgora() !== "/embalar") return;
    }
  }
  if (!resposta.ok) {
    embalarTipo = "erro";
    embalarMensagem = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(resposta.status, resposta.body, "dos pedidos para embalar");
    pintarRegiaoEmbalar();
    const alerta = document.querySelector("#regiao-embalar [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  embalarLinhas = resposta.linhas;
  embalarTipo = "pronto";
  pintarRegiaoEmbalar();
}

async function embalarPedido(pedidoId) {
  if (!pedidoId || embalarSalvandoId) return;
  const pedido = embalarLinhas.find((p) => p.id === pedidoId);
  embalarSalvandoId = pedidoId;
  embalarAviso = "";
  embalarNota = "";
  pintarRegiaoEmbalar();
  const resultado = await marcarEmbalado(config, sessao.access_token, pedidoId, fetch);
  embalarSalvandoId = "";
  if (caminhoAgora() !== "/embalar") return;
  if (!resultado.ok) {
    embalarAviso = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível marcar como embalado.");
    pintarRegiaoEmbalar();
    return;
  }
  embalarLinhas = embalarLinhas.map((p) =>
    p.id === pedidoId ? { ...p, embalado_em: new Date().toISOString() } : p);
  embalarNota = "Pedido " + (pedido && pedido.codigo ? pedido.codigo + " " : "") + "marcado como embalado.";
  pintarRegiaoEmbalar();
}

async function desembalarPedido(pedidoId) {
  if (!pedidoId || embalarSalvandoId) return;
  const pedido = embalarLinhas.find((p) => p.id === pedidoId);
  embalarSalvandoId = pedidoId;
  embalarAviso = "";
  embalarNota = "";
  pintarRegiaoEmbalar();
  const resultado = await desfazerEmbalado(config, sessao.access_token, pedidoId, fetch);
  embalarSalvandoId = "";
  if (caminhoAgora() !== "/embalar") return;
  if (!resultado.ok) {
    embalarAviso = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível desfazer.");
    pintarRegiaoEmbalar();
    return;
  }
  embalarLinhas = embalarLinhas.map((p) => (p.id === pedidoId ? { ...p, embalado_em: "" } : p));
  embalarNota = "Pedido " + (pedido && pedido.codigo ? pedido.codigo + " " : "") + "voltou para a lista.";
  pintarRegiaoEmbalar();
}

async function carregarClientes() {
  const id = ++cargaClientes;
  clientesTipo = "carregando";
  let resposta = await listarPedidos(config, sessao.access_token, fetch);
  if (id !== cargaClientes || caminhoAgora() !== "/clientes") return;
  const seguiu = await renovarSePreciso(resposta);
  if (seguiu === "saiu" || id !== cargaClientes || caminhoAgora() !== "/clientes") return;
  if (seguiu === "renovou") {
    resposta = await listarPedidos(config, sessao.access_token, fetch);
    if (id !== cargaClientes || caminhoAgora() !== "/clientes") return;
  }
  if (!resposta.ok) {
    clientesTipo = "erro";
    clientesMensagem = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(resposta.status, resposta.body, "dos clientes");
    pintarRegiaoClientes();
    const alerta = document.querySelector("#regiao-clientes [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  pedidosBrutos = resposta.linhas;
  if (clienteAbertoChave && !clientesAgrupados().some((cliente) => cliente.chave === clienteAbertoChave)) {
    clienteAbertoChave = "";
  }
  clientesTipo = "pronto";
  pintarRegiaoClientes();
}

function estadoAvisos() {
  return {
    tipo: avisosTipo,
    mensagem: avisosMensagem,
    avisos: avisosLista,
    aviso: avisoAvisos,
    salvandoId: avisoSalvandoId,
  };
}

function pintarRegiaoAvisos() {
  const regiao = document.getElementById("regiao-avisos");
  if (!regiao) return;
  regiao.replaceChildren(mioloAvisos(estadoAvisos()));
}

async function carregarAvisos() {
  const id = ++cargaAvisos;
  avisosTipo = "carregando";
  dispararAvisos(config, sessao.access_token, fetch);
  let resposta = await listarAvisos(config, sessao.access_token, fetch);
  if (id !== cargaAvisos || caminhoAgora() !== "/avisos") return;
  const seguiu = await renovarSePreciso(resposta);
  if (seguiu === "saiu" || id !== cargaAvisos || caminhoAgora() !== "/avisos") return;
  if (seguiu === "renovou") {
    resposta = await listarAvisos(config, sessao.access_token, fetch);
    if (id !== cargaAvisos || caminhoAgora() !== "/avisos") return;
  }
  if (!resposta.ok) {
    avisosTipo = "erro";
    avisosMensagem = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(resposta.status, resposta.body, "dos avisos");
    pintarRegiaoAvisos();
    const alerta = document.querySelector("#regiao-avisos [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  avisosLista = resposta.linhas;
  avisosTipo = "pronto";
  pintarRegiaoAvisos();
}

function estadoCupons() {
  const cupom = cupomAbertoId
    ? cuponsLista.find((item) => item.id === cupomAbertoId) || null
    : null;
  return {
    tipo: cuponsTipo,
    mensagem: cuponsMensagem,
    cupons: cuponsLista,
    editando: cupomNovo || !!cupomAbertoId,
    novo: cupomNovo,
    cupom,
    salvando: cupomSalvando,
    aviso: avisoCupom,
    avisoLista: avisoCuponsLista,
  };
}

function pintarRegiaoCupons() {
  const regiao = document.getElementById("regiao-cupons");
  if (!regiao) return;
  regiao.replaceChildren(mioloCupons(estadoCupons()));
}

function fecharCupom() {
  cupomAbertoId = "";
  cupomNovo = false;
  avisoCupom = "";
  pintarRegiaoCupons();
}

function abrirCupom(id) {
  cupomNovo = false;
  cupomAbertoId = id || "";
  avisoCupom = "";
  pintarRegiaoCupons();
  const campo = document.getElementById("cupom-codigo");
  if (campo) campo.focus();
}

function abrirNovoCupom() {
  cupomAbertoId = "";
  cupomNovo = true;
  avisoCupom = "";
  pintarRegiaoCupons();
  const campo = document.getElementById("cupom-codigo");
  if (campo) campo.focus();
}

// Carrega a lista de cupons em silêncio (para o split do detalhe do pedido).
async function garantirCuponsLista() {
  if (cuponsLista.length || !sessao) return;
  let resposta = await listarCupons(config, sessao.access_token, fetch);
  const seguiu = await renovarSePreciso(resposta);
  if (seguiu === "saiu") return;
  if (seguiu === "renovou") {
    resposta = await listarCupons(config, sessao.access_token, fetch);
  }
  if (resposta.ok) cuponsLista = resposta.linhas;
}

async function carregarCupons() {
  const id = ++cargaCupons;
  cuponsTipo = "carregando";
  let resposta = await listarCupons(config, sessao.access_token, fetch);
  if (id !== cargaCupons || caminhoAgora() !== "/cupons") return;
  const seguiu = await renovarSePreciso(resposta);
  if (seguiu === "saiu" || id !== cargaCupons || caminhoAgora() !== "/cupons") return;
  if (seguiu === "renovou") {
    resposta = await listarCupons(config, sessao.access_token, fetch);
    if (id !== cargaCupons || caminhoAgora() !== "/cupons") return;
  }
  if (!resposta.ok) {
    cuponsTipo = "erro";
    cuponsMensagem = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(resposta.status, resposta.body, "dos cupons");
    pintarRegiaoCupons();
    const alerta = document.querySelector("#regiao-cupons [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  cuponsLista = resposta.linhas;
  if (cupomAbertoId && !cuponsLista.some((item) => item.id === cupomAbertoId)) {
    cupomAbertoId = "";
  }
  cuponsTipo = "pronto";
  pintarRegiaoCupons();
}

function lerFormularioCupom(form) {
  const codigo = String(form.codigo && form.codigo.value || "").trim().toUpperCase();
  const percentual = Number(form.percentual && form.percentual.value);
  const maxUsosBruto = String(form.max_usos && form.max_usos.value || "").trim();
  const maxVelasBruto = String(form.max_velas && form.max_velas.value || "").trim();
  const expiraBruto = String(form.expira_em && form.expira_em.value || "").trim();
  const maxUsos = maxUsosBruto === "" ? null : Number(maxUsosBruto);
  const maxVelas = maxVelasBruto === "" ? null : Number(maxVelasBruto);
  const expira = expiraBruto ? isoFimDoDiaSp(expiraBruto) : null;
  if (expiraBruto && !expira) return { ok: false, erro: "expira" };
  if (!codigo) return { ok: false, erro: "codigo" };
  if (!Number.isInteger(percentual) || percentual < 1 || percentual > 100) {
    return { ok: false, erro: "percentual" };
  }
  if (maxUsos != null && (!Number.isInteger(maxUsos) || maxUsos < 1)) {
    return { ok: false, erro: "max_usos" };
  }
  if (maxVelas != null && (!Number.isInteger(maxVelas) || maxVelas < 1 || maxVelas > 99)) {
    return { ok: false, erro: "max_velas" };
  }
  return {
    ok: true,
    codigo,
    percentual,
    max_usos: maxUsos,
    max_velas: maxVelas,
    limpar_max_usos: maxUsosBruto === "",
    limpar_max_velas: maxVelasBruto === "",
    expira_em: expira,
    limpar_expira_em: expiraBruto === "",
    um_por_cliente: !!(form.um_por_cliente && form.um_por_cliente.checked),
    ativo: !!(form.ativo && form.ativo.checked),
  };
}

async function salvarCupom(form) {
  const lido = lerFormularioCupom(form);
  if (!lido.ok) {
    avisoCupom = lido.erro === "expira"
      ? "Confira a data de validade."
      : mensagemDeCupom(lido.erro);
    pintarRegiaoCupons();
    return;
  }
  cupomSalvando = true;
  avisoCupom = "";
  pintarRegiaoCupons();
  const idForm = form.getAttribute("data-cupom-id") || "";
  let resultado;
  if (idForm) {
    resultado = await atualizarCupom(config, sessao.access_token, { id: idForm, ...lido }, fetch);
  } else {
    resultado = await criarCupom(config, sessao.access_token, lido, fetch);
  }
  const seguiu = await renovarSePreciso(resultado);
  if (seguiu === "saiu") return;
  if (seguiu === "renovou") {
    if (idForm) {
      resultado = await atualizarCupom(config, sessao.access_token, { id: idForm, ...lido }, fetch);
    } else {
      resultado = await criarCupom(config, sessao.access_token, lido, fetch);
    }
  }
  cupomSalvando = false;
  if (!resultado.ok || resultado.body?.ok === false) {
    const erro = resultado.body && typeof resultado.body.erro === "string"
      ? resultado.body.erro
      : "";
    avisoCupom = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeCupom(erro);
    pintarRegiaoCupons();
    return;
  }
  avisoCuponsLista = idForm ? "Cupom atualizado." : "Cupom criado.";
  cupomNovo = false;
  cupomAbertoId = typeof resultado.body?.id === "string" ? resultado.body.id : idForm;
  await carregarCupons();
}

function periodoRespostas() {
  if (respostasModo === "mes") {
    const atual = mesAtualSp(new Date());
    return periodoMes(atual.ano, atual.mes);
  }
  if (respostasModo === "personalizado") return { de: respostasDe, ate: respostasAte };
  return { de: "", ate: "" };
}

function estadoRespostas() {
  const periodo = periodoRespostas();
  const filtro = { de: periodo.de, ate: periodo.ate, mostrarTestes: respostasMostrarTestes };
  const visiveis = filtrarRespostas(respostasBrutas, filtro);
  const noPeriodo = filtrarRespostas(respostasBrutas, { ...filtro, mostrarTestes: true });
  if (respostasIndice > visiveis.length - 1) respostasIndice = Math.max(0, visiveis.length - 1);
  const atual = respostasModo === "mes" ? mesAtualSp(new Date()) : null;
  return {
    tipo: respostasTipo,
    mensagem: respostasMensagem,
    aba: respostasAba,
    modo: respostasModo,
    tituloPeriodo: atual ? rotuloMes(atual.ano, atual.mes) : "",
    de: respostasDe,
    ate: respostasAte,
    avisoPeriodo: respostasAvisoPeriodo,
    mostrarTestes: respostasMostrarTestes,
    ocultas: Math.max(0, noPeriodo.length - visiveis.length),
    cortada: respostasCortada,
    resumo: resumoRespostas(visiveis),
    respostas: visiveis,
    indice: respostasIndice,
    confirmacao: respostasConfirmacao,
    aviso: respostasAviso,
    salvando: respostasSalvando,
  };
}

function pintarRegiaoRespostas() {
  const regiao = document.getElementById("regiao-respostas");
  if (!regiao) return;
  const estado = estadoRespostas();
  estado.largura = larguraDoGrafico(regiao);
  regiao.replaceChildren(mioloRespostas(estado));
}

function escolherAbaRespostas(aba) {
  respostasAba = aba === "individual" ? "individual" : "resumo";
  respostasConfirmacao = null;
  pintarRegiaoRespostas();
  const botao = document.getElementById("aba-" + respostasAba);
  if (botao) botao.focus();
}

async function carregarRespostas() {
  const id = ++cargaRespostas;
  respostasTipo = "carregando";
  let resposta = await listarRespostas(config, sessao.access_token, fetch);
  if (id !== cargaRespostas || caminhoAgora() !== "/respostas") return;
  const seguiu = await renovarSePreciso(resposta);
  if (seguiu === "saiu" || id !== cargaRespostas || caminhoAgora() !== "/respostas") return;
  if (seguiu === "renovou") {
    resposta = await listarRespostas(config, sessao.access_token, fetch);
    if (id !== cargaRespostas || caminhoAgora() !== "/respostas") return;
  }
  if (!resposta.ok) {
    respostasTipo = "erro";
    respostasMensagem = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : resposta.status === 404
      ? "A tabela de respostas ainda não existe. Rode a migration no SQL editor."
      : mensagemDeLeitura(resposta.status, resposta.body, "das respostas");
    pintarRegiaoRespostas();
    const alerta = document.querySelector("#regiao-respostas [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  respostasBrutas = resposta.linhas;
  respostasCortada = resposta.cortada === true;
  respostasTipo = "pronto";
  pintarRegiaoRespostas();
}

async function marcarTesteResposta(id, eraTeste) {
  if (!id || respostasSalvando) return;
  respostasSalvando = true;
  respostasAviso = "";
  respostasConfirmacao = null;
  pintarRegiaoRespostas();
  const resultado = await marcarRespostaTeste(config, sessao.access_token, id, !eraTeste, fetch);
  respostasSalvando = false;
  if (!resultado.ok) {
    respostasAviso = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : "Não foi possível marcar a resposta.";
    pintarRegiaoRespostas();
    return;
  }
  const linha = respostasBrutas.find((item) => item.id === id);
  if (linha) linha.is_test = !eraTeste;
  pintarRegiaoRespostas();
}

async function confirmarApagarResposta() {
  const id = respostasConfirmacao && respostasConfirmacao.id;
  if (!id || respostasSalvando) return;
  respostasSalvando = true;
  respostasAviso = "";
  pintarRegiaoRespostas();
  const resultado = await apagarResposta(config, sessao.access_token, id, fetch);
  respostasSalvando = false;
  respostasConfirmacao = null;
  if (!resultado.ok) {
    respostasAviso = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : "Não foi possível apagar a resposta.";
    pintarRegiaoRespostas();
    return;
  }
  respostasBrutas = respostasBrutas.filter((item) => item.id !== id);
  pintarRegiaoRespostas();
}

async function alternarAviso(id, resolvidoAgora) {
  if (!id || avisoSalvandoId) return;
  avisoSalvandoId = id;
  avisoAvisos = "";
  pintarRegiaoAvisos();
  const resultado = await resolverAviso(config, sessao.access_token, id, !resolvidoAgora, fetch);
  avisoSalvandoId = "";
  if (!resultado.ok) {
    avisoAvisos = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível atualizar o aviso.");
    pintarRegiaoAvisos();
    return;
  }
  const aviso = avisosLista.find((item) => item.id === id);
  if (aviso) aviso.resolvido = !resolvidoAgora;
  avisosLista = [...avisosLista].sort((a, b) => {
    if (a.resolvido !== b.resolvido) return a.resolvido ? 1 : -1;
    return new Date(b.created_at) - new Date(a.created_at);
  });
  pintarRegiaoAvisos();
  const botoes = document.querySelectorAll('[data-resolver-aviso="' + id + '"]');
  const visivel = [...botoes].find((botao) => botao.offsetParent !== null);
  if (visivel) visivel.focus();
}

function fecharVela() {
  velaAbertaId = "";
  movimentosAbertos = [];
  avisoEstoque = "";
  notaEstoque = "";
  historicoEstoqueCarregando = false;
  rascunhoQuantidade = "";
  rascunhoObs = "";
  rascunhoAjuste = null;
  rascunhoMotivo = "";
  rascunhoSaidaQtd = "";
  rascunhoSaidaMotivo = "";
  rascunhoSaidaPara = "";
  rascunhoSaidaObs = "";
  sincronizarSobreposto();
  pintarRegiaoEstoque();
}

async function abrirVela(id) {
  if (!id) return;
  if (velaAbertaId === id) {
    fecharVela();
    return;
  }
  velaAbertaId = id;
  movimentosAbertos = [];
  avisoEstoque = "";
  notaEstoque = "";
  rascunhoQuantidade = "";
  rascunhoObs = "";
  rascunhoAjuste = null;
  rascunhoMotivo = "";
  rascunhoSaidaQtd = "";
  rascunhoSaidaMotivo = "";
  rascunhoSaidaPara = "";
  rascunhoSaidaObs = "";
  historicoEstoqueCarregando = true;
  sincronizarSobreposto();
  pintarRegiaoEstoque();
  const fechar = document.querySelector("[data-fechar-vela]");
  if (fechar) fechar.focus();
  const resposta = await listarMovimentos(config, sessao.access_token, id, fetch);
  if (velaAbertaId !== id) return;
  historicoEstoqueCarregando = false;
  if (resposta.ok) movimentosAbertos = resposta.linhas;
  else {
    avisoEstoque = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(resposta.status, resposta.body, "do histórico");
  }
  pintarRegiaoEstoque();
}

function fecharCliente() {
  clienteAbertoChave = "";
  pedidoAbertoId = "";
  historicoAberto = [];
  avisoPedido = "";
  confirmacao = null;
  notasRascunho = "";
  fecharCpf();
  sincronizarSobreposto();
  pintarRegiaoClientes();
}

function abrirCliente(chave) {
  if (!chave) return;
  if (clienteAbertoChave === chave && !pedidoAbertoId) {
    fecharCliente();
    return;
  }
  clienteAbertoChave = chave;
  pedidoAbertoId = "";
  historicoAberto = [];
  avisoPedido = "";
  confirmacao = null;
  sincronizarSobreposto();
  pintarRegiaoClientes();
  const fechar = document.querySelector("[data-fechar-cliente]");
  if (fechar) fechar.focus();
}

async function registrarEntrada(form) {
  const produtoId = form.getAttribute("data-produto");
  const quantidade = form.quantidade.value;
  const observacao = form.observacao.value;
  rascunhoQuantidade = quantidade;
  rascunhoObs = observacao;
  const erro = validarEntrada(quantidade) || validarMotivo(observacao);
  if (erro) {
    avisoEstoque = erro;
    notaEstoque = "";
    pintarRegiaoEstoque();
    return;
  }
  estoqueSalvando = true;
  avisoEstoque = "";
  notaEstoque = "";
  pintarRegiaoEstoque();
  const resultado = await entradaProducao(
    config,
    sessao.access_token,
    produtoId,
    Number(quantidade),
    observacao.trim(),
    fetch,
  );
  estoqueSalvando = false;
  if (!resultado.ok) {
    avisoEstoque = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível registrar a entrada.");
    pintarRegiaoEstoque();
    return;
  }
  rascunhoQuantidade = "";
  rascunhoObs = "";
  notaEstoque = "Entrada registrada.";
  dispararAvisos(config, sessao.access_token, fetch);
  await carregarEstoque();
  if (velaAbertaId === produtoId) {
    historicoEstoqueCarregando = true;
    pintarRegiaoEstoque();
    const movs = await listarMovimentos(config, sessao.access_token, produtoId, fetch);
    historicoEstoqueCarregando = false;
    if (movs.ok) movimentosAbertos = movs.linhas;
    pintarRegiaoEstoque();
  }
}

async function enviarAjuste(form) {
  const produtoId = form.getAttribute("data-produto");
  const disponivel = form.disponivel.value;
  const motivo = form.motivo.value;
  rascunhoAjuste = disponivel;
  rascunhoMotivo = motivo;
  const erro = validarAjuste(disponivel) || validarMotivo(motivo);
  if (erro) {
    avisoEstoque = erro;
    notaEstoque = "";
    pintarRegiaoEstoque();
    return;
  }
  estoqueSalvando = true;
  avisoEstoque = "";
  notaEstoque = "";
  pintarRegiaoEstoque();
  const resultado = await ajusteEstoque(
    config,
    sessao.access_token,
    produtoId,
    Number(disponivel),
    motivo.trim(),
    fetch,
  );
  estoqueSalvando = false;
  if (!resultado.ok) {
    avisoEstoque = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível ajustar o estoque.");
    pintarRegiaoEstoque();
    return;
  }
  rascunhoAjuste = null;
  rascunhoMotivo = "";
  notaEstoque = resultado.body && resultado.body.ja ? "O disponível já estava nesse número." : "Ajuste registrado.";
  if (!(resultado.body && resultado.body.ja)) dispararAvisos(config, sessao.access_token, fetch);
  await carregarEstoque();
  if (velaAbertaId === produtoId) {
    const movs = await listarMovimentos(config, sessao.access_token, produtoId, fetch);
    if (movs.ok) movimentosAbertos = movs.linhas;
    pintarRegiaoEstoque();
  }
}

async function registrarSaidaForm(form) {
  if (estoqueSalvando) return;
  const produtoId = form.getAttribute("data-produto");
  const quantidade = form.quantidade.value;
  const motivo = form.motivo.value;
  const destinatario = form.destinatario.value;
  const observacao = form.observacao.value;
  rascunhoSaidaQtd = quantidade;
  rascunhoSaidaMotivo = motivo;
  rascunhoSaidaPara = destinatario;
  rascunhoSaidaObs = observacao;
  const erro = validarSaida(quantidade, motivo, destinatario, observacao);
  if (erro) {
    avisoEstoque = erro;
    notaEstoque = "";
    pintarRegiaoEstoque();
    return;
  }
  estoqueSalvando = true;
  avisoEstoque = "";
  notaEstoque = "";
  pintarRegiaoEstoque();
  const resultado = await registrarSaida(
    config,
    sessao.access_token,
    produtoId,
    Number(quantidade),
    motivo,
    destinatario.trim(),
    observacao.trim(),
    fetch,
  );
  estoqueSalvando = false;
  if (!resultado.ok) {
    avisoEstoque = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível registrar a saída.");
    pintarRegiaoEstoque();
    return;
  }
  rascunhoSaidaQtd = "";
  rascunhoSaidaMotivo = "";
  rascunhoSaidaPara = "";
  rascunhoSaidaObs = "";
  notaEstoque = "Saída registrada.";
  dispararAvisos(config, sessao.access_token, fetch);
  await carregarEstoque();
  if (velaAbertaId === produtoId) {
    historicoEstoqueCarregando = true;
    pintarRegiaoEstoque();
    const movs = await listarMovimentos(config, sessao.access_token, produtoId, fetch);
    historicoEstoqueCarregando = false;
    if (movs.ok) movimentosAbertos = movs.linhas;
    pintarRegiaoEstoque();
  }
}

function estadoMovimentos() {
  return {
    tipo: movimentosTipo,
    mensagem: movimentosMensagem,
    linhas: movimentosLinhas,
    velas: movimentosVelas,
    filtroTipo: movimentosFiltroTipo,
    filtroVela: movimentosFiltroVela,
    limite: movimentosLimite,
    temMais: movimentosTemMais,
  };
}

function pintarRegiaoMovimentos() {
  const regiao = document.getElementById("regiao-movimentos");
  if (!regiao) return;
  const ativo = document.activeElement;
  const idAtivo = ativo && ativo.id ? ativo.id : "";
  regiao.replaceChildren(mioloMovimentos(estadoMovimentos()));
  if (idAtivo) {
    const novo = document.getElementById(idAtivo);
    if (novo) novo.focus();
  }
}

async function carregarMovimentos() {
  const id = ++cargaMovimentos;
  movimentosTipo = "carregando";
  movimentosMensagem = "";
  pintarRegiaoMovimentos();
  const filtro = {
    tipo: movimentosFiltroTipo,
    produtoId: movimentosFiltroVela,
    limite: movimentosLimite,
  };
  let produtos = await listarProdutos(config, sessao.access_token, fetch);
  let movs = await listarMovimentosGerais(config, sessao.access_token, filtro, fetch);
  if (id !== cargaMovimentos || caminhoAgora() !== "/movimentos") return;
  const algum401 = [produtos, movs].find((item) => item.status === 401 && !(item.body && item.body.code === "42501"));
  if (algum401) {
    const seguiu = await renovarSePreciso(algum401);
    if (seguiu === "saiu" || id !== cargaMovimentos || caminhoAgora() !== "/movimentos") return;
    if (seguiu === "renovou") {
      produtos = await listarProdutos(config, sessao.access_token, fetch);
      movs = await listarMovimentosGerais(config, sessao.access_token, filtro, fetch);
      if (id !== cargaMovimentos || caminhoAgora() !== "/movimentos") return;
    }
  }
  if (produtos.ok) {
    movimentosVelas = produtos.linhas
      .filter((item) => item && item.id)
      .map((item) => ({ id: item.id, nome: item.nome || item.id }));
  }
  if (!movs.ok) {
    movimentosTipo = "erro";
    movimentosMensagem = movs.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeMovimentos(movs.status, movs.body);
    movimentosLinhas = [];
    movimentosTemMais = false;
    pintarRegiaoMovimentos();
    const alerta = document.querySelector("#regiao-movimentos [role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  movimentosLinhas = movs.linhas;
  movimentosTemMais = movs.temMais;
  movimentosTipo = "pronto";
  pintarRegiaoMovimentos();
}

function aplicarPeriodo(form) {
  const dados = new FormData(form);
  const de = String(dados.get("de") || "");
  const ate = String(dados.get("ate") || "");
  const erro = validarPeriodo(de, ate);
  if (erro) {
    avisoPeriodo = erro;
    pintarRegiaoInicio();
    return;
  }
  graficoPersonalizado = true;
  graficoDe = de;
  graficoAte = ate;
  graficoDia = "";
  avisoPeriodo = "";
  pintarRegiaoInicio();
}

function moverMes(delta) {
  if (graficoPersonalizado) return;
  garantirMesGrafico();
  if (delta > 0 && !podeAvancarMes(graficoAno, graficoMes, new Date())) return;
  const proximo = deslocarMes(graficoAno, graficoMes, delta);
  graficoAno = proximo.ano;
  graficoMes = proximo.mes;
  graficoDia = "";
  avisoPeriodo = "";
  pintarRegiaoInicio();
}

function voltarEsteMes() {
  const atual = mesAtualSp(new Date());
  graficoAno = atual.ano;
  graficoMes = atual.mes;
  graficoPersonalizado = false;
  graficoDe = "";
  graficoAte = "";
  graficoDia = "";
  avisoPeriodo = "";
  pintarRegiaoInicio();
}

function pintar() {
  const caminho = caminhoAgora();
  const mudou = caminho !== caminhoAtual;
  caminhoAtual = caminho;
  document.title = ROTAS[caminho] ? tituloDaRota(caminho) : "Página não encontrada — Foveō Ateliê";

  if (!ROTAS[caminho]) {
    app.replaceChildren(telaSumida());
    if (mudou) focarTitulo();
    return;
  }

  if (!sessao) {
    const mensagem = avisoEntrada;
    avisoEntrada = "";
    app.replaceChildren(telaEntrar(mensagem));
    const alerta = document.querySelector("[role=alert]");
    if (alerta) alerta.focus();
    else if (mudou) {
      const email = document.getElementById("email");
      if (email) email.focus();
    }
    return;
  }

  if (caminho === "/entrar") {
    ir("/", { substituir: true });
    return;
  }

  if (caminho === "/pedidos") {
    filtros.mostrarTestes = lerMostrarTestes(localStorage);
    const regiao = document.getElementById("regiao-pedidos");
    if (!regiao || mudou) {
      limparSobrepostos();
      pintarConteudo(paginaPedidos({ tipo: "carregando" }), true);
      carregarPedidos();
    }
    return;
  }

  if (caminho === "/") {
    const regiao = document.getElementById("regiao-inicio");
    if (!regiao || mudou) {
      limparSobrepostos();
      inicioTipo = "carregando";
      inicioErroEstoque = "";
      pintarConteudo(paginaInicio(estadoInicio()), true);
      carregarInicio();
    }
    return;
  }

  if (caminho === "/estoque") {
    const regiao = document.getElementById("regiao-estoque");
    if (!regiao || mudou) {
      limparSobrepostos();
      estoqueTipo = "carregando";
      pintarConteudo(paginaEstoque(estadoEstoque()), true);
      carregarEstoque();
    }
    return;
  }

  if (caminho === "/movimentos") {
    const regiao = document.getElementById("regiao-movimentos");
    if (!regiao || mudou) {
      limparSobrepostos();
      movimentosTipo = "carregando";
      movimentosMensagem = "";
      pintarConteudo(paginaMovimentos(estadoMovimentos()), true);
      carregarMovimentos();
    }
    return;
  }

  if (caminho === "/embalar") {
    filtros.mostrarTestes = lerMostrarTestes(localStorage);
    const regiao = document.getElementById("regiao-embalar");
    if (!regiao || mudou) {
      limparSobrepostos();
      embalarTipo = "carregando";
      embalarAviso = "";
      embalarNota = "";
      embalarSalvandoId = "";
      pintarConteudo(paginaEmbalar(estadoEmbalar()), true);
      carregarEmbalar();
    }
    return;
  }

  if (caminho === "/clientes") {
    const regiao = document.getElementById("regiao-clientes");
    if (!regiao || mudou) {
      limparSobrepostos();
      clientesTipo = "carregando";
      pintarConteudo(paginaClientes(estadoClientes()), true);
      carregarClientes();
    }
    return;
  }

  if (caminho === "/avisos") {
    const regiao = document.getElementById("regiao-avisos");
    if (!regiao || mudou) {
      limparSobrepostos();
      avisosTipo = "carregando";
      avisoAvisos = "";
      pintarConteudo(paginaAvisos(estadoAvisos()), true);
      carregarAvisos();
    }
    return;
  }

  if (caminho === "/cupons") {
    const regiao = document.getElementById("regiao-cupons");
    if (!regiao || mudou) {
      limparSobrepostos();
      cuponsTipo = "carregando";
      avisoCupom = "";
      avisoCuponsLista = "";
      cupomNovo = false;
      cupomAbertoId = "";
      pintarConteudo(paginaCupons(estadoCupons()), true);
      carregarCupons();
    }
    return;
  }

  if (caminho === "/respostas") {
    const regiao = document.getElementById("regiao-respostas");
    if (!regiao || mudou) {
      limparSobrepostos();
      respostasMostrarTestes = lerMostrarTestesRespostas(localStorage);
      respostasTipo = "carregando";
      respostasAviso = "";
      respostasConfirmacao = null;
      pintarConteudo(paginaRespostas(estadoRespostas()), true);
      carregarRespostas();
    }
  }
}

async function carregarPedidos() {
  const id = ++cargaPedidos;
  if (controladorPedidos) controladorPedidos.abort();
  controladorPedidos = new AbortController();
  const sinal = controladorPedidos.signal;

  let resposta = await listarPedidos(config, sessao.access_token, fetch, sinal);
  if (id !== cargaPedidos || caminhoAgora() !== "/pedidos") return;

  const codigo = resposta.body && resposta.body.code;
  if (!resposta.ok && !resposta.abortado && !resposta.rede && resposta.status === 401 && codigo !== "42501") {
    const renovada = await renovar(config, sessao, fetch, Date.now());
    if (id !== cargaPedidos || caminhoAgora() !== "/pedidos") return;
    if (!renovada.ok) {
      sessao = null;
      limparSessao(localStorage);
      lembrarDepois("/pedidos");
      avisoEntrada = "A sessão expirou. Entre de novo.";
      ir("/entrar", { substituir: true });
      return;
    }
    sessao = renovada.sessao;
    gravarSessao(localStorage, sessao);
    resposta = await listarPedidos(config, sessao.access_token, fetch, sinal);
    if (id !== cargaPedidos || caminhoAgora() !== "/pedidos") return;
  }

  const regiao = document.getElementById("regiao-pedidos");
  if (!regiao) return;
  if (resposta.abortado) return;
  if (!resposta.ok) {
    const mensagem = resposta.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDePedidos(resposta.status, resposta.body);
    regiao.replaceChildren(mioloPedidos({ tipo: "erro", mensagem }));
    const alerta = regiao.querySelector("[role=alert]");
    if (alerta) alerta.focus();
    return;
  }
  pedidosBrutos = resposta.linhas;
  if (pedidoAbertoId && !pedidosBrutos.some((p) => p.id === pedidoAbertoId)) {
    fecharDetalhe();
  }
  pintarRegiao();
}

function mensagemFormulario(email, senha) {
  if (!email && !senha) return "Preencha o e-mail e a senha.";
  if (!email) return "Preencha o e-mail.";
  if (!senha) return "Preencha a senha.";
  if (!email.includes("@") || email.startsWith("@") || email.endsWith("@")) {
    return "Esse e-mail não parece válido.";
  }
  return "";
}

async function enviarEntrada(form) {
  const botao = form.querySelector("[type=submit]");
  const email = form.email.value.trim();
  const senha = form.senha.value;
  const local = mensagemFormulario(email, senha);
  if (local) {
    mostrarAlerta(form, local);
    return;
  }
  botao.disabled = true;
  botao.textContent = "Entrando…";
  const resultado = await entrar(config, email, senha, fetch, Date.now());
  if (!resultado.ok) {
    botao.disabled = false;
    botao.textContent = "Entrar";
    mostrarAlerta(form, resultado.mensagem);
    return;
  }
  sessao = resultado.sessao;
  gravarSessao(localStorage, sessao);
  ir(consumirDepois(), { substituir: true });
}

function mostrarAlerta(form, mensagem) {
  let alerta = form.querySelector(".alerta");
  if (!alerta) {
    alerta = el("p", { class: "alerta", role: "alert", tabindex: "-1" });
    form.querySelector("[type=submit]").before(alerta);
  }
  alerta.textContent = mensagem;
  alerta.focus();
}

function lerFiltrosDoForm(form) {
  const dados = new FormData(form);
  filtros = {
    ...filtros,
    status: String(dados.get("status") || ""),
    de: String(dados.get("de") || ""),
    ate: String(dados.get("ate") || ""),
    entrega: String(dados.get("entrega") || "todos"),
    busca: String(dados.get("busca") || ""),
  };
  pintarRegiao();
}

function idsDoUi() {
  if (!etiquetasUi) return null;
  if (etiquetasUi.pedidoId) return [etiquetasUi.pedidoId];
  return null;
}

function tituloEtiquetasLote(pedidoId, corpo) {
  if (pedidoId) return "Etiqueta do pedido";
  const dia = corpo && typeof corpo.quarta_lote_fmt === "string" ? corpo.quarta_lote_fmt.trim() : "";
  return dia ? "Etiquetas da quarta, " + dia : "Etiquetas da quarta";
}

async function abrirResumoEtiquetas(pedidoId) {
  etiquetasUi = {
    fase: "carregando",
    pedidoId: pedidoId || "",
    titulo: tituloEtiquetasLote(pedidoId, null),
  };
  pintarRegiao();
  const corpo = { acao: "resumo" };
  if (pedidoId) corpo.pedido_ids = [pedidoId];
  const resposta = await comSessaoRenovada((token) => chamarEtiquetas(config, token, corpo, fetch));
  if (!resposta.ok) {
    etiquetasUi = {
      fase: "erro",
      pedidoId: pedidoId || "",
      titulo: tituloEtiquetasLote(pedidoId, null),
      mensagem: resposta.rede
        ? "Não consegui falar com o servidor. Tente de novo."
        : mensagemDeResposta(resposta, "Não consegui montar o resumo."),
    };
    pintarRegiao();
    return;
  }
  etiquetasUi = {
    fase: "resumo",
    pedidoId: pedidoId || "",
    titulo: tituloEtiquetasLote(pedidoId, resposta.body),
    resumo: resposta.body,
  };
  pintarRegiao();
  const titulo = document.getElementById("etiquetas-titulo");
  if (titulo) titulo.focus();
}

async function comprarEtiquetas() {
  if (!etiquetasUi || etiquetasUi.fase !== "resumo") return;
  const pedidoId = etiquetasUi.pedidoId;
  const titulo = etiquetasUi.titulo;
  const resumo = etiquetasUi.resumo || {};
  const ids = [
    ...(Array.isArray(resumo.pedidos) ? resumo.pedidos : []),
    ...(Array.isArray(resumo.ja_pagas) ? resumo.ja_pagas : []),
  ].map((item) => item && item.id).filter(Boolean);
  if (!ids.length) return;
  etiquetasUi = { fase: "comprando", pedidoId, titulo };
  pintarRegiao();
  const corpo = { acao: "comprar", pedido_ids: ids };
  const resposta = await comSessaoRenovada((token) => chamarEtiquetas(config, token, corpo, fetch));
  if (!resposta.ok) {
    etiquetasUi = {
      fase: "erro",
      pedidoId,
      titulo,
      mensagem: resposta.rede
        ? "Não consegui falar com o servidor. Abra o pedido e confira antes de comprar de novo."
        : mensagemDeResposta(resposta, "Não comprei as etiquetas."),
      falhas: linhasFalhasEtiquetas(resposta.body),
    };
    pintarRegiao();
    return;
  }
  etiquetasUi = {
    fase: "pronto",
    pedidoId,
    titulo,
    mensagem: resposta.body && resposta.body.mensagem ? resposta.body.mensagem : "Etiquetas geradas.",
    falhas: linhasFalhasEtiquetas(resposta.body),
    pedidoIds: (resposta.body && resposta.body.geradas || []).map((item) => item.id).filter(Boolean),
  };
  await carregarPedidos();
  if (pedidoId) {
    const hist = await listarHistorico(config, sessao.access_token, pedidoId, fetch);
    if (hist.ok) historicoAberto = hist.linhas;
    pintarRegiao();
  }
}

async function conferirEtiqueta(pedidoId) {
  if (!pedidoId) return;
  avisoPedido = "Conferindo a etiqueta no Melhor Envio.";
  pintarRegiao();
  const resposta = await comSessaoRenovada((token) => chamarEtiquetas(config, token, {
    acao: "reconciliar",
    pedido_ids: [pedidoId],
  }, fetch));
  avisoPedido = resposta.rede
    ? "Não consegui falar com o servidor. A etiqueta continua como está."
    : mensagemDeResposta(resposta, "Não conferi a etiqueta.");
  await carregarPedidos();
  const hist = await listarHistorico(config, sessao.access_token, pedidoId, fetch);
  if (hist.ok) historicoAberto = hist.linhas;
  pintarRegiao();
}

async function imprimirEtiquetas(formato, pedidoId) {
  const titulo = etiquetasUi && etiquetasUi.titulo ? etiquetasUi.titulo : "Imprimir etiquetas";
  const ids = pedidoId ? [pedidoId] : etiquetasUi && etiquetasUi.pedidoIds && etiquetasUi.pedidoIds.length
    ? etiquetasUi.pedidoIds
    : etiquetasUi && etiquetasUi.pedidoId
    ? [etiquetasUi.pedidoId]
    : null;
  etiquetasUi = { fase: "imprimindo", titulo, pedidoId: pedidoId || (etiquetasUi && etiquetasUi.pedidoId) || "" };
  pintarRegiao();
  const corpo = { acao: "imprimir", formato };
  if (ids) corpo.pedido_ids = ids;
  const resposta = await comSessaoRenovada((token) => chamarEtiquetas(config, token, corpo, fetch));
  if (!resposta.ok || !resposta.body || !resposta.body.url) {
    etiquetasUi = {
      fase: "erro",
      titulo,
      mensagem: resposta.rede
        ? "Não consegui falar com o servidor."
        : mensagemDeResposta(resposta, "Não consegui o PDF."),
    };
    pintarRegiao();
    return;
  }
  window.open(resposta.body.url, "_blank", "noopener");
  etiquetasUi = {
    fase: "pronto",
    titulo,
    mensagem: resposta.body.mensagem || "PDF pronto.",
    pedidoIds: ids || undefined,
    pedidoId: pedidoId || "",
  };
  pintarRegiao();
}


function fecharVendaManual() {
  vendaUi = null;
  vendaVelas = [];
  vendaErros = {};
  vendaAviso = "";
  vendaSalvando = false;
}

async function abrirVendaManual() {
  if (vendaSalvando) return;
  fecharDetalhe();
  etiquetasUi = null;
  vendaErros = {};
  vendaAviso = "";
  vendaSalvando = false;
  vendaVelas = [];
  vendaUi = rascunhoVendaVazio([], new Date(), gerarChaveVenda());
  pintarRegiao();
  const titulo = document.getElementById("venda-titulo");
  if (titulo) titulo.focus();
  await carregarVelasVenda();
}

async function carregarVelasVenda() {
  if (!vendaUi) return;
  let produtos = await listarProdutos(config, sessao.access_token, fetch);
  let linhas = await listarLinhasEstoque(config, sessao.access_token, fetch);
  if (!vendaUi) return;
  if ([produtos, linhas].some((item) => item.status === 401 && !(item.body && item.body.code === "42501"))) {
    const seguiu = await renovarSePreciso(produtos.status === 401 ? produtos : linhas);
    if (seguiu === "saiu" || !vendaUi) return;
    if (seguiu === "renovou") {
      produtos = await listarProdutos(config, sessao.access_token, fetch);
      linhas = await listarLinhasEstoque(config, sessao.access_token, fetch);
      if (!vendaUi) return;
    }
  }
  if (!produtos.ok || !linhas.ok) {
    const falha = !produtos.ok ? produtos : linhas;
    vendaAviso = falha.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeLeitura(falha.status, falha.body, "do estoque");
    pintarRegiao();
    return;
  }
  const juntas = juntarEstoque(produtos.linhas, linhas.linhas).filter((vela) => vela.ativo !== false);
  vendaVelas = juntas;
  const quantidades = {};
  for (const vela of juntas) {
    quantidades[vela.id] = (vendaUi.quantidades && vendaUi.quantidades[vela.id]) || "";
  }
  vendaUi = { ...vendaUi, quantidades };
  if (!vendaUi.totalEditado) {
    const sugerido = precoSugeridoCentavos(totalVelasRascunho(quantidades));
    vendaUi = { ...vendaUi, total: sugerido ? reaisParaCampo(sugerido) : "" };
  }
  pintarRegiao();
}

function lerCamposVendaDoForm(form) {
  if (!vendaUi || !(form instanceof HTMLFormElement)) return;
  const quantidades = { ...vendaUi.quantidades };
  for (const vela of vendaVelas) {
    const campo = form.querySelector('[data-venda-qtd="' + vela.id + '"]');
    if (campo) quantidades[vela.id] = campo.value;
  }
  const nome = form.elements.nome ? form.elements.nome.value : vendaUi.nome;
  const telefone = form.elements.telefone ? form.elements.telefone.value : vendaUi.telefone;
  const email = form.elements.email ? form.elements.email.value : vendaUi.email;
  const total = form.elements.total ? form.elements.total.value : vendaUi.total;
  const forma = form.elements.forma ? form.elements.forma.value : vendaUi.forma;
  const entrega = form.elements.entrega ? form.elements.entrega.value : vendaUi.entrega;
  const data = form.elements.data ? form.elements.data.value : vendaUi.data;
  const observacoes = form.elements.observacoes ? form.elements.observacoes.value : vendaUi.observacoes;
  return {
    ...vendaUi,
    quantidades,
    nome,
    telefone,
    email,
    total,
    forma,
    entrega,
    data,
    observacoes,
  };
}

function atualizarSugestaoTotal(rascunho) {
  if (rascunho.totalEditado) return rascunho;
  const sugerido = precoSugeridoCentavos(totalVelasRascunho(rascunho.quantidades));
  return { ...rascunho, total: sugerido ? reaisParaCampo(sugerido) : "" };
}

async function enviarVendaManual(form) {
  if (!vendaUi || vendaSalvando) return;
  const rascunho = lerCamposVendaDoForm(form);
  vendaUi = rascunho;
  const validado = validarVendaManual(rascunho, vendaVelas, new Date());
  if (!validado.ok) {
    vendaErros = validado.erros;
    vendaAviso = "";
    pintarRegiao();
    const primeiro = document.querySelector("#form-venda-manual [aria-invalid=true], #form-venda-manual .alerta");
    if (primeiro && primeiro.focus) primeiro.focus();
    return;
  }
  vendaErros = {};
  vendaAviso = "";
  vendaSalvando = true;
  pintarRegiao();
  let resultado = await registrarVendaManual(config, sessao.access_token, validado.corpo, fetch);
  if (!resultado.ok && resultado.status === 401 && !(resultado.body && resultado.body.code === "42501")) {
    const seguiu = await renovarSePreciso(resultado);
    if (seguiu === "saiu") return;
    if (seguiu === "renovou") {
      resultado = await registrarVendaManual(config, sessao.access_token, validado.corpo, fetch);
    }
  }
  vendaSalvando = false;
  if (!resultado.ok) {
    vendaAviso = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível registrar a venda.");
    pintarRegiao();
    return;
  }
  const nota = mensagemVendaRegistrada(resultado.body);
  fecharVendaManual();
  await carregarPedidos();
  if (resultado.body && resultado.body.id) {
    await abrirPedido(resultado.body.id);
  }
  avisoPedido = nota;
  pintarRegiao();
}

async function pedirMudancaStatus(pedidoId, novoStatus) {
  const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
  if (!pedido || !novoStatus || novoStatus === pedido.status) {
    pintarRegiao();
    return;
  }

  if (novoStatus === "reembolsado") {
    confirmacao = {
      tipo: "reembolsar",
      pedidoId,
      texto: mensagemReembolsar(pedido),
      simLabel: "Devolver",
      status: novoStatus,
    };
    pintarRegiao();
    return;
  }

  if (novoStatus === "cancelado") {
    confirmacao = {
      tipo: "cancelar",
      pedidoId,
      texto: mensagemCancelar(pedido),
      simLabel: "Cancelar pedido",
      status: novoStatus,
    };
    pintarRegiao();
    return;
  }

  await aplicarStatus(pedidoId, novoStatus);
}

async function aplicarStatus(pedidoId, novoStatus) {
  avisoPedido = "";
  const resultado = await alterarStatusPedido(config, sessao.access_token, pedidoId, novoStatus, fetch);
  if (!resultado.ok) {
    avisoPedido = mensagemDeAcao(resultado.body, "Não foi possível mudar o status.");
    confirmacao = null;
    pintarRegiao();
    return;
  }
  const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
  if (pedido) pedido.status = novoStatus;
  confirmacao = null;
  const hist = await listarHistorico(config, sessao.access_token, pedidoId, fetch);
  if (hist.ok) historicoAberto = hist.linhas;
  pintarRegiao();
  const eventoEmail = novoStatus === "enviado"
    ? "enviado"
    : novoStatus === "entregue"
    ? "entregue"
    : novoStatus === "pronto_retirada"
    ? "pronto_retirada"
    : "";
  if (eventoEmail && resultado.body && resultado.body.ja !== true && pedidoNotificaCliente(pedido)) {
    const aviso = await notificarCliente(config, sessao.access_token, pedidoId, eventoEmail, fetch);
    if (!aviso.ok && !aviso.rede) {
      avisoPedido = mensagemDeAcao(aviso.body, "O status mudou, mas o e-mail não saiu.");
      pintarRegiao();
    }
  }
}

async function aplicarReembolso(pedidoId) {
  avisoPedido = "";
  confirmacao = null;
  pintarRegiao();
  const resultado = await reembolsarPedido(config, sessao.access_token, pedidoId, fetch);
  if (resultado.ja_reembolsado) {
    confirmacao = {
      tipo: "sincronizar_reembolso",
      pedidoId,
      texto: mensagemJaReembolsado(),
      simLabel: "Confirmar",
      naoLabel: "Cancelar",
    };
    pintarRegiao();
    return;
  }
  if (!resultado.ok) {
    avisoPedido = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "O reembolso não foi concluído.");
    pintarRegiao();
    return;
  }
  const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
  if (pedido) pedido.status = "reembolsado";
  const hist = await listarHistorico(config, sessao.access_token, pedidoId, fetch);
  if (hist.ok) historicoAberto = hist.linhas;
  pintarRegiao();
}

async function sincronizarReembolso(pedidoId) {
  avisoPedido = "";
  confirmacao = null;
  pintarRegiao();
  const resultado = await confirmarReembolso(
    config,
    sessao.access_token,
    pedidoId,
    "mp_ja_reembolsado",
    fetch,
  );
  if (!resultado.ok) {
    avisoPedido = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeAcao(resultado.body, "Não foi possível marcar o pedido como reembolsado.");
    pintarRegiao();
    return;
  }
  const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
  if (pedido) pedido.status = "reembolsado";
  const hist = await listarHistorico(config, sessao.access_token, pedidoId, fetch);
  if (hist.ok) historicoAberto = hist.linhas;
  pintarRegiao();
}

async function aplicarApagar(pedidoId) {
  avisoPedido = "";
  const resultado = await apagarPedidoTeste(config, sessao.access_token, pedidoId, fetch);
  if (!resultado.ok) {
    avisoPedido = mensagemDeAcao(resultado.body, "Não foi possível apagar o pedido.");
    confirmacao = null;
    pintarRegiao();
    return;
  }
  pedidosBrutos = pedidosBrutos.filter((p) => p.id !== pedidoId);
  fecharDetalhe();
}

async function aplicarNotas(pedidoId) {
  const campo = document.getElementById("notas-pedido");
  const notas = campo ? campo.value : notasRascunho;
  notasRascunho = notas;
  avisoPedido = "";
  const resultado = await salvarNotasPedido(config, sessao.access_token, pedidoId, notas, fetch);
  if (!resultado.ok) {
    avisoPedido = mensagemDeAcao(resultado.body, "Não foi possível salvar as notas.");
    pintarRegiao();
    return;
  }
  const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
  if (pedido) pedido.notas_internas = notas;
  avisoPedido = "";
  pintarRegiao();
}

function fecharCpf() {
  cpfEditando = false;
  cpfRascunho = "";
  cpfErro = "";
}

function focarCpf(seletor) {
  const alvo = document.querySelector(seletor);
  if (alvo) alvo.focus();
}

function editarCpf() {
  cpfEditando = true;
  cpfRascunho = "";
  cpfErro = "";
  pintarRegiao();
  focarCpf("#cpf-pedido");
}

function cancelarCpf() {
  fecharCpf();
  pintarRegiao();
  focarCpf("[data-editar-cpf]");
}

async function aplicarCpf(form) {
  const pedidoId = form.getAttribute("data-pedido-id");
  cpfRascunho = form.cpf.value;
  const validado = validarCpf(cpfRascunho);
  if (!validado.ok) {
    cpfErro = validado.mensagem;
    pintarRegiao();
    focarCpf("#cpf-pedido");
    return;
  }
  const botao = form.querySelector("[type=submit]");
  if (botao) {
    botao.disabled = true;
    botao.textContent = "Salvando…";
  }
  const resultado = await comSessaoRenovada((token) =>
    salvarCpfPedido(config, token, pedidoId, validado.cpf, fetch)
  );
  if (pedidoAbertoId !== pedidoId) return;
  if (!resultado.ok) {
    cpfErro = resultado.rede
      ? "Não consegui falar com o servidor. Tente de novo."
      : mensagemDeResposta(resultado, "Não foi possível salvar o CPF.");
    pintarRegiao();
    focarCpf("#cpf-pedido");
    return;
  }
  const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
  if (pedido) pedido.cliente_cpf = validado.cpf;
  fecharCpf();
  pintarRegiao();
  focarCpf("[data-editar-cpf]");
}

app.addEventListener("pointerover", (event) => {
  const diaEl = event.target.closest(".grafico-dia[data-dia]");
  if (!diaEl || !app.contains(diaEl) || !diaEl.hasAttribute("data-bruto")) return;
  if (event.pointerType && event.pointerType !== "mouse") return;
  mostrarDicaGrafico(diaEl);
});

app.addEventListener("pointerout", (event) => {
  const diaEl = event.target.closest(".grafico-dia[data-dia]");
  if (!diaEl || !diaEl.hasAttribute("data-bruto")) return;
  if (event.pointerType && event.pointerType !== "mouse") return;
  const related = event.relatedTarget;
  if (related && diaEl.contains(related)) return;
  if (graficoDia && diaEl.getAttribute("data-dia") === graficoDia) {
    mostrarDicaGrafico(diaEl);
    return;
  }
  const dica = document.querySelector(".grafico-dica");
  if (dica && dica.dataset.dia === diaEl.getAttribute("data-dia")) fecharDicaGrafico();
});

app.addEventListener("focusin", (event) => {
  const diaEl = event.target.closest(".grafico-dia[data-dia]");
  if (!diaEl || !app.contains(diaEl) || !diaEl.hasAttribute("data-bruto")) return;
  mostrarDicaGrafico(diaEl);
});

app.addEventListener("focusout", (event) => {
  const diaEl = event.target.closest(".grafico-dia[data-dia]");
  if (!diaEl || !diaEl.hasAttribute("data-bruto")) return;
  const related = event.relatedTarget;
  if (related && related.closest && related.closest(".grafico-dia[data-dia]")) return;
  if (graficoDia && diaEl.getAttribute("data-dia") === graficoDia) return;
  const dica = document.querySelector(".grafico-dica");
  if (dica && dica.dataset.dia === diaEl.getAttribute("data-dia")) fecharDicaGrafico();
});

app.addEventListener("pointerdown", (event) => {
  const dica = document.querySelector(".grafico-dica.aberta");
  if (!dica || dica.hidden) return;
  if (event.target.closest(".grafico-dia[data-dia]")) return;
  fecharDicaGrafico();
});

app.addEventListener("click", (event) => {
  const sairBotao = event.target.closest("[data-sair]");
  if (sairBotao) {
    event.preventDefault();
    encerrar();
    return;
  }
  const resolver = event.target.closest("[data-resolver-aviso]");
  if (resolver) {
    event.preventDefault();
    const id = resolver.getAttribute("data-resolver-aviso");
    const resolvido = resolver.getAttribute("data-resolvido") === "true";
    alternarAviso(id, resolvido);
    return;
  }
  const maisMovimentos = event.target.closest("[data-movimentos-mais]");
  if (maisMovimentos) {
    event.preventDefault();
    if (movimentosLimite >= TETO_MOVIMENTOS) return;
    movimentosLimite = Math.min(TETO_MOVIMENTOS, movimentosLimite + LIMITE_MOVIMENTOS);
    carregarMovimentos();
    return;
  }
  const recarregar = event.target.closest("[data-recarregar]");
  if (recarregar) {
    const qual = recarregar.getAttribute("data-recarregar");
    if (qual === "inicio") {
      inicioTipo = "carregando";
      pintarRegiaoInicio();
      carregarInicio();
      return;
    }
    if (qual === "estoque") {
      estoqueTipo = "carregando";
      pintarRegiaoEstoque();
      carregarEstoque();
      return;
    }
    if (qual === "movimentos") {
      carregarMovimentos();
      return;
    }
    if (qual === "embalar") {
      embalarTipo = "carregando";
      pintarRegiaoEmbalar();
      carregarEmbalar();
      return;
    }
    if (qual === "clientes") {
      clientesTipo = "carregando";
      pintarRegiaoClientes();
      carregarClientes();
      return;
    }
    if (qual === "avisos") {
      avisosTipo = "carregando";
      avisoAvisos = "";
      pintarRegiaoAvisos();
      carregarAvisos();
      return;
    }
    if (qual === "cupons") {
      cuponsTipo = "carregando";
      avisoCupom = "";
      avisoCuponsLista = "";
      pintarRegiaoCupons();
      carregarCupons();
      return;
    }
    if (qual === "respostas") {
      respostasTipo = "carregando";
      respostasAviso = "";
      pintarRegiaoRespostas();
      carregarRespostas();
      return;
    }
    const regiao = document.getElementById("regiao-pedidos");
    if (regiao) regiao.replaceChildren(mioloPedidos({ tipo: "carregando" }));
    carregarPedidos();
    return;
  }
  const mostrar = event.target.closest("[data-mostrar-senha]");
  if (mostrar) {
    const campo = document.getElementById("senha");
    const visivel = campo.getAttribute("type") === "text";
    campo.setAttribute("type", visivel ? "password" : "text");
    mostrar.textContent = visivel ? "Mostrar" : "Ocultar";
    mostrar.setAttribute("aria-pressed", visivel ? "false" : "true");
    return;
  }
  const toggleTestes = event.target.closest("[data-toggle-testes]");
  if (toggleTestes) {
    filtros.mostrarTestes = !filtros.mostrarTestes;
    gravarMostrarTestes(localStorage, filtros.mostrarTestes);
    pintarRegiao();
    return;
  }
  const toggleTestesRespostas = event.target.closest("[data-toggle-testes-respostas]");
  if (toggleTestesRespostas) {
    respostasMostrarTestes = !respostasMostrarTestes;
    gravarMostrarTestesRespostas(localStorage, respostasMostrarTestes);
    respostasIndice = 0;
    respostasConfirmacao = null;
    pintarRegiaoRespostas();
    return;
  }
  const abaRespostas = event.target.closest("[data-aba]");
  if (abaRespostas && caminhoAgora() === "/respostas") {
    escolherAbaRespostas(abaRespostas.getAttribute("data-aba"));
    return;
  }
  const modoRespostas = event.target.closest("[data-periodo-respostas]");
  if (modoRespostas) {
    const modo = modoRespostas.getAttribute("data-periodo-respostas");
    respostasModo = modo === "mes" || modo === "personalizado" ? modo : "tudo";
    respostasAvisoPeriodo = "";
    respostasIndice = 0;
    respostasConfirmacao = null;
    pintarRegiaoRespostas();
    return;
  }
  const passoResposta = event.target.closest("[data-passo-resposta]");
  if (passoResposta && !passoResposta.disabled) {
    respostasIndice += Number(passoResposta.getAttribute("data-passo-resposta")) || 0;
    respostasConfirmacao = null;
    respostasAviso = "";
    pintarRegiaoRespostas();
    return;
  }
  const indiceResposta = event.target.closest("[data-indice-resposta]");
  if (indiceResposta) {
    respostasIndice = Number(indiceResposta.getAttribute("data-indice-resposta")) || 0;
    respostasConfirmacao = null;
    respostasAviso = "";
    pintarRegiaoRespostas();
    return;
  }
  const marcarTeste = event.target.closest("[data-marcar-teste]");
  if (marcarTeste) {
    marcarTesteResposta(
      marcarTeste.getAttribute("data-marcar-teste"),
      marcarTeste.getAttribute("data-teste") === "1",
    );
    return;
  }
  const apagarRespostaBtn = event.target.closest("[data-apagar-resposta]");
  if (apagarRespostaBtn) {
    respostasConfirmacao = { id: apagarRespostaBtn.getAttribute("data-apagar-resposta") };
    respostasAviso = "";
    pintarRegiaoRespostas();
    const dialogo = document.getElementById("confirm-resposta");
    if (dialogo) dialogo.focus();
    return;
  }
  if (event.target.closest("[data-cancelar-resposta]")) {
    respostasConfirmacao = null;
    pintarRegiaoRespostas();
    return;
  }
  if (event.target.closest("[data-confirmar-resposta]")) {
    confirmarApagarResposta();
    return;
  }
  const fixarRail = event.target.closest("[data-rail-fixar]");
  if (fixarRail) {
    event.preventDefault();
    railEstado = proximoRail(railEstado);
    gravarRail(localStorage, railEstado);
    const cascaNode = document.querySelector(".casca");
    if (cascaNode) {
      cascaNode.classList.remove("rail-hover");
      aplicarClasseRail(cascaNode);
    }
    return;
  }
  const fecharEtiquetas = event.target.closest("[data-etiquetas-fechar]");
  if (fecharEtiquetas) {
    etiquetasUi = null;
    pintarRegiao();
    return;
  }
  const fundoEtiquetas = event.target.closest("[data-etiquetas-fundo]");
  if (fundoEtiquetas && event.target === fundoEtiquetas) {
    if (!etiquetasUi || etiquetasUi.fase === "comprando" || etiquetasUi.fase === "imprimindo") return;
    etiquetasUi = null;
    pintarRegiao();
    return;
  }
  const abrirVenda = event.target.closest("[data-venda-manual]");
  if (abrirVenda) {
    abrirVendaManual();
    return;
  }
  const fecharVenda = event.target.closest("[data-venda-fechar]");
  if (fecharVenda) {
    if (vendaSalvando) return;
    fecharVendaManual();
    pintarRegiao();
    return;
  }
  const fundoVenda = event.target.closest("[data-venda-fundo]");
  if (fundoVenda && event.target === fundoVenda) {
    if (vendaSalvando) return;
    fecharVendaManual();
    pintarRegiao();
    return;
  }
  const cancelarManual = event.target.closest("[data-cancelar-manual]");
  if (cancelarManual) {
    const pedidoId = cancelarManual.getAttribute("data-cancelar-manual");
    const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
    confirmacao = {
      tipo: "cancelar",
      pedidoId,
      texto: mensagemCancelar(pedido),
      simLabel: "Cancelar venda",
      status: "cancelado",
    };
    pintarRegiao();
    return;
  }
  const quarta = event.target.closest("[data-etiquetas-quarta]");
  if (quarta) {
    abrirResumoEtiquetas("");
    return;
  }
  const gerarUma = event.target.closest("[data-gerar-etiqueta]");
  if (gerarUma) {
    abrirResumoEtiquetas(gerarUma.getAttribute("data-gerar-etiqueta"));
    return;
  }
  const comprarBtn = event.target.closest("[data-etiquetas-comprar]");
  if (comprarBtn) {
    comprarEtiquetas();
    return;
  }
  const conferirBtn = event.target.closest("[data-conferir-etiqueta]");
  if (conferirBtn) {
    conferirEtiqueta(conferirBtn.getAttribute("data-conferir-etiqueta"));
    return;
  }
  const lote = event.target.closest("[data-imprimir-lote]");
  if (lote) {
    etiquetasUi = {
      fase: "formato",
      titulo: "Imprimir etiquetas",
      mensagem: "Escolha o papel. O lote sai num PDF só.",
    };
    pintarRegiao();
    return;
  }
  const formatoBtn = event.target.closest("[data-imprimir-formato]");
  if (formatoBtn) {
    imprimirEtiquetas(formatoBtn.getAttribute("data-imprimir-formato"), "");
    return;
  }
  const uma = event.target.closest("[data-imprimir-uma]");
  if (uma) {
    imprimirEtiquetas(uma.getAttribute("data-imprimir-uma"), uma.getAttribute("data-pedido-id"));
    return;
  }
  const fechar = event.target.closest("[data-fechar-detalhe]");
  if (fechar) {
    fecharDetalhe();
    return;
  }
  const fecharVelaBtn = event.target.closest("[data-fechar-vela]");
  if (fecharVelaBtn) {
    fecharVela();
    return;
  }
  const fecharClienteBtn = event.target.closest("[data-fechar-cliente]");
  if (fecharClienteBtn) {
    fecharCliente();
    return;
  }
  const novoCupom = event.target.closest("[data-novo-cupom]");
  if (novoCupom) {
    event.preventDefault();
    abrirNovoCupom();
    return;
  }
  const fecharCupomBtn = event.target.closest("[data-fechar-cupom]");
  if (fecharCupomBtn) {
    event.preventDefault();
    fecharCupom();
    return;
  }
  const cupomLinha = event.target.closest("[data-cupom]");
  if (cupomLinha && caminhoAgora() === "/cupons") {
    event.preventDefault();
    abrirCupom(cupomLinha.getAttribute("data-cupom"));
    return;
  }
  const fundo = event.target.closest("[data-fechar-fundo]");
  if (fundo && event.target === fundo) {
    const qual = fundo.getAttribute("data-fechar-fundo");
    if (qual === "vela") fecharVela();
    else if (qual === "cliente") fecharCliente();
    else if (qual === "cupom") fecharCupom();
    else fecharDetalhe();
    return;
  }
  const mesBtn = event.target.closest("[data-mes]");
  if (mesBtn && !mesBtn.disabled) {
    moverMes(Number(mesBtn.getAttribute("data-mes")));
    return;
  }
  const metricaBtn = event.target.closest("[data-metrica]");
  if (metricaBtn) {
    graficoMetrica = metricaBtn.getAttribute("data-metrica") || METRICA_REAIS;
    graficoDia = "";
    pintarRegiaoInicio();
    return;
  }
  const esteMes = event.target.closest("[data-este-mes]");
  if (esteMes) {
    voltarEsteMes();
    return;
  }
  const diaBtn = event.target.closest("[data-dia]");
  if (diaBtn) {
    const dia = diaBtn.getAttribute("data-dia");
    graficoDia = graficoDia === dia ? "" : dia;
    pintarRegiaoInicio();
    return;
  }
  const nao = event.target.closest("[data-confirmar-nao]");
  if (nao) {
    confirmacao = null;
    pintarRegiao();
    return;
  }
  const sim = event.target.closest("[data-confirmar-sim]");
  if (sim) {
    const tipo = sim.getAttribute("data-confirmar-sim");
    const pedidoId = confirmacao && confirmacao.pedidoId;
    if (!pedidoId) return;
    if (tipo === "cancelar") {
      aplicarStatus(pedidoId, "cancelado");
      return;
    }
    if (tipo === "reembolsar") {
      aplicarReembolso(pedidoId);
      return;
    }
    if (tipo === "sincronizar_reembolso") {
      sincronizarReembolso(pedidoId);
      return;
    }
    if (tipo === "apagar") {
      aplicarApagar(pedidoId);
      return;
    }
  }
  if (event.target.closest("[data-editar-cpf]")) {
    editarCpf();
    return;
  }
  if (event.target.closest("[data-cancelar-cpf]")) {
    cancelarCpf();
    return;
  }
  const salvarNotas = event.target.closest("[data-salvar-notas]");
  if (salvarNotas) {
    aplicarNotas(salvarNotas.getAttribute("data-salvar-notas"));
    return;
  }
  const apagar = event.target.closest("[data-apagar-teste]");
  if (apagar) {
    const pedidoId = apagar.getAttribute("data-apagar-teste");
    const pedido = pedidosBrutos.find((p) => p.id === pedidoId);
    confirmacao = {
      tipo: "apagar",
      pedidoId,
      texto: mensagemApagarTeste(pedido),
      simLabel: "Apagar",
    };
    pintarRegiao();
    return;
  }
  const wa = event.target.closest("a.wa, .detalhe a[href^='https://wa.me']");
  if (wa) {
    event.stopPropagation();
    return;
  }
  const abrirDoCliente = event.target.closest("[data-abrir-pedido]");
  if (abrirDoCliente) {
    event.preventDefault();
    abrirPedido(abrirDoCliente.getAttribute("data-abrir-pedido"));
    return;
  }
  const linha = event.target.closest("[data-pedido]");
  if (linha && !event.target.closest(".detalhe")) {
    event.preventDefault();
    abrirPedido(linha.getAttribute("data-pedido"));
    return;
  }
  const embalar = event.target.closest("[data-embalar]");
  if (embalar) {
    event.preventDefault();
    embalarPedido(embalar.getAttribute("data-embalar"));
    return;
  }
  const desembalar = event.target.closest("[data-desembalar]");
  if (desembalar) {
    event.preventDefault();
    desembalarPedido(desembalar.getAttribute("data-desembalar"));
    return;
  }
  const vela = event.target.closest("[data-vela]");
  if (vela && !event.target.closest(".detalhe") && !event.target.closest("a[href]")) {
    event.preventDefault();
    abrirVela(vela.getAttribute("data-vela"));
    return;
  }
  const cliente = event.target.closest("[data-cliente]");
  if (cliente && !event.target.closest(".detalhe")) {
    event.preventDefault();
    abrirCliente(cliente.getAttribute("data-cliente"));
    return;
  }
  const link = event.target.closest("a[href]");
  if (!link) return;
  const url = new URL(link.href, location.origin);
  if (url.origin !== location.origin) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const caminho = normalizarCaminho(url.pathname);
  if (!ROTAS[caminho]) return;
  if (caminho === caminhoAgora()) return;
  event.preventDefault();
  if (!sessao && caminho !== "/entrar") lembrarDepois(caminho);
  ir((sessao || caminho === "/entrar") ? caminho : "/entrar");
});

app.addEventListener("change", (event) => {
  if (event.target && event.target.id === "lista-respostas") {
    respostasIndice = Number(event.target.value) || 0;
    respostasConfirmacao = null;
    respostasAviso = "";
    pintarRegiaoRespostas();
    return;
  }
  const statusSel = event.target.closest("[data-status-pedido]");
  if (statusSel) {
    pedirMudancaStatus(statusSel.getAttribute("data-status-pedido"), statusSel.value);
    return;
  }
  const formVenda = event.target.closest("#form-venda-manual");
  if (formVenda && vendaUi) {
    if (event.target && event.target.id === "venda-forma") {
      vendaUi = { ...vendaUi, forma: event.target.value };
      return;
    }
    if (event.target && event.target.id === "venda-entrega") {
      vendaUi = { ...vendaUi, entrega: event.target.value };
      return;
    }
    if (event.target && event.target.id === "venda-data") {
      vendaUi = { ...vendaUi, data: event.target.value };
      return;
    }
  }
  const form = event.target.closest("#filtros-pedidos");
  if (form) lerFiltrosDoForm(form);
  const formMov = event.target.closest("#filtros-movimentos");
  if (formMov && (event.target.id === "mov-tipo" || event.target.id === "mov-vela")) {
    const tipo = formMov.tipo.value;
    const vela = formMov.vela.value;
    if (tipo === movimentosFiltroTipo && vela === movimentosFiltroVela) return;
    movimentosFiltroTipo = tipo;
    movimentosFiltroVela = vela;
    movimentosLimite = LIMITE_MOVIMENTOS;
    carregarMovimentos();
  }
});

app.addEventListener("input", (event) => {
  if (event.target && event.target.id === "notas-pedido") {
    notasRascunho = event.target.value;
    return;
  }
  if (event.target && event.target.id === "cpf-pedido") {
    cpfRascunho = event.target.value;
    return;
  }
  if (event.target && event.target.id === "entrada-quantidade") {
    rascunhoQuantidade = event.target.value;
    return;
  }
  if (event.target && event.target.id === "entrada-obs") {
    rascunhoObs = event.target.value;
    return;
  }
  if (event.target && event.target.id === "ajuste-disponivel") {
    rascunhoAjuste = event.target.value;
    return;
  }
  if (event.target && event.target.id === "ajuste-motivo") {
    rascunhoMotivo = event.target.value;
    return;
  }
  if (event.target && event.target.id === "saida-quantidade") {
    rascunhoSaidaQtd = event.target.value;
    return;
  }
  if (event.target && event.target.id === "saida-motivo") {
    rascunhoSaidaMotivo = event.target.value;
    return;
  }
  if (event.target && event.target.id === "saida-para") {
    rascunhoSaidaPara = event.target.value;
    return;
  }
  if (event.target && event.target.id === "saida-obs") {
    rascunhoSaidaObs = event.target.value;
    return;
  }
  if (event.target && event.target.id === "busca-clientes-campo") {
    buscaCliente = event.target.value;
    pintarRegiaoClientes();
    return;
  }
  const formVenda = event.target.closest("#form-venda-manual");
  if (formVenda && vendaUi) {
    const alvo = event.target;
    if (alvo && alvo.hasAttribute("data-venda-qtd")) {
      const quantidades = { ...vendaUi.quantidades, [alvo.getAttribute("data-venda-qtd")]: alvo.value };
      let proximo = { ...vendaUi, quantidades };
      proximo = atualizarSugestaoTotal(proximo);
      vendaUi = proximo;
      const totalCampo = document.getElementById("venda-total");
      if (totalCampo && !vendaUi.totalEditado) totalCampo.value = vendaUi.total;
      return;
    }
    if (alvo && alvo.id === "venda-total") {
      vendaUi = { ...vendaUi, total: alvo.value, totalEditado: true };
      return;
    }
    if (alvo && alvo.id === "venda-nome") { vendaUi = { ...vendaUi, nome: alvo.value }; return; }
    if (alvo && alvo.id === "venda-telefone") {
      vendaUi = { ...vendaUi, telefone: alvo.value };
      pintarPaisTelefone(alvo.value);
      return;
    }
    if (alvo && alvo.id === "venda-email") { vendaUi = { ...vendaUi, email: alvo.value }; return; }
    if (alvo && alvo.id === "venda-obs") { vendaUi = { ...vendaUi, observacoes: alvo.value }; return; }
    if (alvo && alvo.id === "venda-data") { vendaUi = { ...vendaUi, data: alvo.value }; return; }
    return;
  }
  const form = event.target.closest("#filtros-pedidos");
  if (form && event.target.name === "busca") {
    lerFiltrosDoForm(form);
  }
});

app.addEventListener("keydown", (event) => {
  const abaTecla = event.target.closest("[data-aba]");
  if (
    abaTecla &&
    caminhoAgora() === "/respostas" &&
    (event.key === "ArrowRight" || event.key === "ArrowLeft" || event.key === "Home" || event.key === "End")
  ) {
    event.preventDefault();
    const ordem = ["resumo", "individual"];
    const atual = abaTecla.getAttribute("data-aba") === "individual" ? 1 : 0;
    let proximo = atual;
    if (event.key === "ArrowRight") proximo = (atual + 1) % ordem.length;
    else if (event.key === "ArrowLeft") proximo = (atual - 1 + ordem.length) % ordem.length;
    else if (event.key === "Home") proximo = 0;
    else proximo = ordem.length - 1;
    escolherAbaRespostas(ordem[proximo]);
    return;
  }
  if (event.key === "Escape") {
    if (cpfEditando && event.target.id === "cpf-pedido") {
      event.preventDefault();
      cancelarCpf();
      return;
    }
    if (vendaUi && !vendaSalvando) {
      event.preventDefault();
      fecharVendaManual();
      pintarRegiao();
      return;
    }
    if (etiquetasUi && etiquetasUi.fase !== "comprando" && etiquetasUi.fase !== "imprimindo") {
      event.preventDefault();
      etiquetasUi = null;
      pintarRegiao();
      return;
    }
    if (pedidoAbertoId) {
      event.preventDefault();
      fecharDetalhe();
      return;
    }
    if (clienteAbertoChave) {
      event.preventDefault();
      fecharCliente();
      return;
    }
    if (velaAbertaId) {
      event.preventDefault();
      fecharVela();
      return;
    }
    if (cupomNovo || cupomAbertoId) {
      event.preventDefault();
      fecharCupom();
      return;
    }
  }
  if (event.key !== "Enter" && event.key !== " ") return;
  if (event.target.closest("a[href]")) return;
  const linha = event.target.closest("[data-pedido], [data-vela], [data-cliente], [data-dia], [data-cupom]");
  if (!linha) return;
  event.preventDefault();
  if (linha.hasAttribute("data-pedido")) abrirPedido(linha.getAttribute("data-pedido"));
  else if (linha.hasAttribute("data-vela")) abrirVela(linha.getAttribute("data-vela"));
  else if (linha.hasAttribute("data-cliente")) abrirCliente(linha.getAttribute("data-cliente"));
  else if (linha.hasAttribute("data-cupom")) abrirCupom(linha.getAttribute("data-cupom"));
  else if (linha.hasAttribute("data-dia")) {
    const dia = linha.getAttribute("data-dia");
    graficoDia = graficoDia === dia ? "" : dia;
    pintarRegiaoInicio();
  }
});

app.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (form.id === "form-entrar") {
    event.preventDefault();
    enviarEntrada(form);
    return;
  }
  if (form.id === "form-cupom") {
    event.preventDefault();
    salvarCupom(form);
    return;
  }
  if (form.id === "form-venda-manual") {
    event.preventDefault();
    enviarVendaManual(form);
    return;
  }
  if (form.id === "filtros-pedidos") {
    event.preventDefault();
    lerFiltrosDoForm(form);
    return;
  }
  if (form.id === "periodo-grafico") {
    event.preventDefault();
    aplicarPeriodo(form);
    return;
  }
  if (form.id === "periodo-respostas") {
    event.preventDefault();
    const erro = validarPeriodoFeedback(form.de.value, form.ate.value);
    respostasDe = form.de.value;
    respostasAte = form.ate.value;
    respostasAvisoPeriodo = erro;
    if (!erro) {
      respostasModo = "personalizado";
      respostasIndice = 0;
      respostasConfirmacao = null;
    }
    pintarRegiaoRespostas();
    return;
  }
  if (form.id === "form-cpf") {
    event.preventDefault();
    aplicarCpf(form);
    return;
  }
  if (form.id === "form-entrada") {
    event.preventDefault();
    registrarEntrada(form);
    return;
  }
  if (form.id === "form-ajuste") {
    event.preventDefault();
    enviarAjuste(form);
    return;
  }
  if (form.id === "form-saida") {
    event.preventDefault();
    registrarSaidaForm(form);
    return;
  }
  if (form.id === "filtros-movimentos") {
    event.preventDefault();
    return;
  }
  if (form.id === "busca-clientes") {
    event.preventDefault();
    buscaCliente = form.busca.value;
    pintarRegiaoClientes();
  }
});

window.addEventListener("resize", () => {
  if (caminhoAgora() === "/" && inicioTipo === "pronto") pintarRegiaoInicio();
  if (caminhoAgora() === "/respostas" && respostasTipo === "pronto") pintarRegiaoRespostas();
});

window.addEventListener("popstate", () => {
  exigirEntrada();
  pintar();
});

window.addEventListener("storage", (event) => {
  if (event.key !== CHAVE_SESSAO) return;
  sessao = lerSessao(localStorage);
  if (!sessao && caminhoAgora() !== "/entrar") {
    ir("/entrar", { substituir: true });
    return;
  }
  pintar();
});

garantirSessao().then(() => {
  filtros.mostrarTestes = lerMostrarTestes(localStorage);
  railEstado = lerRail(localStorage);
  exigirEntrada();
  pintar();
});
