export const EMAIL_ADMIN = "contato@foveoatelie.com.br";
export const CHAVE_SESSAO = "foveo.admin.sessao";
export const CHAVE_DEPOIS = "foveo.admin.depois";
export const CHAVE_MOSTRAR_TESTES = "foveo.admin.mostrar_testes";
export const CHAVE_RESPOSTAS_TESTES = "foveo.admin.respostas_mostrar_testes";
export const CHAVE_RAIL = "foveo.admin.rail";
export const RAIL_AUTO = "auto";
export const RAIL_ABERTO = "aberto";
export const RAIL_RECOLHIDO = "recolhido";

export const ROTAS = {
  "/": "inicio",
  "/entrar": "entrar",
  "/pedidos": "pedidos",
  "/embalar": "embalar",
  "/estoque": "estoque",
  "/movimentos": "movimentos",
  "/clientes": "clientes",
  "/avisos": "avisos",
  "/cupons": "cupons",
  "/respostas": "respostas",
};

export const ROTULOS_AVISO = {
  estoque_baixo: "Estoque baixo",
  saldo_baixo: "Saldo do frete",
  problema_entrega: "Problema na entrega",
  token_melhor_envio: "Token do Melhor Envio",
  feedback_novo: "Feedback",
};

/** Status gravados no banco. `pendente` aparece como Aguardando pagamento. */
export const STATUS = {
  pendente: "Aguardando pagamento",
  pago: "Pago",
  etiqueta_gerada: "Etiqueta gerada",
  enviado: "Enviado",
  entregue: "Entregue",
  pronto_retirada: "Pronto para retirada",
  retirado: "Retirado",
  expirado: "Expirado",
  recusado: "Recusado",
  cancelado: "Cancelado",
  reembolsado: "Reembolsado",
};

export const STATUS_ENVIO = [
  "pendente",
  "pago",
  "etiqueta_gerada",
  "enviado",
  "entregue",
];

export const STATUS_RETIRADA = [
  "pendente",
  "pago",
  "pronto_retirada",
  "retirado",
];

export const STATUS_FORA = ["cancelado", "reembolsado", "expirado", "recusado"];

/** Pago e ainda não reembolsado nem cancelado. Etiqueta e retirada pronta contam: o dinheiro já entrou. */
export const STATUS_VENDA = [
  "pago",
  "etiqueta_gerada",
  "enviado",
  "entregue",
  "pronto_retirada",
  "retirado",
];

/** Pago, e o envio ou a retirada ainda não aconteceu. */
export const STATUS_AGUARDANDO_SAIDA = ["pago", "etiqueta_gerada", "pronto_retirada"];

/** Pago, ainda sem embalado_em e sem sair do ateliê. Retirada pronta já foi separada. */
export const STATUS_PARA_EMBALAR = ["pago", "etiqueta_gerada"];

export const METRICA_REAIS = "reais";
export const METRICA_PEDIDOS = "pedidos";
export const METRICA_VELAS = "velas";
export const LIMITE_DIAS_GRAFICO = 120;
export const ESTOQUE_BAIXO = 3;
export const COLECAO_PADRAO = "Coleção 2026";

const FUSO = "America/Sao_Paulo";
const DIAS_SEMANA = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const FOLGA_MS = 60_000;

// Campos de cupom são opcionais: se a migration ainda não rodou, o painel
// tenta de novo sem eles em vez de quebrar a lista de pedidos.
const CAMPOS_PEDIDO_BASE = [
  "id",
  "codigo",
  "created_at",
  "cliente_nome",
  "cliente_email",
  "cliente_telefone",
  "cliente_cpf",
  "itens",
  "entrega_tipo",
  "endereco",
  "frete",
  "frete_centavos",
  "subtotal_centavos",
  "desconto_centavos",
  "total_centavos",
  "status",
  "teste",
  "forma_pagamento",
  "mp_taxa_centavos",
  "mp_liquido_centavos",
  "mp_liberacao_em",
  "notas_internas",
  "mp_order_id",
  "mp_payment_id",
  "pago_em",
  "me_order_id",
  "me_protocolo",
  "rastreio",
  "me_status",
  "me_preco_centavos",
  "etiqueta_em",
  "embalado_em",
  "origem",
];

const CAMPOS_PEDIDO_ANTECIPACAO = [
  "mp_taxa_antecipacao_centavos",
];

const CAMPOS_PEDIDO_CUPOM = [
  "cupom_codigo",
  "cupom_desconto_centavos",
  "cupom_revisao",
];

export const SELECT_PEDIDOS = CAMPOS_PEDIDO_BASE
  .concat(CAMPOS_PEDIDO_ANTECIPACAO)
  .concat(CAMPOS_PEDIDO_CUPOM)
  .join(",");
export const SELECT_PEDIDOS_SEM_ANTECIPACAO = CAMPOS_PEDIDO_BASE
  .concat(CAMPOS_PEDIDO_CUPOM)
  .join(",");
export const SELECT_PEDIDOS_SEM_CUPOM = CAMPOS_PEDIDO_BASE
  .concat(CAMPOS_PEDIDO_ANTECIPACAO)
  .join(",");
export const SELECT_PEDIDOS_BASE = CAMPOS_PEDIDO_BASE.join(",");

function corpoErroSelect(corpo) {
  return typeof corpo === "string"
    ? corpo
    : (corpo && typeof corpo === "object" ? JSON.stringify(corpo) : "");
}

export function selectPedidosPareceSemCupom(status, corpo) {
  if (status !== 400 && status !== 404) return false;
  return /cupom_codigo|cupom_desconto_centavos|cupom_revisao/i
    .test(corpoErroSelect(corpo));
}

export function selectPedidosPareceSemAntecipacao(status, corpo) {
  if (status !== 400 && status !== 404) return false;
  return /mp_taxa_antecipacao_centavos/i.test(corpoErroSelect(corpo));
}

export function emailEhAdmin(email) {
  return String(email || "").trim().toLowerCase() === EMAIL_ADMIN;
}

export function normalizarCaminho(pathname) {
  const bruto = typeof pathname === "string" ? pathname : "/";
  if (bruto.length > 1 && bruto.endsWith("/")) return bruto.slice(0, -1);
  return bruto || "/";
}

export function caminhoDepois(valor) {
  const caminho = normalizarCaminho(typeof valor === "string" ? valor : "/");
  if (!ROTAS[caminho] || caminho === "/entrar") return "/";
  return caminho;
}

export function tituloDaRota(caminho) {
  const nomes = {
    "/": "Início",
    "/entrar": "Entrar",
    "/pedidos": "Pedidos",
    "/embalar": "Para embalar",
    "/estoque": "Estoque",
    "/movimentos": "Movimentos",
    "/clientes": "Clientes",
    "/avisos": "Avisos",
    "/cupons": "Cupons",
    "/respostas": "Respostas",
  };
  const nome = nomes[normalizarCaminho(caminho)];
  return nome ? nome + " — Foveō Ateliê" : "Foveō Ateliê";
}

export function formatarPreco(centavos) {
  if (centavos == null || centavos === "") return "—";
  const n = typeof centavos === "number" ? centavos : Number(centavos);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(n / 100);
}

export function formatarData(valor) {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return null;
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
  return { texto, iso: data.toISOString() };
}

export function formatarDataCurta(valor) {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return null;
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(data);
  return { texto, iso: data.toISOString() };
}

export function rotuloStatus(status) {
  if (typeof status !== "string") return "—";
  return STATUS[status.trim().toLowerCase()] || "—";
}

/** Origens gravadas no histórico → texto curto em português. */
const ORIGENS = {
  mercado_pago: "Mercado Pago",
  webhook: "Mercado Pago",
  checkout: "Checkout",
  admin: "Ajuste manual",
  manual: "Ajuste manual",
  sistema: "Sistema",
  reembolso: "Reembolso",
  mp_ja_reembolsado: "Mercado Pago (já reembolsado)",
  melhor_envio: "Melhor Envio",
};

export function rotuloOrigem(origem) {
  if (typeof origem !== "string") return "";
  const chave = origem.trim().toLowerCase();
  if (!chave) return "";
  if (ORIGENS[chave]) return ORIGENS[chave];
  return chave
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(" ");
}

export function nivelStatus(status) {
  const chave = typeof status === "string" ? status.trim().toLowerCase() : "";
  if (
    chave === "pago" ||
    chave === "etiqueta_gerada" ||
    chave === "enviado" ||
    chave === "entregue" ||
    chave === "pronto_retirada" ||
    chave === "retirado"
  ) {
    return "ok";
  }
  if (chave === "pendente") return "espera";
  if (
    chave === "expirado" ||
    chave === "recusado" ||
    chave === "cancelado" ||
    chave === "reembolsado"
  ) {
    return "para";
  }
  return "neutro";
}

export function opcoesStatus(entregaTipo) {
  const fora = STATUS_FORA.slice();
  if (entregaTipo === "retirada") {
    return [...STATUS_RETIRADA, ...fora.filter((s) => !STATUS_RETIRADA.includes(s))];
  }
  return [...STATUS_ENVIO, ...fora.filter((s) => !STATUS_ENVIO.includes(s))];
}

/** Venda feita fora do site: registrada no painel, já paga, sem Mercado Pago. */
export function pedidoManual(pedido) {
  return Boolean(pedido) && pedido.origem === "manual";
}

/**
 * Venda manual não tem etiqueta, reembolso pelo Mercado Pago nem volta a
 * "aguardando pagamento". Cancelada, a venda fica cancelada: para refazer,
 * registre outra, porque o estoque já voltou.
 */
export function opcoesStatusPedido(pedido) {
  const todas = opcoesStatus(pedido && pedido.entrega_tipo);
  if (!pedidoManual(pedido)) return todas;
  if (pedido.status === "cancelado") return ["cancelado"];
  const permitidas = todas.filter((status) =>
    status !== "pendente"
    && status !== "reembolsado"
    && status !== "expirado"
    && status !== "recusado"
    && status !== "etiqueta_gerada");
  return permitidas;
}

/** O e-mail automático ao cliente nunca sai para venda manual. */
export function pedidoNotificaCliente(pedido) {
  return !pedidoManual(pedido);
}

function centavosOuNulo(valor) {
  if (typeof valor === "number" && Number.isFinite(valor)) return Math.round(valor);
  if (typeof valor === "string" && /^-?\d+$/.test(valor)) return Number(valor);
  return null;
}

function textoOuVazio(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

function normalizarItens(bruto) {
  if (!Array.isArray(bruto)) return [];
  return bruto.map((item) => {
    if (!item || typeof item !== "object") return null;
    const nome = textoOuVazio(item.nome) || textoOuVazio(item.produto_id) || "Vela";
    const qtd = centavosOuNulo(item.qtd);
    const preco = centavosOuNulo(item.preco_unitario_centavos);
    return {
      produto_id: textoOuVazio(item.produto_id),
      nome,
      qtd: qtd != null && qtd > 0 ? qtd : 0,
      preco_unitario_centavos: preco,
    };
  }).filter((item) => item && item.qtd > 0);
}

function normalizarEndereco(bruto) {
  if (!bruto || typeof bruto !== "object") return null;
  return {
    logradouro: textoOuVazio(bruto.logradouro),
    numero: textoOuVazio(bruto.numero),
    complemento: textoOuVazio(bruto.complemento),
    bairro: textoOuVazio(bruto.bairro),
    cidade: textoOuVazio(bruto.cidade),
    uf: textoOuVazio(bruto.uf).toUpperCase(),
    cep: textoOuVazio(bruto.cep),
  };
}

function normalizarFrete(bruto) {
  if (!bruto || typeof bruto !== "object") return null;
  return {
    id: textoOuVazio(bruto.id),
    transportadora: textoOuVazio(bruto.transportadora),
    servico: textoOuVazio(bruto.servico),
    preco_centavos: centavosOuNulo(bruto.preco_centavos),
    prazo_dias: centavosOuNulo(bruto.prazo_dias),
  };
}

export function normalizarPedido(row) {
  if (!row || typeof row !== "object") return null;
  const endereco = normalizarEndereco(row.endereco);
  const frete = normalizarFrete(row.frete);
  return {
    id: typeof row.id === "string" ? row.id : "",
    codigo: typeof row.codigo === "string" ? row.codigo : "",
    created_at: typeof row.created_at === "string" ? row.created_at : "",
    cliente_nome: textoOuVazio(row.cliente_nome),
    cliente_email: textoOuVazio(row.cliente_email).toLowerCase(),
    cliente_telefone: textoOuVazio(row.cliente_telefone),
    cliente_cpf: textoOuVazio(row.cliente_cpf),
    itens: normalizarItens(row.itens),
    entrega_tipo: row.entrega_tipo === "retirada" ? "retirada" : "envio",
    endereco,
    frete,
    frete_centavos: centavosOuNulo(row.frete_centavos),
    subtotal_centavos: centavosOuNulo(row.subtotal_centavos),
    desconto_centavos: centavosOuNulo(row.desconto_centavos),
    cupom_codigo: textoOuVazio(row.cupom_codigo).toUpperCase(),
    cupom_desconto_centavos: centavosOuNulo(row.cupom_desconto_centavos),
    cupom_revisao: row.cupom_revisao === true,
    total_centavos: centavosOuNulo(row.total_centavos),
    status: typeof row.status === "string" ? row.status : "",
    teste: row.teste === true,
    forma_pagamento: textoOuVazio(row.forma_pagamento),
    mp_taxa_centavos: centavosOuNulo(row.mp_taxa_centavos),
    mp_taxa_antecipacao_centavos: centavosOuNulo(row.mp_taxa_antecipacao_centavos),
    mp_liquido_centavos: centavosOuNulo(row.mp_liquido_centavos),
    mp_liberacao_em: typeof row.mp_liberacao_em === "string" ? row.mp_liberacao_em : "",
    notas_internas: typeof row.notas_internas === "string" ? row.notas_internas : "",
    mp_order_id: textoOuVazio(row.mp_order_id),
    mp_payment_id: textoOuVazio(row.mp_payment_id),
    pago_em: typeof row.pago_em === "string" ? row.pago_em : "",
    me_order_id: textoOuVazio(row.me_order_id),
    me_protocolo: textoOuVazio(row.me_protocolo),
    rastreio: limparRastreio(row.rastreio),
    me_status: textoOuVazio(row.me_status).toLowerCase(),
    me_preco_centavos: centavosOuNulo(row.me_preco_centavos),
    etiqueta_em: typeof row.etiqueta_em === "string" ? row.etiqueta_em : "",
    embalado_em: typeof row.embalado_em === "string" ? row.embalado_em : "",
    origem: row.origem === "manual" ? "manual" : "site",
  };
}

export function normalizarHistorico(row) {
  if (!row || typeof row !== "object") return null;
  return {
    id: typeof row.id === "string" ? row.id : "",
    pedido_id: typeof row.pedido_id === "string" ? row.pedido_id : "",
    status: typeof row.status === "string" ? row.status : "",
    origem: typeof row.origem === "string" ? row.origem : "",
    evento: typeof row.evento === "string" ? row.evento : "",
    created_at: typeof row.created_at === "string" ? row.created_at : "",
  };
}

/** Texto da linha do histórico: o evento (embalado) vale mais que o status repetido. */
export function rotuloHistorico(item) {
  if (item && item.evento === "embalado") return "Embalado";
  if (item && item.evento === "desembalado") return "Embalagem desfeita";
  return rotuloStatus(item && item.status);
}

export function resumoPedidos(linhas) {
  const n = linhas.length;
  const testes = linhas.filter((linha) => linha.teste).length;
  const pedidos = n === 1 ? "1 pedido" : n + " pedidos";
  if (!testes) return pedidos + ".";
  const marca = testes === 1 ? "1 de teste" : testes + " de teste";
  return pedidos + ", " + marca + ".";
}

export function formatarVelas(itens) {
  if (!Array.isArray(itens) || !itens.length) return "—";
  return itens.map((item) => {
    const nome = item.nome || "Vela";
    return item.qtd > 1 ? item.qtd + "× " + nome : nome;
  }).join(", ");
}

export function formatarCidadeUf(endereco) {
  if (!endereco) return "";
  const cidade = endereco.cidade || "";
  const uf = endereco.uf || "";
  if (cidade && uf) return cidade + "/" + uf;
  return cidade || uf || "";
}

export function rotuloEntrega(pedido) {
  if (!pedido) return "—";
  if (pedido.entrega_tipo === "retirada") {
    return pedido.frete && pedido.frete.id === "combinada" ? "Entrega combinada" : "Retirada";
  }
  const lugar = formatarCidadeUf(pedido.endereco);
  return lugar ? "Envio · " + lugar : "Envio";
}

export function formatarEnderecoCompleto(endereco) {
  if (!endereco) return "";
  const linha1 = [endereco.logradouro, endereco.numero].filter(Boolean).join(", ");
  const partes = [
    linha1,
    endereco.complemento,
    endereco.bairro,
    formatarCidadeUf(endereco),
    endereco.cep ? formatarCep(endereco.cep) : "",
  ].filter(Boolean);
  return partes.join(" · ");
}

export function formatarCep(cep) {
  const digitos = String(cep || "").replace(/\D/g, "");
  if (digitos.length !== 8) return String(cep || "");
  return digitos.slice(0, 5) + "-" + digitos.slice(5);
}

export function formatarCpf(cpf) {
  const digitos = String(cpf || "").replace(/\D/g, "");
  if (digitos.length !== 11) return digitos || "—";
  return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

export function mascararCpf(cpf) {
  const digitos = String(cpf || "").replace(/\D/g, "");
  if (digitos.length !== 11) return "";
  return "***." + digitos.slice(3, 6) + "." + digitos.slice(6, 9) + "-**";
}

function digitoCpf(base) {
  let soma = 0;
  for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

export function validarCpf(valor) {
  const digitos = String(valor || "").replace(/\D/g, "");
  if (!digitos) return { ok: false, mensagem: "Informe o CPF." };
  if (digitos.length !== 11) return { ok: false, mensagem: "O CPF tem 11 números." };
  if (/^(\d)\1{10}$/.test(digitos)) return { ok: false, mensagem: "Esse CPF não é válido. Confira os números." };
  const d1 = digitoCpf(digitos.slice(0, 9));
  const d2 = digitoCpf(digitos.slice(0, 10));
  if (d1 !== Number(digitos[9]) || d2 !== Number(digitos[10])) {
    return { ok: false, mensagem: "Esse CPF não é válido. Confira os números." };
  }
  return { ok: true, cpf: digitos };
}

const ERRO_TELEFONE = "Use o telefone com DDD, por exemplo (31) 99999-0000. Se for de outro país, comece com + e o código.";

function digitosDe(telefone) {
  return String(telefone ?? "").replace(/\D/g, "");
}

function marcadoComMais(telefone) {
  return /^\s*\+/.test(String(telefone ?? ""));
}

/**
 * Outro país: o texto começa com +, ou há mais de 11 dígitos e o código não é 55.
 * 10 ou 11 dígitos sem + continuam sendo Brasil. Com 55 na frente, 12 ou 13 dígitos
 * também. E.164 cabe em 15 dígitos; a venda manual ainda só grava até 13.
 */
function telefoneInternacional(telefone, digitos) {
  if (digitos.length < 10 || digitos.length > 15) return false;
  if (marcadoComMais(telefone)) {
    if (digitos.startsWith("55") && digitos.length >= 12) return false;
    return true;
  }
  return digitos.length > 11 && !digitos.startsWith("55");
}

function agruparInternacional(digitos) {
  if (digitos.length === 11 && digitos.startsWith("1")) {
    return "+1 " + digitos.slice(1, 4) + " " + digitos.slice(4, 7) + " " + digitos.slice(7);
  }
  const partes = [];
  let i = 0;
  while (i < digitos.length) {
    const resta = digitos.length - i;
    if (resta <= 4) {
      partes.push(digitos.slice(i));
      break;
    }
    partes.push(digitos.slice(i, i + 3));
    i += 3;
  }
  return "+" + partes.join(" ");
}

export function formatarTelefone(telefone) {
  const digitos = digitosDe(telefone);
  if (!digitos) return "";
  if (telefoneInternacional(telefone, digitos)) return agruparInternacional(digitos);
  let local = digitos;
  if (local.startsWith("55") && local.length >= 12) local = local.slice(2);
  if (local.length === 11) {
    return "(" + local.slice(0, 2) + ") " + local.slice(2, 7) + "-" + local.slice(7);
  }
  if (local.length === 10) {
    return "(" + local.slice(0, 2) + ") " + local.slice(2, 6) + "-" + local.slice(6);
  }
  return "";
}

export function telefoneParaWa(telefone) {
  const digitos = digitosDe(telefone);
  if (!digitos) return "";
  if (telefoneInternacional(telefone, digitos)) return digitos;
  if (digitos.startsWith("55") && digitos.length >= 12) return digitos;
  if (digitos.length >= 10 && digitos.length <= 11) return "55" + digitos;
  return "";
}

// Prefixo mais longo ganha. +1 é o plano da América do Norte: EUA, Canadá e
// vários países do Caribe usam o mesmo código, e o número sozinho não separa.
// A bandeira é a dos EUA; o nome diz EUA/Canadá.
const PAISES_TELEFONE = [
  ["351", "Portugal", "🇵🇹"],
  ["353", "Irlanda", "🇮🇪"],
  ["591", "Bolívia", "🇧🇴"],
  ["592", "Guiana", "🇬🇾"],
  ["593", "Equador", "🇪🇨"],
  ["594", "Guiana Francesa", "🇬🇫"],
  ["595", "Paraguai", "🇵🇾"],
  ["597", "Suriname", "🇸🇷"],
  ["598", "Uruguai", "🇺🇾"],
  ["972", "Israel", "🇮🇱"],
  ["31", "Países Baixos", "🇳🇱"],
  ["32", "Bélgica", "🇧🇪"],
  ["33", "França", "🇫🇷"],
  ["34", "Espanha", "🇪🇸"],
  ["39", "Itália", "🇮🇹"],
  ["41", "Suíça", "🇨🇭"],
  ["44", "Reino Unido", "🇬🇧"],
  ["49", "Alemanha", "🇩🇪"],
  ["51", "Peru", "🇵🇪"],
  ["52", "México", "🇲🇽"],
  ["54", "Argentina", "🇦🇷"],
  ["56", "Chile", "🇨🇱"],
  ["57", "Colômbia", "🇨🇴"],
  ["58", "Venezuela", "🇻🇪"],
  ["61", "Austrália", "🇦🇺"],
  ["81", "Japão", "🇯🇵"],
  ["1", "EUA/Canadá", "🇺🇸"],
].sort((a, b) => b[0].length - a[0].length);

function acharPais(digitos) {
  for (const [codigo, nome, bandeira] of PAISES_TELEFONE) {
    if (digitos.startsWith(codigo)) return { nome, bandeira };
  }
  return null;
}

/** Brasil devolve bandeira vazia. Fora, o prefixo mais longo; se não houver, 🌐 e só o número. */
export function descreverTelefone(telefone) {
  const digitos = digitosDe(telefone);
  const numero = formatarTelefone(telefone);
  if (!telefoneInternacional(telefone, digitos)) {
    return { internacional: false, bandeira: "", nome: "", numero, texto: numero };
  }
  const pais = acharPais(digitos);
  if (!pais) {
    return { internacional: true, bandeira: "🌐", nome: "", numero, texto: numero };
  }
  return {
    internacional: true,
    bandeira: pais.bandeira,
    nome: pais.nome,
    numero,
    texto: pais.nome + " · " + numero,
  };
}

export function limparRastreio(bruto) {
  return String(bruto || "").trim().replace(/[^A-Za-z0-9-]/g, "").slice(0, 40);
}

export function linksRastreio(codigo) {
  const code = limparRastreio(codigo);
  if (code.length < 4) return [];
  return [
    {
      rotulo: "Acompanhar nos Correios",
      url: "https://rastreamento.correios.com.br/app/index.php?objetos=" + encodeURIComponent(code),
    },
    {
      rotulo: "Acompanhar no Melhor Rastreio",
      url: "https://www.melhorrastreio.com.br/rastreio/" + encodeURIComponent(code),
    },
  ];
}

const ROTULO_ME = {
  pending: "No carrinho",
  pendente: "No carrinho",
  comprando: "Compra em andamento",
  precisa_conferir: "Precisa conferir",
  released: "Paga",
  generated: "Gerada",
  posted: "Postada",
  delivered: "Entregue",
  canceled: "Cancelada",
  cancelled: "Cancelada",
  undelivered: "Não entregue",
};

export function rotuloMeStatus(status) {
  const chave = typeof status === "string" ? status.trim().toLowerCase() : "";
  if (!chave) return "";
  return ROTULO_ME[chave] || chave;
}

export function precisaConferirEtiqueta(pedido) {
  if (!pedido || pedido.teste || pedidoManual(pedido) || pedido.entrega_tipo !== "envio") return false;
  const fase = typeof pedido.me_status === "string" ? pedido.me_status.trim().toLowerCase() : "";
  if (fase === "precisa_conferir") return true;
  return fase === "pendente" && Boolean(pedido.me_order_id) && pedido.status === "pago" && !pedido.rastreio;
}

export function podeGerarEtiqueta(pedido) {
  if (!pedido || pedido.teste || pedidoManual(pedido) || pedido.entrega_tipo !== "envio") return false;
  if (pedido.status !== "pago") return false;
  if (pedido.me_order_id && pedido.rastreio) return false;
  if (precisaConferirEtiqueta(pedido)) return false;
  const fase = typeof pedido.me_status === "string" ? pedido.me_status.trim().toLowerCase() : "";
  if (fase === "comprando") return false;
  return true;
}

export function podeImprimirEtiqueta(pedido) {
  if (!pedido || pedido.teste || pedidoManual(pedido) || !pedido.me_order_id) return false;
  if (precisaConferirEtiqueta(pedido)) return false;
  return ["pago", "etiqueta_gerada", "enviado", "entregue"].includes(pedido.status);
}

export function resumoEtiquetas(entrada) {
  const qtd = entrada && Number.isFinite(entrada.quantidade) ? entrada.quantidade : 0;
  const gerar = entrada && Number.isFinite(entrada.gerar) ? entrada.gerar : 0;
  const falta = entrada && Number.isFinite(entrada.falta_centavos) ? entrada.falta_centavos : 0;
  const total = entrada && Number.isFinite(entrada.total_centavos) ? entrada.total_centavos : 0;
  const saldo = entrada && Number.isFinite(entrada.saldo_centavos) ? entrada.saldo_centavos : 0;
  let frase = "Nenhum pedido pago de envio está sem etiqueta.";
  if (qtd === 1 && gerar === 0) frase = "1 pedido de envio, pago, sem etiqueta.";
  else if (qtd > 1 && gerar === 0) frase = qtd + " pedidos de envio, pagos, sem etiqueta.";
  else if (qtd === 0 && gerar === 1) frase = "1 etiqueta já foi paga. Falta gerar o rastreio.";
  else if (qtd === 0 && gerar > 1) frase = gerar + " etiquetas já foram pagas. Falta gerar o rastreio.";
  else if (qtd > 0 && gerar > 0) {
    frase = qtd + (qtd === 1 ? " pedido novo" : " pedidos novos") + " e " + gerar + " já " + (gerar === 1 ? "pago" : "pagos") + ".";
  }
  return {
    frase,
    custo: formatarPreco(total),
    saldo: formatarPreco(saldo),
    falta: falta > 0 ? formatarPreco(falta) : "",
    podeComprar: Boolean(entrada && entrada.pode_comprar) && falta === 0 && (qtd > 0 || gerar > 0),
  };
}

/** Uma linha por etiqueta que falhou na compra: "#código: motivo". */
export function linhasFalhasEtiquetas(body) {
  const falhas = body && Array.isArray(body.falhas) ? body.falhas : [];
  return falhas
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const codigo = typeof item.codigo === "string" ? item.codigo.trim() : "";
      const motivo = typeof item.motivo === "string" && item.motivo.trim() ? item.motivo.trim() : "Não foi comprada.";
      return (codigo ? "#" + codigo + ": " : "") + motivo;
    });
}

export function linkWhatsApp(telefone) {
  const wa = telefoneParaWa(telefone);
  return wa ? "https://wa.me/" + wa : "";
}

export function filtrosVazios() {
  return {
    status: "",
    de: "",
    ate: "",
    entrega: "todos",
    busca: "",
    mostrarTestes: true,
  };
}

export function lerMostrarTestes(storage) {
  try {
    const bruto = storage.getItem(CHAVE_MOSTRAR_TESTES);
    if (bruto == null) return true;
    return bruto !== "0";
  } catch (_err) {
    return true;
  }
}

export function gravarMostrarTestes(storage, valor) {
  try {
    storage.setItem(CHAVE_MOSTRAR_TESTES, valor ? "1" : "0");
  } catch (_err) {
    // Sessão privada pode recusar.
  }
}

export function lerRail(storage) {
  try {
    const bruto = storage.getItem(CHAVE_RAIL);
    if (bruto === RAIL_ABERTO || bruto === RAIL_RECOLHIDO) return bruto;
    return RAIL_AUTO;
  } catch (_err) {
    return RAIL_AUTO;
  }
}

export function gravarRail(storage, valor) {
  try {
    if (valor === RAIL_ABERTO || valor === RAIL_RECOLHIDO) {
      storage.setItem(CHAVE_RAIL, valor);
    } else {
      storage.setItem(CHAVE_RAIL, RAIL_AUTO);
    }
  } catch (_err) {
    // Sessão privada pode recusar.
  }
}

/** Ciclo: auto → aberto → recolhido → auto. */
export function proximoRail(atual) {
  if (atual === RAIL_ABERTO) return RAIL_RECOLHIDO;
  if (atual === RAIL_RECOLHIDO) return RAIL_AUTO;
  return RAIL_ABERTO;
}

export function rotuloRail(estado) {
  if (estado === RAIL_ABERTO) return "Menu fixado aberto";
  if (estado === RAIL_RECOLHIDO) return "Menu fixado recolhido";
  return "Fixar menu";
}

export function diaSp(valor) {
  const data = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
}

function diaEmBrasilia(iso) {
  return diaSp(iso);
}

export function somarDias(iso, n) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [ano, mes, dia] = iso.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia + n));
  const yy = data.getUTCFullYear();
  const mm = String(data.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(data.getUTCDate()).padStart(2, "0");
  return yy + "-" + mm + "-" + dd;
}

function indiceSemana(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia, 15, 0, 0));
  const nome = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    weekday: "short",
  }).format(data);
  const indice = DIAS_SEMANA.indexOf(nome);
  return indice < 0 ? 0 : indice;
}

export function mesAtualSp(agora) {
  const dia = diaSp(agora instanceof Date ? agora : new Date(agora));
  const [ano, mes] = dia.split("-").map(Number);
  return { ano, mes };
}

export function periodoMes(ano, mes) {
  const mm = String(mes).padStart(2, "0");
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return {
    de: ano + "-" + mm + "-01",
    ate: ano + "-" + mm + "-" + String(ultimo).padStart(2, "0"),
  };
}

export function deslocarMes(ano, mes, delta) {
  const data = new Date(Date.UTC(ano, mes - 1 + delta, 1));
  return { ano: data.getUTCFullYear(), mes: data.getUTCMonth() + 1 };
}

export function podeAvancarMes(ano, mes, agora) {
  const atual = mesAtualSp(agora);
  if (ano > atual.ano) return false;
  if (ano === atual.ano && mes >= atual.mes) return false;
  return true;
}

export function semanaQueContem(diaIso) {
  const de = somarDias(diaIso, -indiceSemana(diaIso));
  return { de, ate: somarDias(de, 6) };
}

export function listarDias(de, ate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(de) || !/^\d{4}-\d{2}-\d{2}$/.test(ate)) return [];
  if (de > ate) return [];
  const dias = [];
  let cursor = de;
  while (cursor && cursor <= ate) {
    if (dias.length >= LIMITE_DIAS_GRAFICO) return [];
    dias.push(cursor);
    cursor = somarDias(cursor, 1);
  }
  return dias;
}

export function validarPeriodo(de, ate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(de || "") || !/^\d{4}-\d{2}-\d{2}$/.test(ate || "")) {
    return "Informe o começo e o fim do período.";
  }
  if (de > ate) return "A data inicial precisa ser antes da final.";
  const dias = listarDias(de, ate);
  if (!dias.length) return "Escolha no máximo " + LIMITE_DIAS_GRAFICO + " dias.";
  return "";
}

export function rotuloMes(ano, mes) {
  const data = new Date(Date.UTC(ano, mes - 1, 1, 15, 0, 0));
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    month: "long",
    year: "numeric",
  }).format(data);
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : "";
}

export function rotuloDia(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return "";
  const [ano, mes, dia] = iso.split("-");
  return dia + "/" + mes + (ano ? "/" + ano : "");
}

export function pedidoContaVenda(pedido) {
  if (!pedido || pedido.teste) return false;
  return STATUS_VENDA.includes(pedido.status);
}

/**
 * Taxa do Mercado Pago em centavos. Venda manual: 0. Site sem taxa salva: null
 * (não inventa). Se só há líquido, deriva total − líquido quando faz sentido.
 */
export function taxaMpPedido(pedido) {
  if (!pedido || !pedidoContaVenda(pedido)) return null;
  if (pedidoManual(pedido)) return 0;
  if (pedido.mp_taxa_centavos != null) return pedido.mp_taxa_centavos;
  if (pedido.mp_liquido_centavos != null && pedido.total_centavos != null) {
    const derivada = pedido.total_centavos - pedido.mp_liquido_centavos;
    if (derivada >= 0) return derivada;
  }
  return null;
}

/**
 * Antecipação (financed_advance_fee) em centavos. Manual: 0.
 * Sem valor salvo e com taxa conhecida: 0 (não inventa antecipação).
 * Sem taxa: null.
 */
export function taxaAntecipacaoPedido(pedido) {
  if (!pedido || !pedidoContaVenda(pedido)) return null;
  if (pedidoManual(pedido)) return 0;
  const taxa = taxaMpPedido(pedido);
  if (taxa == null) return null;
  if (pedido.mp_taxa_antecipacao_centavos != null) {
    return Math.min(Math.max(0, pedido.mp_taxa_antecipacao_centavos), taxa);
  }
  return 0;
}

/** Taxa padrão = taxa total − antecipação. Null se a taxa total não existe. */
export function taxaPadraoPedido(pedido) {
  const taxa = taxaMpPedido(pedido);
  if (taxa == null) return null;
  const antecipacao = taxaAntecipacaoPedido(pedido) || 0;
  return Math.max(0, taxa - antecipacao);
}

/** Pix, cartão ou outro, a partir de forma_pagamento. */
export function grupoFormaPagamento(forma) {
  const texto = String(forma || "").trim().toLowerCase();
  if (!texto) return "outro";
  if (texto.includes("pix")) return "pix";
  if (
    /cart[aã]o/.test(texto)
    || /cr[eé]dito/.test(texto)
    || /d[eé]bito/.test(texto)
    || texto.includes("visa")
    || texto.includes("master")
    || texto.includes("elo")
    || texto.includes("amex")
  ) {
    return "cartao";
  }
  return "outro";
}

/** Taxa efetiva em percentual formatado (ex.: 4,98%). Vazio se a base for zero. */
export function formatarTaxaEfetiva(taxasCentavos, baseCentavos) {
  if (baseCentavos == null || baseCentavos <= 0 || taxasCentavos == null) return "";
  const pct = (taxasCentavos / baseCentavos) * 100;
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(pct) + "%";
}

/** Líquido das velas: total − frete − taxas MP. Null se a taxa do site ainda não foi salva. */
export function liquidoVelasPedido(pedido) {
  if (!pedido || !pedidoContaVenda(pedido)) return null;
  const taxa = taxaMpPedido(pedido);
  if (taxa == null) return null;
  const total = pedido.total_centavos || 0;
  const frete = pedido.frete_centavos || 0;
  return total - frete - taxa;
}

/** Líquido creditado pelo Mercado Pago (net_received). Manual: total. */
export function liquidoMpPedido(pedido) {
  if (!pedido || !pedidoContaVenda(pedido)) return null;
  if (pedidoManual(pedido)) return pedido.total_centavos || 0;
  if (pedido.mp_liquido_centavos != null) return pedido.mp_liquido_centavos;
  const taxa = taxaMpPedido(pedido);
  if (taxa == null) return null;
  return (pedido.total_centavos || 0) - taxa;
}

function dataVenda(pedido) {
  if (pedido.pago_em && diaSp(pedido.pago_em)) return pedido.pago_em;
  return pedido.created_at;
}

function qtdVelasPedido(pedido) {
  return (pedido.itens || []).reduce((soma, item) => soma + (item.qtd || 0), 0);
}

export function pedidoParaEmbalar(pedido) {
  if (!pedido) return false;
  return STATUS_PARA_EMBALAR.includes(pedido.status) && !pedido.embalado_em;
}

/** Pedidos pagos a embalar, o mais antigo primeiro. Teste fica de fora, salvo se pedido. */
export function listarParaEmbalar(pedidos, mostrarTestes) {
  const lista = (pedidos || []).filter((pedido) =>
    pedidoParaEmbalar(pedido) && (mostrarTestes || !pedido.teste));
  return lista.sort((a, b) => {
    const da = new Date(a.pago_em || a.created_at).getTime() || 0;
    const db = new Date(b.pago_em || b.created_at).getTime() || 0;
    return da - db;
  });
}

/** Pedidos já embalados e ainda no ateliê, para desfazer se foi engano. */
export function listarEmbalados(pedidos, mostrarTestes) {
  return (pedidos || [])
    .filter((pedido) =>
      pedido && STATUS_PARA_EMBALAR.includes(pedido.status) && pedido.embalado_em
      && (mostrarTestes || !pedido.teste))
    .sort((a, b) => new Date(b.embalado_em).getTime() - new Date(a.embalado_em).getTime());
}

/** Velas a separar somadas, por fragrância, em ordem alfabética. */
export function totaisPorVela(pedidos) {
  const porVela = new Map();
  let total = 0;
  for (const pedido of pedidos || []) {
    for (const item of pedido.itens || []) {
      const chave = item.produto_id || item.nome;
      const atual = porVela.get(chave) || { produto_id: item.produto_id, nome: item.nome, qtd: 0 };
      atual.qtd += item.qtd;
      porVela.set(chave, atual);
      total += item.qtd;
    }
  }
  const velas = [...porVela.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { velas, total };
}

/** Velas pagas aguardando embalagem por produto_id. Teste não conta. */
export function velasParaEmbalarPorProduto(pedidos) {
  const mapa = {};
  for (const pedido of pedidos || []) {
    if (!pedidoParaEmbalar(pedido) || pedido.teste) continue;
    for (const item of pedido.itens || []) {
      if (!item.produto_id) continue;
      mapa[item.produto_id] = (mapa[item.produto_id] || 0) + item.qtd;
    }
  }
  return mapa;
}

export function rotuloVelas(n) {
  const qtd = Number(n) || 0;
  return qtd === 1 ? "1 vela" : qtd + " velas";
}

/** "há 3 h", "há 2 dias". Sem data válida, devolve vazio. */
export function tempoDesde(valor, agora) {
  const inicio = new Date(valor).getTime();
  const fim = (agora instanceof Date ? agora : new Date(agora)).getTime();
  if (Number.isNaN(inicio) || Number.isNaN(fim)) return "";
  const minutos = Math.max(0, Math.floor((fim - inicio) / 60_000));
  if (minutos < 1) return "agora";
  if (minutos < 60) return "há " + minutos + " min";
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return "há " + horas + " h";
  const dias = Math.floor(horas / 24);
  return dias === 1 ? "há 1 dia" : "há " + dias + " dias";
}

/** Situação da etiqueta no card de embalar. */
export function rotuloEtiquetaEmbalar(pedido) {
  if (!pedido) return "";
  if (pedidoManual(pedido)) return "Sem etiqueta (venda manual)";
  if (pedido.entrega_tipo === "retirada") return "Sem etiqueta (retirada)";
  const fase = rotuloMeStatus(pedido.me_status);
  if (pedido.rastreio) return "Etiqueta gerada" + (fase ? " · " + fase : "");
  if (pedido.me_order_id || pedido.etiqueta_em) return "Etiqueta em andamento" + (fase ? " · " + fase : "");
  return "Etiqueta não gerada";
}

function blocoMetodoVazio() {
  return {
    pedidos: 0,
    faturamentoCentavos: 0,
    faturamentoComTaxaCentavos: 0,
    taxasMpCentavos: 0,
    taxaAntecipacaoCentavos: 0,
    semTaxa: 0,
  };
}

function somarNoMetodo(metodo, total, taxa, antecipacao) {
  metodo.pedidos += 1;
  metodo.faturamentoCentavos += total;
  if (taxa == null) {
    metodo.semTaxa += 1;
    return;
  }
  metodo.faturamentoComTaxaCentavos += total;
  metodo.taxasMpCentavos += taxa;
  metodo.taxaAntecipacaoCentavos += antecipacao || 0;
}

function somarFinanceiroPeriodo(pedidos, de, ate) {
  const bloco = {
    faturamentoCentavos: 0,
    freteCentavos: 0,
    taxasMpCentavos: 0,
    taxaPadraoCentavos: 0,
    taxaAntecipacaoCentavos: 0,
    faturamentoComTaxaCentavos: 0,
    liquidoVelasCentavos: 0,
    liquidoMpCentavos: 0,
    semTaxa: 0,
    pix: blocoMetodoVazio(),
    cartao: blocoMetodoVazio(),
    outro: blocoMetodoVazio(),
  };
  for (const pedido of pedidos || []) {
    if (!pedidoContaVenda(pedido)) continue;
    const dia = diaSp(dataVenda(pedido));
    if (!dia || dia < de || dia > ate) continue;
    const total = pedido.total_centavos || 0;
    const frete = pedido.frete_centavos || 0;
    bloco.faturamentoCentavos += total;
    bloco.freteCentavos += frete;
    const taxa = taxaMpPedido(pedido);
    const antecipacao = taxaAntecipacaoPedido(pedido);
    const grupo = grupoFormaPagamento(pedido.forma_pagamento);
    const metodo = grupo === "pix" ? bloco.pix : grupo === "cartao" ? bloco.cartao : bloco.outro;
    somarNoMetodo(metodo, total, taxa, antecipacao);
    if (taxa == null) {
      bloco.semTaxa += 1;
      continue;
    }
    const ant = antecipacao || 0;
    bloco.faturamentoComTaxaCentavos += total;
    bloco.taxasMpCentavos += taxa;
    bloco.taxaAntecipacaoCentavos += ant;
    bloco.taxaPadraoCentavos += Math.max(0, taxa - ant);
    bloco.liquidoVelasCentavos += total - frete - taxa;
    const liquidoMp = liquidoMpPedido(pedido);
    if (liquidoMp != null) bloco.liquidoMpCentavos += liquidoMp;
  }
  return bloco;
}

export function resumoInicio(pedidos, agora) {
  const agoraData = agora instanceof Date ? agora : new Date(agora);
  const hoje = diaSp(agoraData);
  const atual = mesAtualSp(agoraData);
  const mes = periodoMes(atual.ano, atual.mes);
  const semana = semanaQueContem(hoje);
  const agoraMs = agoraData.getTime();
  const resumo = {
    aguardandoEnvio: 0,
    paraEmbalar: 0,
    velasParaEmbalar: 0,
    aguardandoPagamento: 0,
    vendasSemanaCentavos: 0,
    vendasMesCentavos: 0,
    aLiberarCentavos: 0,
    pagosSemLiquido: 0,
    semana: null,
    mes: null,
  };
  for (const pedido of pedidos || []) {
    if (!pedido || pedido.teste) continue;
    if (pedido.status === "pendente") resumo.aguardandoPagamento += 1;
    if (STATUS_AGUARDANDO_SAIDA.includes(pedido.status)) resumo.aguardandoEnvio += 1;
    if (pedidoParaEmbalar(pedido)) {
      resumo.paraEmbalar += 1;
      resumo.velasParaEmbalar += qtdVelasPedido(pedido);
    }
    if (!pedidoContaVenda(pedido)) continue;
    const dia = diaSp(dataVenda(pedido));
    const total = pedido.total_centavos || 0;
    if (dia >= semana.de && dia <= semana.ate) resumo.vendasSemanaCentavos += total;
    if (dia >= mes.de && dia <= mes.ate) resumo.vendasMesCentavos += total;
    if (!pedido.mp_liberacao_em) continue;
    const liberacao = new Date(pedido.mp_liberacao_em).getTime();
    if (Number.isNaN(liberacao) || liberacao <= agoraMs) continue;
    if (pedido.mp_liquido_centavos == null && !pedidoManual(pedido)) resumo.pagosSemLiquido += 1;
    else resumo.aLiberarCentavos += liquidoMpPedido(pedido) || 0;
  }
  resumo.semana = somarFinanceiroPeriodo(pedidos, semana.de, semana.ate);
  resumo.mes = somarFinanceiroPeriodo(pedidos, mes.de, mes.ate);
  return resumo;
}

/** Texto curto da quebra frete + taxas + líquido parcial. */
export function notaFinanceiro(bloco) {
  if (!bloco || !bloco.faturamentoCentavos) return "";
  const partes = [];
  if (bloco.semTaxa > 0) {
    partes.push(
      bloco.semTaxa === 1
        ? "líquido parcial (1 pedido sem taxa)"
        : "líquido parcial (" + bloco.semTaxa + " pedidos sem taxa)",
    );
  } else {
    partes.push("líquido " + formatarPreco(bloco.liquidoVelasCentavos).replace(/\s/g, " "));
  }
  partes.push("frete " + formatarPreco(bloco.freteCentavos).replace(/\s/g, " "));
  if (bloco.semTaxa === 0 || bloco.taxasMpCentavos > 0) {
    partes.push("taxas MP " + formatarPreco(bloco.taxasMpCentavos).replace(/\s/g, " "));
  } else {
    partes.push("taxas MP sem registro");
  }
  return partes.join(" · ");
}

/** Taxa efetiva do bloco e se a base exclui pedidos sem taxa registrada. */
export function taxaEfetivaDoBloco(bloco) {
  if (!bloco) return { texto: "", parcial: false };
  const texto = formatarTaxaEfetiva(bloco.taxasMpCentavos, bloco.faturamentoComTaxaCentavos);
  return { texto, parcial: Boolean(bloco.semTaxa) };
}

/** Linha enxuta Pix vs. Cartão para o resumo do período. */
export function notaMetodosPagamento(bloco) {
  if (!bloco) return "";
  const partes = [];
  for (const item of [
    { chave: "pix", rotulo: "Pix", metodo: bloco.pix },
    { chave: "cartao", rotulo: "Cartão", metodo: bloco.cartao },
  ]) {
    const metodo = item.metodo;
    if (!metodo || !metodo.pedidos) continue;
    const n = metodo.pedidos;
    const qtd = n + (n === 1 ? " ped." : " ped.");
    const efetiva = formatarTaxaEfetiva(metodo.taxasMpCentavos, metodo.faturamentoComTaxaCentavos);
    const taxas = metodo.faturamentoComTaxaCentavos > 0 || metodo.taxasMpCentavos > 0
      ? formatarPreco(metodo.taxasMpCentavos).replace(/\s/g, " ")
      : "sem taxa";
    partes.push(
      item.rotulo + " " + qtd
        + " · taxas " + taxas
        + (efetiva ? " · " + efetiva : ""),
    );
  }
  return partes.join(" · ");
}

function diaFinanceiroVazio() {
  return {
    liquidoVelas: 0,
    freteCentavos: 0,
    taxasMpCentavos: 0,
    taxaPadraoCentavos: 0,
    taxaAntecipacaoCentavos: 0,
    faturamentoComTaxaCentavos: 0,
    semTaxa: 0,
  };
}

export function serieVendas(pedidos, de, ate, metrica) {
  const dias = listarDias(de, ate);
  const valores = new Map(dias.map((dia) => [dia, 0]));
  const reais = new Map(dias.map((dia) => [dia, 0]));
  const financeiros = new Map(dias.map((dia) => [dia, diaFinanceiroVazio()]));
  const modo = metrica === METRICA_PEDIDOS || metrica === METRICA_VELAS ? metrica : METRICA_REAIS;
  for (const pedido of pedidos || []) {
    if (!pedidoContaVenda(pedido)) continue;
    const dia = diaSp(dataVenda(pedido));
    if (!valores.has(dia)) continue;
    const total = pedido.total_centavos || 0;
    const frete = pedido.frete_centavos || 0;
    reais.set(dia, reais.get(dia) + total);
    let parcela = total;
    if (modo === METRICA_PEDIDOS) parcela = 1;
    if (modo === METRICA_VELAS) parcela = qtdVelasPedido(pedido);
    valores.set(dia, valores.get(dia) + parcela);

    const fin = financeiros.get(dia);
    fin.freteCentavos += frete;
    const taxa = taxaMpPedido(pedido);
    if (taxa == null) {
      fin.semTaxa += 1;
      continue;
    }
    const ant = taxaAntecipacaoPedido(pedido) || 0;
    fin.faturamentoComTaxaCentavos += total;
    fin.taxasMpCentavos += taxa;
    fin.taxaAntecipacaoCentavos += ant;
    fin.taxaPadraoCentavos += Math.max(0, taxa - ant);
    fin.liquidoVelas += total - frete - taxa;
  }
  let acumulado = 0;
  let totalReais = 0;
  let totalLiquidoVelas = 0;
  const pontos = dias.map((dia) => {
    const doDia = valores.get(dia);
    const reaisDoDia = reais.get(dia);
    const fin = financeiros.get(dia);
    acumulado += doDia;
    totalReais += reaisDoDia;
    totalLiquidoVelas += fin.liquidoVelas;
    return {
      dia,
      valor: doDia,
      reais: reaisDoDia,
      acumulado,
      liquidoVelas: fin.liquidoVelas,
      freteCentavos: fin.freteCentavos,
      taxasMpCentavos: fin.taxasMpCentavos,
      taxaPadraoCentavos: fin.taxaPadraoCentavos,
      taxaAntecipacaoCentavos: fin.taxaAntecipacaoCentavos,
      faturamentoComTaxaCentavos: fin.faturamentoComTaxaCentavos,
      semTaxa: fin.semTaxa,
    };
  });
  return { de, ate, metrica: modo, pontos, totalReais, totalLiquidoVelas };
}

/** Quebra financeira de um ponto do gráfico (dia), para tooltip. */
export function detalheFinanceiroPonto(ponto) {
  if (!ponto) {
    return {
      brutoCentavos: 0,
      freteCentavos: 0,
      taxasMpCentavos: 0,
      taxaPadraoCentavos: 0,
      taxaAntecipacaoCentavos: 0,
      liquidoVelasCentavos: 0,
      semTaxa: 0,
      temAntecipacao: false,
    };
  }
  const antecipacao = ponto.taxaAntecipacaoCentavos || 0;
  return {
    brutoCentavos: ponto.reais != null ? ponto.reais : (ponto.valor || 0),
    freteCentavos: ponto.freteCentavos || 0,
    taxasMpCentavos: ponto.taxasMpCentavos || 0,
    taxaPadraoCentavos: ponto.taxaPadraoCentavos || 0,
    taxaAntecipacaoCentavos: antecipacao,
    liquidoVelasCentavos: ponto.liquidoVelas || 0,
    semTaxa: ponto.semTaxa || 0,
    temAntecipacao: antecipacao > 0,
  };
}

export function descreverPonto(ponto, metrica) {
  if (!ponto) return "";
  const dia = rotuloDia(ponto.dia);
  if (metrica === METRICA_PEDIDOS) {
    const n = ponto.valor || 0;
    return dia + " · " + n + (n === 1 ? " pedido" : " pedidos");
  }
  if (metrica === METRICA_VELAS) {
    const n = ponto.valor || 0;
    return dia + " · " + n + (n === 1 ? " vela" : " velas");
  }
  const bruto = formatarPreco(ponto.valor || 0);
  if (ponto.liquidoVelas == null) return dia + " · bruto " + bruto;
  const liquido = formatarPreco(ponto.liquidoVelas || 0);
  return dia + " · bruto " + bruto + " · líquido " + liquido;
}

export function juntarEstoque(produtos, linhas, paraEmbalar) {
  const porId = new Map();
  for (const linha of linhas || []) {
    if (linha && linha.produto_id) porId.set(linha.produto_id, linha);
  }
  return (produtos || []).map((produto) => {
    const estoque = porId.get(produto && produto.id) || {};
    const disponivel = centavosOuNulo(estoque.disponivel);
    const reservado = centavosOuNulo(estoque.reservado);
    const ordem = centavosOuNulo(produto && produto.ordem);
    return {
      id: produto && typeof produto.id === "string" ? produto.id : "",
      nome: textoOuVazio(produto && produto.nome) || (produto && produto.id) || "Vela",
      colecao: textoOuVazio(produto && produto.colecao) || COLECAO_PADRAO,
      ordem: ordem == null ? 0 : ordem,
      ativo: !produto || produto.ativo !== false,
      disponivel: disponivel == null ? 0 : disponivel,
      reservado: reservado == null ? 0 : reservado,
      paraEmbalar: paraEmbalar ? (paraEmbalar[produto && produto.id] || 0) : null,
      temLinha: Boolean(estoque && estoque.produto_id),
    };
  }).filter((vela) => vela.id);
}

export function agruparEstoque(velas) {
  const ordenadas = (velas || []).slice().sort((a, b) => {
    const colecao = a.colecao.localeCompare(b.colecao, "pt-BR");
    if (colecao) return colecao;
    if (a.ordem !== b.ordem) return a.ordem - b.ordem;
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
  const grupos = [];
  for (const vela of ordenadas) {
    const ultimo = grupos[grupos.length - 1];
    const item = { ...vela, baixo: vela.disponivel < ESTOQUE_BAIXO };
    if (!ultimo || ultimo.colecao !== vela.colecao) {
      grupos.push({ colecao: vela.colecao, itens: [item] });
    } else {
      ultimo.itens.push(item);
    }
  }
  return grupos;
}

export function rotuloDisponivel(n) {
  const qtd = Number(n) || 0;
  return qtd === 1 ? "1 disponível" : qtd + " disponíveis";
}

export function rotuloReservado(n) {
  const qtd = Number(n) || 0;
  if (qtd === 1) return "1 reservada";
  return qtd + " reservadas";
}

const TIPOS_MOVIMENTO = {
  producao: "Entrada de produção",
  ajuste: "Ajuste manual",
  venda: "Venda",
  devolucao: "Devolução",
  reserva: "Reserva",
  liberacao: "Liberação",
  saida: "Saída",
};

export const MOTIVOS_SAIDA = [
  { valor: "presente", rotulo: "Presente" },
  { valor: "amostra", rotulo: "Amostra ou divulgação" },
  { valor: "perda", rotulo: "Perda ou defeito" },
  { valor: "uso_proprio", rotulo: "Uso próprio" },
];

const ROTULO_MOTIVO_SAIDA = Object.fromEntries(MOTIVOS_SAIDA.map((item) => [item.valor, item.rotulo]));

export const FILTROS_MOVIMENTO = [
  { valor: "", rotulo: "Todos" },
  { valor: "venda", rotulo: "Vendas" },
  { valor: "saida", rotulo: "Saídas e presentes" },
  { valor: "producao", rotulo: "Produção" },
  { valor: "ajuste", rotulo: "Ajustes" },
  { valor: "devolucao", rotulo: "Devoluções" },
  { valor: "reserva", rotulo: "Reservas e liberações" },
];

const TIPOS_FILTRO_MOVIMENTO = new Set(FILTROS_MOVIMENTO.map((item) => item.valor).filter(Boolean));

export const LIMITE_MOVIMENTOS = 40;
export const TETO_MOVIMENTOS = 200;

export function rotuloMovimento(tipo, motivo) {
  if (typeof tipo !== "string") return "—";
  const chave = tipo.trim().toLowerCase();
  const base = TIPOS_MOVIMENTO[chave];
  if (!base) return "—";
  if (chave !== "saida") return base;
  const extra = typeof motivo === "string" ? ROTULO_MOTIVO_SAIDA[motivo.trim().toLowerCase()] : "";
  return extra ? base + " · " + extra : base;
}

export function textoParaQuem(mov) {
  if (!mov || typeof mov !== "object") return "";
  const para = typeof mov.destinatario === "string" ? mov.destinatario.trim() : "";
  const obs = typeof mov.observacao === "string" ? mov.observacao.trim() : "";
  if (para && obs) return "Para " + para + " · " + obs;
  if (para) return "Para " + para;
  return obs;
}

export function normalizarMovimento(row) {
  if (!row || typeof row !== "object") return null;
  const quantidade = centavosOuNulo(row.quantidade);
  const saldo = centavosOuNulo(row.saldo_disponivel);
  if (quantidade == null || saldo == null) return null;
  return {
    id: typeof row.id === "string" ? row.id : "",
    produto_id: textoOuVazio(row.produto_id),
    tipo: textoOuVazio(row.tipo),
    quantidade,
    saldo_disponivel: saldo,
    saldo_reservado: centavosOuNulo(row.saldo_reservado),
    observacao: textoOuVazio(row.observacao),
    motivo: textoOuVazio(row.motivo).toLowerCase(),
    destinatario: textoOuVazio(row.destinatario),
    produto_nome: nomeDoMovimento(row),
    pedido_id: textoOuVazio(row.pedido_id),
    pedido_codigo: codigoDoMovimento(row),
    created_at: typeof row.created_at === "string" ? row.created_at : "",
  };
}

function nomeDoMovimento(row) {
  const produto = Array.isArray(row.produtos) ? row.produtos[0] : row.produtos;
  return produto && typeof produto.nome === "string" ? produto.nome.trim() : "";
}

function codigoDoMovimento(row) {
  const pedido = Array.isArray(row.pedidos) ? row.pedidos[0] : row.pedidos;
  return pedido && typeof pedido.codigo === "string" ? pedido.codigo : "";
}

export function formatarQuantidadeMovimento(qtd) {
  if (typeof qtd !== "number" || !Number.isFinite(qtd)) return "—";
  if (qtd > 0) return "+" + qtd;
  return String(qtd);
}

export function validarEntrada(valor) {
  if (valor == null || String(valor).trim() === "") {
    return "Informe quantas velas entraram.";
  }
  if (!/^\d+$/.test(String(valor).trim())) {
    return "Informe uma quantidade inteira maior que zero.";
  }
  const n = Number(valor);
  if (n < 1 || n > 100000) return "Informe uma quantidade inteira maior que zero.";
  return "";
}

export function validarAjuste(valor) {
  if (valor == null || String(valor).trim() === "") {
    return "Informe o disponível correto.";
  }
  if (!/^\d+$/.test(String(valor).trim())) {
    return "O disponível correto é um inteiro a partir de zero.";
  }
  const n = Number(valor);
  if (n < 0 || n > 100000) return "O disponível correto é um inteiro a partir de zero.";
  return "";
}

export function validarMotivo(valor) {
  if (valor == null) return "";
  if (String(valor).trim().length > 400) return "O motivo passou de 400 caracteres.";
  return "";
}

export function validarQuantidadeSaida(valor) {
  if (valor == null || String(valor).trim() === "") return "Informe quantas velas saíram.";
  if (!/^\d+$/.test(String(valor).trim())) return "Informe uma quantidade inteira maior que zero.";
  const n = Number(valor);
  if (n < 1 || n > 100000) return "Informe uma quantidade inteira maior que zero.";
  return "";
}

export function validarMotivoSaida(valor) {
  const chave = String(valor || "").trim().toLowerCase();
  if (!ROTULO_MOTIVO_SAIDA[chave]) return "Escolha o motivo da saída.";
  return "";
}

export function validarDestinatario(valor) {
  if (valor == null || String(valor).trim() === "") return "";
  if (String(valor).trim().length > 80) return "O nome passou de 80 caracteres.";
  return "";
}

export function validarSaida(quantidade, motivo, destinatario, observacao) {
  return validarQuantidadeSaida(quantidade)
    || validarMotivoSaida(motivo)
    || validarDestinatario(destinatario)
    || validarMotivo(observacao);
}

function chaveCliente(pedido) {
  const cpf = String(pedido.cliente_cpf || "").replace(/\D/g, "");
  if (cpf.length === 11) return "cpf:" + cpf;
  const email = String(pedido.cliente_email || "").trim().toLowerCase();
  if (email) return "email:" + email;
  const tel = String(pedido.cliente_telefone || "").replace(/\D/g, "");
  if (tel) return "tel:" + tel;
  return "pedido:" + (pedido.id || "");
}

export function agruparClientes(pedidos) {
  const map = new Map();
  for (const pedido of pedidos || []) {
    if (!pedido || pedido.teste) continue;
    const chave = chaveCliente(pedido);
    let grupo = map.get(chave);
    if (!grupo) {
      grupo = { chave, pedidos: [] };
      map.set(chave, grupo);
    }
    grupo.pedidos.push(pedido);
  }
  const lista = [];
  for (const grupo of map.values()) {
    const ordenados = grupo.pedidos.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const comNome = ordenados.find((p) => p.cliente_nome);
    const comTel = ordenados.find((p) => p.cliente_telefone);
    const comEmail = ordenados.find((p) => p.cliente_email);
    const cpf = String((ordenados.find((p) => p.cliente_cpf) || {}).cliente_cpf || "").replace(/\D/g, "");
    const gastos = ordenados.filter((p) => pedidoContaVenda(p));
    const ultima = gastos.slice().sort((a, b) => String(dataVenda(b)).localeCompare(String(dataVenda(a))))[0];
    lista.push({
      chave: grupo.chave,
      cpf: cpf.length === 11 ? cpf : "",
      nome: comNome ? comNome.cliente_nome : "Sem nome",
      email: comEmail ? comEmail.cliente_email : "",
      telefone: comTel ? comTel.cliente_telefone : "",
      pedidos: ordenados,
      quantidade: ordenados.length,
      totalCentavos: gastos.reduce((soma, p) => soma + (p.total_centavos || 0), 0),
      ultimaCompra: ultima ? dataVenda(ultima) : "",
    });
  }
  lista.sort((a, b) => {
    if (a.ultimaCompra !== b.ultimaCompra) return (b.ultimaCompra || "").localeCompare(a.ultimaCompra || "");
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
  return lista;
}

export function filtrarClientes(clientes, busca) {
  const texto = String(busca || "").trim().toLowerCase();
  if (!texto) return clientes || [];
  const digitos = texto.replace(/\D/g, "");
  return (clientes || []).filter((cliente) => {
    if (cliente.nome.toLowerCase().includes(texto)) return true;
    if (cliente.email.toLowerCase().includes(texto)) return true;
    if (digitos && cliente.cpf.includes(digitos)) return true;
    if (cliente.cpf && formatarCpf(cliente.cpf).includes(texto)) return true;
    return false;
  });
}

function textoBusca(pedido) {
  const codigo = pedido.codigo || "";
  const partes = [
    pedido.cliente_nome,
    pedido.cliente_email,
    pedido.cliente_cpf,
    codigo,
    codigo ? "#" + codigo : "",
  ];
  return partes.filter(Boolean).join(" ").toLowerCase();
}

export function filtrarPedidos(linhas, filtros) {
  const f = filtros || filtrosVazios();
  const busca = String(f.busca || "").trim().toLowerCase().replace(/^#/, "");
  return (linhas || []).filter((pedido) => {
    if (!f.mostrarTestes && pedido.teste) return false;
    if (f.status && pedido.status !== f.status) return false;
    if (f.entrega === "envio" && pedido.entrega_tipo !== "envio") return false;
    if (f.entrega === "retirada" && pedido.entrega_tipo !== "retirada") return false;
    if (f.de || f.ate) {
      const dia = diaEmBrasilia(pedido.created_at);
      if (!dia) return false;
      if (f.de && dia < f.de) return false;
      if (f.ate && dia > f.ate) return false;
    }
    if (busca && !textoBusca(pedido).includes(busca)) return false;
    return true;
  });
}

export function mensagemCancelar(pedido) {
  const codigo = pedido && pedido.codigo ? "#" + pedido.codigo : "este pedido";
  return "Cancelar " + codigo + "? O estoque das velas volta pra loja.";
}

export function mensagemReembolsar(pedido) {
  const total = formatarPreco(pedido && pedido.total_centavos);
  const forma = pedido && pedido.forma_pagamento
    ? " (" + pedido.forma_pagamento + ")"
    : "";
  return "Devolver " + total + " pro cliente pelo Mercado Pago" + forma + "? Não dá pra desfazer.";
}

export function mensagemJaReembolsado() {
  return "O Mercado Pago informa que esse pagamento já foi reembolsado. Deseja marcar o pedido como reembolsado mesmo assim?";
}

export function mensagemApagarTeste(pedido) {
  const codigo = pedido && pedido.codigo ? "#" + pedido.codigo : "este pedido";
  return "Apagar " + codigo + "? Só pedidos de teste somem, e não tem volta.";
}

export function mensagemDeEntrada(status, body) {
  const codigo = body && (body.error_code || body.code);
  if (status === 429 || codigo === "over_request_rate_limit") {
    return "Muitas tentativas. Espere um pouco e tente de novo.";
  }
  if (codigo === "invalid_credentials" || codigo === "invalid_grant") {
    return "E-mail ou senha não conferem.";
  }
  if (codigo === "email_not_confirmed") {
    return "Este e-mail ainda não foi confirmado.";
  }
  return "Não foi possível entrar. Tente de novo.";
}

export function mensagemDePedidos(status, body) {
  const codigo = body && body.code;
  if (status === 401 && codigo === "42501") {
    return "A leitura dos pedidos foi recusada. A migration do painel precisa estar aplicada.";
  }
  if (status === 401 || status === 403) {
    return "A sessão expirou. Entre de novo.";
  }
  return "Não foi possível carregar os pedidos.";
}

export function mensagemDeAcao(corpo, fallback) {
  if (corpo && typeof corpo.mensagem === "string" && corpo.mensagem.trim()) {
    return corpo.mensagem.trim();
  }
  const erro = corpo && typeof corpo.erro === "string" ? corpo.erro : "";
  if (erro === "nao_autorizado" || erro === "sessao") return "A sessão expirou. Entre de novo.";
  if (erro === "nao_encontrado") return "Não achei esse pedido.";
  if (erro === "produto_ausente") return "Não achei essa vela no estoque.";
  if (erro === "produto_invalido") return "Essa vela não serve para o ajuste.";
  if (erro === "quantidade_invalida") return "Informe uma quantidade inteira maior que zero.";
  if (erro === "ficaria_negativo") return "O disponível não pode ficar negativo.";
  if (erro === "motivo_invalido") return "Escolha o motivo da saída.";
  if (erro === "destinatario_longo") return "O nome passou de 80 caracteres.";
  if (erro === "motivo_longo") return "O motivo passou de 400 caracteres.";
  if (erro === "cpf_invalido") return "Esse CPF não é válido. Confira os números.";
  if (erro === "nao_teste") return "Pedido real não pode ser apagado.";
  if (erro === "use_reembolso") return "Reembolso passa pelo Mercado Pago, não pela troca de status.";
  if (erro === "nao_embalavel") return "Só pedido pago, ainda não enviado, pode ser marcado como embalado.";
  if (erro === "status_invalido") return "Esse status não é aceito.";
  if (erro === "chave_invalida") return "Não consegui identificar esta venda. Feche o formulário e abra de novo.";
  if (erro === "nome_invalido") return "Informe o nome do cliente.";
  if (erro === "email_invalido") return "Esse e-mail não parece válido.";
  if (erro === "telefone_invalido") return ERRO_TELEFONE;
  if (erro === "notas_longas") return "As observações passaram de 1000 caracteres.";
  if (erro === "forma_invalida") return "Escolha a forma de pagamento.";
  if (erro === "entrega_invalida") return "Escolha o tipo de entrega.";
  if (erro === "data_futura") return "A data não pode ser no futuro.";
  if (erro === "data_antiga") return "A data passou de um ano atrás.";
  if (erro === "itens_invalidos") return "Informe a quantidade de pelo menos uma vela.";
  if (erro === "valor_invalido") return "Informe o valor total em reais, por exemplo 110,00.";
  if (erro === "estoque") {
    const nome = corpo && typeof corpo.produto_nome === "string" ? corpo.produto_nome : "essa vela";
    const disp = corpo && Number.isFinite(Number(corpo.disponivel)) ? Number(corpo.disponivel) : null;
    if (disp == null) return "Estoque insuficiente de " + nome + ".";
    return disp < 1
      ? "Não há " + nome + " disponível no estoque."
      : "Só há " + rotuloDisponivel(disp) + " de " + nome + ".";
  }
  if (erro === "mp_recusou") return "O Mercado Pago recusou o reembolso.";
  if (erro === "ja_reembolsado") {
    return "O Mercado Pago informa que esse pagamento já foi reembolsado.";
  }
  if (erro === "sem_pagamento" || erro === "sem_order") {
    return corpo && corpo.mensagem ? corpo.mensagem : "Não dá para reembolsar este pedido.";
  }
  return fallback || "Não foi possível concluir.";
}

/** O gateway do Supabase e o PostgREST respondem 401 com texto em inglês, sem o campo erro. */
export function mensagemDeResposta(resposta, fallback) {
  const corpo = resposta && resposta.body;
  const codigo = corpo && typeof corpo.code === "string" ? corpo.code : "";
  if ((resposta && resposta.status === 401) || /^UNAUTHORIZED/i.test(codigo)) {
    return "A sessão expirou. Entre de novo.";
  }
  return mensagemDeAcao(corpo, fallback);
}

export function sessaoPrecisaRenovar(sessao, agoraMs) {
  if (!sessao || typeof sessao.expires_at !== "number") return true;
  return sessao.expires_at * 1000 <= agoraMs + FOLGA_MS;
}

export function montarSessao(corpo, agoraMs) {
  if (!corpo || typeof corpo !== "object") return null;
  const user = corpo.user && typeof corpo.user === "object" ? corpo.user : {};
  const email = typeof user.email === "string" ? user.email : "";
  if (typeof corpo.access_token !== "string" || typeof corpo.refresh_token !== "string") return null;
  if (!emailEhAdmin(email)) return null;
  const expiresAt = typeof corpo.expires_at === "number"
    ? corpo.expires_at
    : typeof corpo.expires_in === "number"
      ? Math.floor(agoraMs / 1000) + corpo.expires_in
      : 0;
  if (!expiresAt) return null;
  return {
    access_token: corpo.access_token,
    refresh_token: corpo.refresh_token,
    expires_at: expiresAt,
    email: email.trim().toLowerCase(),
  };
}

export function lerSessao(storage) {
  try {
    const bruto = storage.getItem(CHAVE_SESSAO);
    if (!bruto) return null;
    const dados = JSON.parse(bruto);
    const sessao = montarSessao(
      {
        access_token: dados.access_token,
        refresh_token: dados.refresh_token,
        expires_at: dados.expires_at,
        user: { email: dados.email },
      },
      0,
    );
    return sessao;
  } catch (_err) {
    return null;
  }
}

export function gravarSessao(storage, sessao) {
  storage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
}

export function limparSessao(storage) {
  storage.removeItem(CHAVE_SESSAO);
}

export function cabecalhos(config, token) {
  return {
    apikey: config.anonKey,
    Authorization: "Bearer " + (token || config.anonKey),
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

async function lerCorpo(res) {
  try {
    return await res.json();
  } catch (_err) {
    return null;
  }
}

export async function entrar(config, email, senha, fetchImpl, agoraMs) {
  let res;
  try {
    res = await fetchImpl(config.url + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: cabecalhos(config),
      body: JSON.stringify({ email: email.trim(), password: senha }),
    });
  } catch (_err) {
    return { ok: false, mensagem: "Não consegui falar com o servidor. Tente de novo." };
  }
  const corpo = await lerCorpo(res);
  if (!res.ok) return { ok: false, mensagem: mensagemDeEntrada(res.status, corpo) };
  const sessao = montarSessao(corpo, agoraMs);
  if (sessao) return { ok: true, sessao };
  const emailConta = corpo && corpo.user && typeof corpo.user.email === "string" ? corpo.user.email : "";
  const token = corpo && typeof corpo.access_token === "string" ? corpo.access_token : "";
  if (token) await sair(config, token, fetchImpl);
  if (emailConta && !emailEhAdmin(emailConta)) {
    return { ok: false, mensagem: "Esta conta não administra a loja." };
  }
  return { ok: false, mensagem: "Não foi possível entrar. Tente de novo." };
}

export async function renovar(config, sessao, fetchImpl, agoraMs) {
  let res;
  try {
    res = await fetchImpl(config.url + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: cabecalhos(config),
      body: JSON.stringify({ refresh_token: sessao.refresh_token }),
    });
  } catch (_err) {
    return { ok: false, rede: true };
  }
  const corpo = await lerCorpo(res);
  if (!res.ok) return { ok: false };
  const nova = montarSessao(corpo, agoraMs);
  if (!nova) return { ok: false };
  return { ok: true, sessao: nova };
}

export async function sair(config, accessToken, fetchImpl) {
  try {
    await fetchImpl(config.url + "/auth/v1/logout", {
      method: "POST",
      headers: cabecalhos(config, accessToken),
      body: JSON.stringify({ scope: "global" }),
    });
  } catch (_err) {
    // A sessão local sai mesmo se o servidor não responder.
  }
}

async function buscarListaPedidos(config, accessToken, fetchImpl, signal, extras = {}) {
  const tentar = async (select) => {
    const query = new URLSearchParams({
      select,
      order: extras.order || "created_at.desc",
    });
    if (extras.status) query.set("status", extras.status);
    let res;
    try {
      res = await fetchImpl(config.url + "/rest/v1/pedidos?" + query.toString(), {
        headers: cabecalhos(config, accessToken),
        signal,
      });
    } catch (err) {
      if (err && err.name === "AbortError") return { ok: false, abortado: true };
      return { ok: false, rede: true };
    }
    const corpo = await lerCorpo(res);
    if (!res.ok) return { ok: false, status: res.status, body: corpo };
    if (!Array.isArray(corpo)) return { ok: false, status: res.status, body: corpo };
    return { ok: true, linhas: corpo };
  };

  let resposta = await tentar(SELECT_PEDIDOS);
  if (!resposta.ok && !resposta.rede && !resposta.abortado
      && selectPedidosPareceSemAntecipacao(resposta.status, resposta.body)) {
    resposta = await tentar(SELECT_PEDIDOS_SEM_ANTECIPACAO);
  }
  if (!resposta.ok && !resposta.rede && !resposta.abortado
      && selectPedidosPareceSemCupom(resposta.status, resposta.body)) {
    resposta = await tentar(SELECT_PEDIDOS_SEM_CUPOM);
  }
  if (!resposta.ok && !resposta.rede && !resposta.abortado
      && (selectPedidosPareceSemAntecipacao(resposta.status, resposta.body)
        || selectPedidosPareceSemCupom(resposta.status, resposta.body))) {
    resposta = await tentar(SELECT_PEDIDOS_BASE);
  }
  if (!resposta.ok) return resposta;
  return { ok: true, linhas: resposta.linhas.map(normalizarPedido).filter(Boolean) };
}

export async function listarPedidos(config, accessToken, fetchImpl, signal) {
  return buscarListaPedidos(config, accessToken, fetchImpl, signal);
}

export async function listarHistorico(config, accessToken, pedidoId, fetchImpl, signal) {
  const query = new URLSearchParams({
    select: "id,pedido_id,status,origem,evento,created_at",
    pedido_id: "eq." + pedidoId,
    order: "created_at.asc",
  });
  let res;
  try {
    res = await fetchImpl(config.url + "/rest/v1/pedido_status_historico?" + query.toString(), {
      headers: cabecalhos(config, accessToken),
      signal,
    });
  } catch (err) {
    if (err && err.name === "AbortError") return { ok: false, abortado: true };
    return { ok: false, rede: true };
  }
  const corpo = await lerCorpo(res);
  if (!res.ok) return { ok: false, status: res.status, body: corpo };
  if (!Array.isArray(corpo)) return { ok: false, status: res.status, body: corpo };
  return { ok: true, linhas: corpo.map(normalizarHistorico).filter(Boolean) };
}

async function chamarRpc(config, accessToken, nome, corpo, fetchImpl) {
  let res;
  try {
    res = await fetchImpl(config.url + "/rest/v1/rpc/" + nome, {
      method: "POST",
      headers: cabecalhos(config, accessToken),
      body: JSON.stringify(corpo),
    });
  } catch (_err) {
    return { ok: false, rede: true };
  }
  const data = await lerCorpo(res);
  if (!res.ok) return { ok: false, status: res.status, body: data };
  if (data && data.ok === false) return { ok: false, status: res.status, body: data };
  return { ok: true, body: data };
}

export async function alterarStatusPedido(config, accessToken, pedidoId, status, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_alterar_status_pedido", {
    p_pedido_id: pedidoId,
    p_status: status,
    p_origem: "admin",
  }, fetchImpl);
}

export async function marcarEmbalado(config, accessToken, pedidoId, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_marcar_embalado", {
    p_pedido_id: pedidoId,
  }, fetchImpl);
}

export async function desfazerEmbalado(config, accessToken, pedidoId, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_desfazer_embalado", {
    p_pedido_id: pedidoId,
  }, fetchImpl);
}

/** Pedidos pagos ainda no ateliê, embalados ou não. Quem separa é pedidoParaEmbalar. */
export async function listarPedidosParaEmbalar(config, accessToken, fetchImpl, signal) {
  return buscarListaPedidos(config, accessToken, fetchImpl, signal, {
    status: "in.(" + STATUS_PARA_EMBALAR.join(",") + ")",
    order: "pago_em.asc",
  });
}

export async function salvarNotasPedido(config, accessToken, pedidoId, notas, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_salvar_notas_pedido", {
    p_pedido_id: pedidoId,
    p_notas: notas,
  }, fetchImpl);
}

export async function salvarCpfPedido(config, accessToken, pedidoId, cpf, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_salvar_cpf_pedido", {
    p_pedido_id: pedidoId,
    p_cpf: cpf,
  }, fetchImpl);
}

export async function apagarPedidoTeste(config, accessToken, pedidoId, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_apagar_pedido_teste", {
    p_pedido_id: pedidoId,
  }, fetchImpl);
}

export async function confirmarReembolso(config, accessToken, pedidoId, origem, fetchImpl) {
  const corpo = { p_pedido_id: pedidoId };
  if (origem) corpo.p_origem = origem;
  return chamarRpc(config, accessToken, "admin_confirmar_reembolso", corpo, fetchImpl);
}

export const FORMAS_PAGAMENTO_MANUAL = ["Pix direto", "Dinheiro", "Cartão maquininha", "Outro"];

export const ENTREGAS_MANUAL = [
  { valor: "combinada", rotulo: "Entrega combinada" },
  { valor: "retirada", rotulo: "Retirada" },
  { valor: "envio", rotulo: "Envio" },
];

export const LIMITE_VELAS_VENDA = 99;
export const LIMITE_DIAS_VENDA_PASSADA = 366;
const TOTAL_MAXIMO_VENDA_CENTAVOS = 10_000_000;

/** Espelha public.calcular_preco_centavos: 1 = R$ 60, 2 = R$ 110, a cada 3 soma R$ 150. */
export function precoSugeridoCentavos(qtd) {
  const n = Number(qtd);
  if (!Number.isInteger(n) || n < 1) return 0;
  const trios = Math.floor(n / 3);
  const resto = n % 3;
  return trios * 15000 + (resto === 0 ? 0 : resto === 1 ? 6000 : 11000);
}

export function reaisParaCampo(centavos) {
  if (typeof centavos !== "number" || !Number.isFinite(centavos) || centavos < 0) return "";
  const inteiro = Math.floor(centavos / 100);
  const resto = String(Math.round(centavos % 100)).padStart(2, "0");
  return inteiro + "," + resto;
}

/** "110", "110,5", "R$ 1.234,50" → centavos. Vazio ou fora do formato → null. */
export function lerReais(texto) {
  const limpo = String(texto == null ? "" : texto)
    .replace(/R\$/gi, "")
    .replace(/\s/g, "");
  if (!limpo) return null;
  let normal = limpo;
  if (normal.includes(",")) {
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(normal)) return null;
    normal = normal.replace(/\./g, "").replace(",", ".");
  } else if (!/^\d+(\.\d{1,2})?$/.test(normal)) {
    return null;
  }
  const valor = Number(normal);
  if (!Number.isFinite(valor)) return null;
  return Math.round(valor * 100);
}

export function gerarChaveVenda(cripto) {
  const c = cripto || (typeof globalThis !== "undefined" ? globalThis.crypto : null);
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === "function") c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

function quantidadeDoCampo(valor) {
  const texto = String(valor == null ? "" : valor).trim();
  if (!texto) return { n: 0 };
  if (!/^\d{1,3}$/.test(texto)) return { erro: true };
  return { n: Number(texto) };
}

export function totalVelasRascunho(quantidades) {
  let total = 0;
  for (const valor of Object.values(quantidades || {})) {
    const lida = quantidadeDoCampo(valor);
    if (!lida.erro) total += lida.n;
  }
  return total;
}

export function rascunhoVendaVazio(velas, agora, chave) {
  const quantidades = {};
  for (const vela of velas || []) quantidades[vela.id] = "";
  return {
    chave: chave || gerarChaveVenda(),
    quantidades,
    nome: "",
    telefone: "",
    email: "",
    observacoes: "",
    total: "",
    totalEditado: false,
    forma: FORMAS_PAGAMENTO_MANUAL[0],
    entrega: ENTREGAS_MANUAL[0].valor,
    data: diaSp(agora instanceof Date ? agora : new Date(agora)),
  };
}

/**
 * Confere o formulário de venda manual e monta o corpo da RPC. O servidor
 * confere tudo de novo. Aqui só se evita a ida e volta por erro de digitação.
 */
export function validarVendaManual(rascunho, velas, agora) {
  const erros = {};
  const hoje = diaSp(agora instanceof Date ? agora : new Date(agora));
  const itens = [];
  let totalVelas = 0;
  for (const vela of velas || []) {
    const lida = quantidadeDoCampo(rascunho.quantidades && rascunho.quantidades[vela.id]);
    if (lida.erro || lida.n > LIMITE_VELAS_VENDA) {
      erros.velas = "Use números inteiros, de 0 a " + LIMITE_VELAS_VENDA + ".";
      continue;
    }
    if (lida.n < 1) continue;
    if (vela.disponivel != null && lida.n > vela.disponivel) {
      erros.velas = vela.disponivel < 1
        ? "Não há " + vela.nome + " disponível no estoque."
        : "Só há " + rotuloDisponivel(vela.disponivel) + " de " + vela.nome + ".";
      continue;
    }
    itens.push({ produto_id: vela.id, qtd: lida.n });
    totalVelas += lida.n;
  }
  if (!erros.velas && totalVelas < 1) erros.velas = "Informe a quantidade de pelo menos uma vela.";
  if (!erros.velas && totalVelas > LIMITE_VELAS_VENDA) {
    erros.velas = "A venda passa de " + LIMITE_VELAS_VENDA + " velas.";
  }

  const nome = String(rascunho.nome || "").trim();
  if (nome.length < 2) erros.nome = "Informe o nome do cliente.";
  else if (nome.length > 120) erros.nome = "O nome passou de 120 caracteres.";

  const telefone = digitosDe(rascunho.telefone);
  // A RPC em produção aceita 10 a 13 dígitos. Argentina (+54 9…) tem 13;
  // EUA (+1) tem 11. 14 ou 15 (teto do E.164) ficam de fora até a função mudar.
  if (telefone && (telefone.length < 10 || telefone.length > 13)) {
    erros.telefone = ERRO_TELEFONE;
  }

  const email = String(rascunho.email || "").trim().toLowerCase();
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120)) {
    erros.email = "Esse e-mail não parece válido.";
  }

  const observacoes = String(rascunho.observacoes || "").trim();
  if (observacoes.length > 1000) erros.observacoes = "As observações passaram de 1000 caracteres.";

  const centavos = lerReais(rascunho.total);
  if (centavos == null || centavos < 1 || centavos > TOTAL_MAXIMO_VENDA_CENTAVOS) {
    erros.total = "Informe o valor total em reais, por exemplo 110,00.";
  }

  if (!FORMAS_PAGAMENTO_MANUAL.includes(rascunho.forma)) erros.forma = "Escolha a forma de pagamento.";
  if (!ENTREGAS_MANUAL.some((e) => e.valor === rascunho.entrega)) erros.entrega = "Escolha o tipo de entrega.";

  const data = String(rascunho.data || "").trim();
  if (data) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      erros.data = "Informe a data da venda.";
    } else if (data > hoje) {
      erros.data = "A data não pode ser no futuro.";
    } else if (data < somarDias(hoje, -LIMITE_DIAS_VENDA_PASSADA)) {
      erros.data = "A data passou de um ano atrás.";
    }
  }

  if (Object.keys(erros).length) return { ok: false, erros };
  return {
    ok: true,
    erros: {},
    corpo: {
      p_itens: itens,
      p_cliente_nome: nome,
      p_total_centavos: centavos,
      p_forma_pagamento: rascunho.forma,
      p_entrega: rascunho.entrega,
      p_data: data || hoje,
      p_cliente_telefone: telefone || null,
      p_cliente_email: email || null,
      p_observacoes: observacoes || null,
      p_idempotency_key: rascunho.chave,
    },
  };
}

export async function registrarVendaManual(config, accessToken, corpo, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_registrar_venda_manual", corpo, fetchImpl);
}

export function mensagemVendaRegistrada(body) {
  const codigo = body && typeof body.codigo === "string" && body.codigo ? "#" + body.codigo : "A venda";
  if (body && body.ja === true) {
    return codigo + " já estava registrada. O estoque não foi baixado de novo.";
  }
  let texto = codigo + " registrada como paga. O estoque das velas foi baixado.";
  if (body && body.aviso === "reserva_em_risco") {
    texto += " Atenção: há reserva do checkout maior que o estoque que sobrou. Confira a página Estoque.";
  }
  return texto;
}

async function lerTabela(config, accessToken, caminho, fetchImpl, signal) {
  let res;
  try {
    res = await fetchImpl(config.url + caminho, {
      headers: cabecalhos(config, accessToken),
      signal,
    });
  } catch (err) {
    if (err && err.name === "AbortError") return { ok: false, abortado: true };
    return { ok: false, rede: true };
  }
  const corpo = await lerCorpo(res);
  if (!res.ok) return { ok: false, status: res.status, body: corpo };
  if (!Array.isArray(corpo)) return { ok: false, status: res.status, body: corpo };
  return { ok: true, linhas: corpo };
}

export function mensagemDeLeitura(status, body, recurso) {
  const codigo = body && body.code;
  if (status === 401 && codigo === "42501") {
    return "A leitura " + recurso + " foi recusada. A migration do painel precisa estar aplicada.";
  }
  if (status === 401 || status === 403) return "A sessão expirou. Entre de novo.";
  return "Não foi possível carregar " + recurso + ".";
}

export async function listarProdutos(config, accessToken, fetchImpl, signal) {
  return lerTabela(
    config,
    accessToken,
    "/rest/v1/produtos?select=id,nome,colecao,ordem,ativo&order=ordem.asc",
    fetchImpl,
    signal,
  );
}

export async function listarLinhasEstoque(config, accessToken, fetchImpl, signal) {
  return lerTabela(
    config,
    accessToken,
    "/rest/v1/estoque?select=produto_id,disponivel,reservado,updated_at",
    fetchImpl,
    signal,
  );
}

const CAMPOS_MOVIMENTO = "id,produto_id,tipo,motivo,destinatario,quantidade,saldo_disponivel,saldo_reservado,observacao,pedido_id,created_at,pedidos(codigo)";

export function limiteMovimentos(filtro) {
  let limite = Number(filtro && filtro.limite);
  if (!Number.isFinite(limite) || limite < 1) limite = LIMITE_MOVIMENTOS;
  return Math.min(Math.floor(limite), TETO_MOVIMENTOS);
}

export function consultaMovimentos(filtro) {
  const bruto = filtro || {};
  const tipo = TIPOS_FILTRO_MOVIMENTO.has(bruto.tipo) ? bruto.tipo : "";
  const produto = typeof bruto.produtoId === "string" ? bruto.produtoId.trim() : "";
  const limite = limiteMovimentos(bruto);
  const params = new URLSearchParams();
  params.set("select", CAMPOS_MOVIMENTO + ",produtos(nome)");
  params.set("order", "created_at.desc");
  params.set("limit", String(limite + 1));
  if (tipo === "reserva") params.set("tipo", "in.(reserva,liberacao)");
  else if (tipo) params.set("tipo", "eq." + tipo);
  if (produto && /^[a-z0-9_-]{1,64}$/i.test(produto)) params.set("produto_id", "eq." + produto);
  return "/rest/v1/estoque_movimentos?" + params.toString();
}

export async function listarMovimentos(config, accessToken, produtoId, fetchImpl, signal) {
  const query = new URLSearchParams({
    select: CAMPOS_MOVIMENTO,
    produto_id: "eq." + produtoId,
    order: "created_at.desc",
  });
  const resposta = await lerTabela(
    config,
    accessToken,
    "/rest/v1/estoque_movimentos?" + query.toString(),
    fetchImpl,
    signal,
  );
  if (!resposta.ok) return resposta;
  return { ok: true, linhas: resposta.linhas.map(normalizarMovimento).filter(Boolean) };
}

export async function listarMovimentosGerais(config, accessToken, filtro, fetchImpl, signal) {
  const limite = limiteMovimentos(filtro);
  const resposta = await lerTabela(
    config,
    accessToken,
    consultaMovimentos(filtro),
    fetchImpl,
    signal,
  );
  if (!resposta.ok) return resposta;
  const linhas = resposta.linhas.map(normalizarMovimento).filter(Boolean);
  const temMais = linhas.length > limite;
  return { ok: true, linhas: temMais ? linhas.slice(0, limite) : linhas, temMais };
}

export function mensagemDeMovimentos(status, body) {
  const codigo = body && body.code;
  if (codigo === "42703" || codigo === "PGRST204") {
    return "A migration de saídas ainda não foi aplicada. A lista espera as colunas novas.";
  }
  return mensagemDeLeitura(status, body, "dos movimentos");
}

export async function entradaProducao(config, accessToken, produtoId, quantidade, observacao, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_entrada_producao", {
    p_produto_id: produtoId,
    p_quantidade: quantidade,
    p_observacao: observacao || "",
  }, fetchImpl);
}

export async function ajusteEstoque(config, accessToken, produtoId, disponivel, observacao, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_ajuste_estoque", {
    p_produto_id: produtoId,
    p_disponivel: disponivel,
    p_observacao: observacao || "",
  }, fetchImpl);
}

export async function registrarSaida(config, accessToken, produtoId, quantidade, motivo, destinatario, observacao, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_registrar_saida", {
    p_produto_id: produtoId,
    p_quantidade: quantidade,
    p_motivo: motivo,
    p_destinatario: destinatario || "",
    p_observacao: observacao || "",
  }, fetchImpl);
}

export async function chamarEtiquetas(config, accessToken, corpo, fetchImpl) {
  let res;
  try {
    res = await fetchImpl(config.url + "/functions/v1/etiquetas-melhor-envio", {
      method: "POST",
      headers: cabecalhos(config, accessToken),
      body: JSON.stringify(corpo),
    });
  } catch (_err) {
    return { ok: false, rede: true };
  }
  const data = await lerCorpo(res);
  if (!res.ok || (data && data.ok === false)) {
    return { ok: false, status: res.status, body: data };
  }
  return { ok: true, body: data };
}

export async function notificarCliente(config, accessToken, pedidoId, evento, fetchImpl) {
  let res;
  try {
    res = await fetchImpl(config.url + "/functions/v1/notificar-cliente", {
      method: "POST",
      headers: cabecalhos(config, accessToken),
      body: JSON.stringify({ pedido_id: pedidoId, evento }),
    });
  } catch (_err) {
    return { ok: false, rede: true };
  }
  const data = await lerCorpo(res);
  if (!res.ok || (data && data.ok === false)) {
    return { ok: false, status: res.status, body: data };
  }
  return { ok: true, body: data };
}

export function rotuloTipoAviso(tipo) {
  return ROTULOS_AVISO[tipo] || "Aviso";
}

export function normalizarAviso(row) {
  if (!row || typeof row !== "object") return null;
  const id = typeof row.id === "string" ? row.id.trim().toLowerCase() : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return null;
  if (!ROTULOS_AVISO[row.tipo]) return null;
  const mensagem = typeof row.mensagem === "string" ? row.mensagem.trim() : "";
  if (!mensagem || mensagem.length > 500) return null;
  const created = typeof row.created_at === "string" ? row.created_at : "";
  if (!created || Number.isNaN(new Date(created).getTime())) return null;
  return {
    id,
    tipo: row.tipo,
    mensagem,
    resolvido: row.resolvido === true,
    created_at: created,
  };
}

export async function listarAvisos(config, accessToken, fetchImpl, signal) {
  const resposta = await lerTabela(
    config,
    accessToken,
    "/rest/v1/avisos?select=id,tipo,mensagem,resolvido,created_at&order=resolvido.asc,created_at.desc&limit=80",
    fetchImpl,
    signal,
  );
  if (!resposta.ok) return resposta;
  return { ok: true, linhas: resposta.linhas.map(normalizarAviso).filter(Boolean) };
}

export function normalizarCupom(row) {
  if (!row || typeof row !== "object") return null;
  const id = typeof row.id === "string" ? row.id : "";
  const codigo = textoOuVazio(row.codigo).toUpperCase();
  if (!id || !codigo) return null;
  const percentual = Number(row.percentual);
  const usos = Number(row.usos);
  const maxUsos = row.max_usos == null || row.max_usos === "" ? null : Number(row.max_usos);
  const maxVelas = row.max_velas == null || row.max_velas === "" ? null : Number(row.max_velas);
  return {
    id,
    codigo,
    percentual: Number.isFinite(percentual) ? percentual : 0,
    max_usos: Number.isFinite(maxUsos) && maxUsos >= 1 ? maxUsos : null,
    max_velas: Number.isFinite(maxVelas) && maxVelas >= 1 ? maxVelas : null,
    usos: Number.isFinite(usos) && usos >= 0 ? usos : 0,
    expira_em: typeof row.expira_em === "string" ? row.expira_em : "",
    um_por_cliente: row.um_por_cliente === true,
    ativo: row.ativo !== false,
    criado_em: typeof row.criado_em === "string" ? row.criado_em : "",
    atualizado_em: typeof row.atualizado_em === "string" ? row.atualizado_em : "",
  };
}

export function rotuloDescontoCupom(percentual, maxVelas) {
  const pct = Number(percentual);
  if (!Number.isFinite(pct) || pct < 1) return "";
  const limite = maxVelas == null || maxVelas === "" ? null : Number(maxVelas);
  if (Number.isFinite(limite) && limite >= 1) {
    return pct + "% em até " + limite + (limite === 1 ? " vela fora do combo" : " velas fora do combo");
  }
  return pct + "% no combo";
}

export {
  calcularPrecoCentavos,
  linhasDescontoExibicao,
  linhasDescontoDoPedido,
  linhasDescontoPedido,
} from "./cupom-desconto.mjs";

export function metaCupomPorCodigo(cupons, codigo) {
  const alvo = typeof codigo === "string" ? codigo.trim().toUpperCase() : "";
  if (!alvo || !Array.isArray(cupons)) return null;
  return cupons.find((item) => item && item.codigo === alvo) || null;
}

export function resumoCupons(linhas) {
  const n = linhas.length;
  const ativos = linhas.filter((linha) => linha.ativo).length;
  const base = n === 1 ? "1 cupom" : n + " cupons";
  if (!n) return "Nenhum cupom ainda.";
  return base + ", " + ativos + (ativos === 1 ? " ativo." : " ativos.");
}

export async function listarCupons(config, accessToken, fetchImpl, signal) {
  const resposta = await lerTabela(
    config,
    accessToken,
    "/rest/v1/cupons?select=id,codigo,percentual,max_usos,max_velas,usos,expira_em,um_por_cliente,ativo,criado_em,atualizado_em&order=criado_em.desc&limit=200",
    fetchImpl,
    signal,
  );
  if (!resposta.ok) return resposta;
  return { ok: true, linhas: resposta.linhas.map(normalizarCupom).filter(Boolean) };
}

export async function criarCupom(config, accessToken, dados, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_criar_cupom", {
    p_codigo: dados.codigo,
    p_percentual: dados.percentual,
    p_max_usos: dados.max_usos,
    p_max_velas: dados.max_velas,
    p_expira_em: dados.expira_em,
    p_um_por_cliente: dados.um_por_cliente,
    p_ativo: dados.ativo,
  }, fetchImpl);
}

export async function atualizarCupom(config, accessToken, dados, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_atualizar_cupom", {
    p_id: dados.id,
    p_codigo: dados.codigo,
    p_percentual: dados.percentual,
    p_max_usos: dados.max_usos,
    p_limpar_max_usos: dados.limpar_max_usos === true,
    p_max_velas: dados.max_velas,
    p_limpar_max_velas: dados.limpar_max_velas === true,
    p_expira_em: dados.expira_em,
    p_limpar_expira_em: dados.limpar_expira_em === true,
    p_um_por_cliente: dados.um_por_cliente,
    p_ativo: dados.ativo,
  }, fetchImpl);
}

export function mensagemDeCupom(erro) {
  if (erro === "codigo") return "Use um código com letras, números, hífen ou underline.";
  if (erro === "codigo_duplicado") return "Já existe um cupom com esse código.";
  if (erro === "percentual") return "O percentual precisa ser de 1 a 100.";
  if (erro === "max_usos") return "O limite de usos precisa ser pelo menos 1 e não pode ser menor que os usos atuais.";
  if (erro === "max_velas") return "O limite de velas precisa ser de 1 a 99, ou vazio.";
  if (erro === "nao_encontrado") return "Esse cupom não está mais na lista.";
  if (erro === "nao_autorizado") return "Sua sessão não tem permissão para isso.";
  return "Não consegui salvar o cupom. Tente de novo.";
}

/** Campo date (YYYY-MM-DD) a partir de timestamptz, no fuso de São Paulo. */
export function dataCampoDeIso(valor) {
  if (!valor) return "";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(data);
  const y = partes.find((p) => p.type === "year")?.value;
  const m = partes.find((p) => p.type === "month")?.value;
  const d = partes.find((p) => p.type === "day")?.value;
  if (!y || !m || !d) return "";
  return y + "-" + m + "-" + d;
}

/** Fim do dia em São Paulo → timestamptz ISO para a RPC. */
export function isoFimDoDiaSp(yyyyMmDd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(yyyyMmDd || "").trim());
  if (!m) return null;
  const iso = m[1] + "-" + m[2] + "-" + m[3] + "T23:59:59.999-03:00";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return null;
  return data.toISOString();
}

export async function resolverAviso(config, accessToken, avisoId, resolvido, fetchImpl) {
  return chamarRpc(config, accessToken, "admin_resolver_aviso", {
    p_id: avisoId,
    p_resolvido: resolvido,
  }, fetchImpl);
}

export async function dispararAvisos(config, accessToken, fetchImpl) {
  try {
    await fetchImpl(config.url + "/functions/v1/despachar-avisos", {
      method: "POST",
      headers: cabecalhos(config, accessToken),
      body: "{}",
    });
  } catch (_err) {
    // A linha continua pendente. A manutenção diária tenta de novo.
  }
}

export const VELAS_FEEDBACK = ["Acolher", "Despertar", "Permanecer", "Não lembro"];

export const SHARES_FEEDBACK = [
  { id: "nome", rotulo: "Sim, com meu nome", curto: "Com nome" },
  { id: "anonimo", rotulo: "Sim, anônimo", curto: "Anônimo" },
  { id: "nao", rotulo: "Não", curto: "Não" },
];

export const PERGUNTAS_FEEDBACK = [
  { campo: "sensacao", titulo: "Como você sentiu a vela na pele?" },
  { campo: "mudaria", titulo: "O que você mudaria ou sentiu falta?" },
  {
    campo: "depoimento",
    titulo: "Se fosse contar pra uma amiga sobre o seu ritual com a Foveō, o que você diria?",
  },
];

const UUID_RESPOSTA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function lerMostrarTestesRespostas(storage) {
  try {
    return storage.getItem(CHAVE_RESPOSTAS_TESTES) === "1";
  } catch (_err) {
    return false;
  }
}

export function gravarMostrarTestesRespostas(storage, mostrar) {
  try {
    storage.setItem(CHAVE_RESPOSTAS_TESTES, mostrar ? "1" : "0");
  } catch (_err) {
    // Sessão privada pode recusar.
  }
}

export function validarPeriodoFeedback(de, ate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(de || "") || !/^\d{4}-\d{2}-\d{2}$/.test(ate || "")) {
    return "Informe o começo e o fim do período.";
  }
  if (de > ate) return "A data inicial precisa ser antes da final.";
  return "";
}

export function normalizarResposta(row) {
  if (!row || typeof row !== "object") return null;
  const id = typeof row.id === "string" ? row.id.trim().toLowerCase() : "";
  if (!UUID_RESPOSTA.test(id)) return null;
  const created = typeof row.created_at === "string" ? row.created_at : "";
  if (!created || Number.isNaN(new Date(created).getTime())) return null;
  const rating = Number(row.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  const share = typeof row.instagram_share === "string" ? row.instagram_share : "";
  if (!SHARES_FEEDBACK.some((opcao) => opcao.rotulo === share)) return null;
  const brutas = Array.isArray(row.candles) ? row.candles : [];
  const candles = VELAS_FEEDBACK.filter((nome) => brutas.includes(nome));
  if (!candles.length || candles.length !== brutas.length) return null;
  const novidades = row.novidades === "Sim" || row.novidades === "Não" ? row.novidades : "";
  const campo = (valor) => (typeof valor === "string" ? valor.trim() : "");
  return {
    id,
    created_at: created,
    dia: diaSp(created),
    candles,
    rating,
    sensacao: campo(row.sensacao),
    mudaria: campo(row.mudaria),
    depoimento: campo(row.depoimento),
    instagram_share: share,
    novidades,
    nome: campo(row.nome),
    contato: campo(row.contato),
    nome_completo: campo(row.nome_completo),
    whatsapp: campo(row.whatsapp),
    email: campo(row.email),
    user_agent: campo(row.user_agent),
    source: campo(row.source),
    is_test: row.is_test === true,
  };
}

export function filtrarRespostas(linhas, filtro) {
  const de = filtro && filtro.de ? filtro.de : "";
  const ate = filtro && filtro.ate ? filtro.ate : "";
  const mostrar = Boolean(filtro && filtro.mostrarTestes);
  return (linhas || []).filter((linha) => {
    if (!linha) return false;
    if (!mostrar && linha.is_test) return false;
    if (de && linha.dia < de) return false;
    if (ate && linha.dia > ate) return false;
    return true;
  });
}

export function formatarMediaNota(linhas) {
  if (!linhas.length) return "—";
  const soma = linhas.reduce((total, linha) => total + linha.rating, 0);
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(soma / linhas.length);
}

export function contagemNotas(linhas) {
  return [1, 2, 3, 4, 5].map((nota) => ({
    id: String(nota),
    rotulo: String(nota),
    valor: linhas.filter((linha) => linha.rating === nota).length,
  }));
}

export function contagemVelas(linhas) {
  return VELAS_FEEDBACK.map((nome) => ({
    id: nome,
    rotulo: nome,
    valor: linhas.filter((linha) => linha.candles.includes(nome)).length,
  }));
}

export function contagemCompartilhar(linhas) {
  return SHARES_FEEDBACK.map((opcao) => ({
    id: opcao.id,
    rotulo: opcao.rotulo,
    curto: opcao.curto,
    valor: linhas.filter((linha) => linha.instagram_share === opcao.rotulo).length,
  }));
}

export function respostasTexto(linhas, campo) {
  return linhas
    .filter((linha) => linha[campo])
    .map((linha) => ({
      id: linha.id,
      created_at: linha.created_at,
      texto: linha[campo],
    }));
}

export function contatoResposta(resposta) {
  const nomeCompleto = resposta && resposta.nome_completo ? resposta.nome_completo : "";
  const whatsapp = resposta && resposta.whatsapp ? resposta.whatsapp : "";
  const email = resposta && resposta.email ? resposta.email : "";
  if (nomeCompleto || whatsapp || email) {
    return { modo: "novo", nome: nomeCompleto, whatsapp, email };
  }
  return {
    modo: "antigo",
    nome: resposta && resposta.nome ? resposta.nome : "",
    contato: resposta && resposta.contato ? resposta.contato : "",
  };
}

export function contatosNovidade(linhas) {
  return linhas
    .filter((linha) => linha.novidades === "Sim" && (
      linha.nome || linha.contato || linha.nome_completo || linha.whatsapp || linha.email
    ))
    .map((linha) => ({
      id: linha.id,
      created_at: linha.created_at,
      nome: linha.nome_completo || linha.nome,
      contato: linha.contato,
      whatsapp: linha.whatsapp,
      email: linha.email,
    }));
}

export function resumoRespostas(linhas) {
  const querem = linhas.filter((linha) => linha.novidades === "Sim").length;
  return {
    total: linhas.length,
    media: formatarMediaNota(linhas),
    querem,
    notas: contagemNotas(linhas),
    velas: contagemVelas(linhas),
    shares: contagemCompartilhar(linhas),
    textos: PERGUNTAS_FEEDBACK.map((pergunta) => ({
      campo: pergunta.campo,
      titulo: pergunta.titulo,
      itens: respostasTexto(linhas, pergunta.campo),
    })),
    contatos: contatosNovidade(linhas),
  };
}

export function rotuloRespostaCurta(resposta) {
  const data = formatarData(resposta.created_at);
  const quando = data ? data.texto : "—";
  return quando + " · nota " + resposta.rating + " · " + resposta.candles.join(", ");
}

export async function listarRespostas(config, accessToken, fetchImpl, signal) {
  const resposta = await lerTabela(
    config,
    accessToken,
    "/rest/v1/feedback_respostas?select=id,created_at,candles,rating,sensacao,mudaria,depoimento,instagram_share,novidades,nome,contato,nome_completo,whatsapp,email,user_agent,source,is_test&order=created_at.desc&limit=2000",
    fetchImpl,
    signal,
  );
  if (!resposta.ok) return resposta;
  return {
    ok: true,
    linhas: resposta.linhas.map(normalizarResposta).filter(Boolean),
    cortada: resposta.linhas.length >= 2000,
  };
}

async function escreverResposta(config, accessToken, id, metodo, corpo, fetchImpl) {
  if (!UUID_RESPOSTA.test(id || "")) return { ok: false, status: 400, body: null };
  let res;
  try {
    res = await fetchImpl(
      config.url + "/rest/v1/feedback_respostas?id=eq." + id + "&select=id,is_test",
      {
        method: metodo,
        headers: {
          ...cabecalhos(config, accessToken),
          Prefer: "return=representation",
        },
        body: corpo,
      },
    );
  } catch (_err) {
    return { ok: false, rede: true };
  }
  const data = await lerCorpo(res);
  if (!res.ok) return { ok: false, status: res.status, body: data };
  if (Array.isArray(data) && data.length === 0) return { ok: false, status: 404, body: data };
  return { ok: true, body: data };
}

export async function marcarRespostaTeste(config, accessToken, id, isTest, fetchImpl) {
  return escreverResposta(
    config,
    accessToken,
    id,
    "PATCH",
    JSON.stringify({ is_test: isTest === true }),
    fetchImpl,
  );
}

export async function apagarResposta(config, accessToken, id, fetchImpl) {
  return escreverResposta(config, accessToken, id, "DELETE", null, fetchImpl);
}

export async function reembolsarPedido(config, accessToken, pedidoId, fetchImpl) {
  let res;
  try {
    res = await fetchImpl(config.url + "/functions/v1/reembolsar-pedido", {
      method: "POST",
      headers: cabecalhos(config, accessToken),
      body: JSON.stringify({ pedido_id: pedidoId }),
    });
  } catch (_err) {
    return { ok: false, rede: true };
  }
  const data = await lerCorpo(res);
  if (data && data.ja_reembolsado === true) {
    return { ok: false, ja_reembolsado: true, status: res.status, body: data };
  }
  if (!res.ok || (data && data.ok === false)) {
    return { ok: false, status: res.status, body: data };
  }
  return { ok: true, body: data };
}
