import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  EMAIL_ADMIN,
  alterarStatusPedido,
  apagarPedidoTeste,
  caminhoDepois,
  emailEhAdmin,
  entrar,
  filtrarPedidos,
  formatarData,
  formatarPreco,
  formatarVelas,
  lerSessao,
  linkWhatsApp,
  descreverTelefone,
  formatarTelefone,
  linksRastreio,
  limparRastreio,
  linhasFalhasEtiquetas,
  podeGerarEtiqueta,
  podeImprimirEtiqueta,
  precisaConferirEtiqueta,
  resumoEtiquetas,
  rotuloMeStatus,
  listarPedidos,
  selectPedidosPareceSemCupom,
  SELECT_PEDIDOS_SEM_CUPOM,
  confirmarReembolso,
  mensagemApagarTeste,
  mensagemCancelar,
  mensagemDeAcao,
  mensagemDeEntrada,
  mensagemDePedidos,
  mensagemJaReembolsado,
  mensagemReembolsar,
  montarSessao,
  normalizarPedido,
  opcoesStatus,
  reembolsarPedido,
  resumoPedidos,
  rotuloEntrega,
  proximoRail,
  rotuloOrigem,
  rotuloRail,
  rotuloStatus,
  RAIL_ABERTO,
  RAIL_AUTO,
  RAIL_RECOLHIDO,
  sessaoPrecisaRenovar,
  METRICA_PEDIDOS,
  METRICA_REAIS,
  METRICA_VELAS,
  agruparClientes,
  agruparEstoque,
  ajusteEstoque,
  deslocarMes,
  entradaProducao,
  filtrarClientes,
  juntarEstoque,
  listarDias,
  listarParaEmbalar,
  listarPedidosParaEmbalar,
  desfazerEmbalado,
  listarEmbalados,
  marcarEmbalado,
  normalizarMovimento,
  rotuloEtiquetaEmbalar,
  rotuloHistorico,
  tempoDesde,
  totaisPorVela,
  velasParaEmbalarPorProduto,
  mesAtualSp,
  pedidoContaVenda,
  periodoMes,
  podeAvancarMes,
  resumoInicio,
  taxaMpPedido,
  taxaAntecipacaoPedido,
  taxaPadraoPedido,
  liquidoVelasPedido,
  liquidoMpPedido,
  formatarTaxaEfetiva,
  grupoFormaPagamento,
  detalheFinanceiroPonto,
  notaFinanceiro,
  notaMetodosPagamento,
  taxaEfetivaDoBloco,
  rotuloMovimento,
  textoParaQuem,
  validarSaida,
  validarQuantidadeSaida,
  registrarSaida,
  consultaMovimentos,
  mensagemDeMovimentos,
  semanaQueContem,
  serieVendas,
  validarAjuste,
  validarEntrada,
  validarPeriodo,
  ROTAS,
  normalizarAviso,
  rotuloTipoAviso,
  apagarResposta,
  contagemVelas,
  contatoResposta,
  filtrarRespostas,
  formatarMediaNota,
  gravarMostrarTestesRespostas,
  lerMostrarTestesRespostas,
  marcarRespostaTeste,
  normalizarResposta,
  resumoRespostas,
  validarPeriodoFeedback,
  mascararCpf,
  mensagemDeResposta,
  salvarCpfPedido,
  validarCpf,
  ENTREGAS_MANUAL,
  FORMAS_PAGAMENTO_MANUAL,
  gerarChaveVenda,
  lerReais,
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
} from "../admin/js/painel.mjs";

test("só o e-mail do ateliê administra", () => {
  assert.equal(emailEhAdmin("contato@foveoatelie.com.br"), true);
  assert.equal(emailEhAdmin("  Contato@FoveoAtelie.com.br "), true);
  assert.equal(emailEhAdmin("outra@foveoatelie.com.br"), false);
  assert.equal(emailEhAdmin(""), false);
});

test("caminho depois do login fica dentro do painel", () => {
  assert.equal(caminhoDepois("/pedidos"), "/pedidos");
  assert.equal(caminhoDepois("/pedidos/"), "/pedidos");
  assert.equal(caminhoDepois("/entrar"), "/");
  assert.equal(caminhoDepois("https://exemplo.com"), "/");
  assert.equal(caminhoDepois("/admin"), "/");
});

test("preço e data em português, no fuso de São Paulo", () => {
  assert.equal(formatarPreco(15000).replace(/\s/g, " "), "R$ 150,00");
  assert.equal(formatarPreco(5990).replace(/\s/g, " "), "R$ 59,90");
  assert.equal(formatarPreco(null), "—");
  const data = formatarData("2026-11-19T17:00:00.000Z");
  assert.ok(data);
  assert.match(data.texto, /19\/11\/2026/);
  assert.match(data.texto, /14:00/);
  assert.equal(formatarData("nao-e-data"), null);
});

test("status e resumo", () => {
  assert.equal(rotuloStatus("pago"), "Pago");
  assert.equal(rotuloStatus("pendente"), "Aguardando pagamento");
  assert.equal(rotuloStatus("etiqueta_gerada"), "Etiqueta gerada");
  assert.equal(rotuloStatus("pronto_retirada"), "Pronto para retirada");
  assert.equal(rotuloStatus("reembolsado"), "Reembolsado");
  assert.equal(rotuloStatus("EXPIRADO"), "Expirado");
  assert.equal(rotuloStatus("outro"), "—");
  assert.equal(resumoPedidos([{ teste: false }, { teste: true }]), "2 pedidos, 1 de teste.");
  assert.equal(resumoPedidos([{ teste: false }]), "1 pedido.");
  assert.equal(resumoPedidos([]), "0 pedidos.");
});

test("pedido normalizado marca teste só quando é true", () => {
  const linha = normalizarPedido({
    id: "11111111-1111-1111-1111-111111111111",
    codigo: "261119003",
    created_at: "2026-11-19T17:00:00.000Z",
    cliente_nome: "  Ana  ",
    cliente_email: "Ana@Exemplo.com",
    cliente_telefone: "31999990000",
    cliente_cpf: "12345678909",
    itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 2, preco_unitario_centavos: 6000 }],
    entrega_tipo: "envio",
    endereco: { cidade: "Ilhéus", uf: "ba", cep: "45656552", logradouro: "Rua A", numero: "1", bairro: "Centro" },
    frete: { transportadora: "Jadlog", servico: "Package", preco_centavos: 2500 },
    frete_centavos: 2500,
    subtotal_centavos: 12000,
    desconto_centavos: 1000,
    total_centavos: 13500,
    status: "pago",
    teste: true,
  });
  assert.equal(linha.cliente_nome, "Ana");
  assert.equal(linha.cliente_email, "ana@exemplo.com");
  assert.equal(linha.teste, true);
  assert.equal(linha.itens[0].qtd, 2);
  assert.equal(linha.endereco.uf, "BA");
  assert.equal(normalizarPedido({ teste: false }).teste, false);
  assert.equal(normalizarPedido({ teste: "true" }).teste, false);
});

test("velas, entrega e WhatsApp", () => {
  assert.equal(formatarVelas([{ nome: "Acolher", qtd: 1 }, { nome: "Despertar", qtd: 2 }]), "Acolher, 2× Despertar");
  assert.equal(
    rotuloEntrega({
      entrega_tipo: "envio",
      endereco: { cidade: "Ilhéus", uf: "BA" },
    }),
    "Envio · Ilhéus/BA",
  );
  assert.equal(rotuloEntrega({ entrega_tipo: "retirada" }), "Retirada");
  assert.equal(linkWhatsApp("31996099111"), "https://wa.me/5531996099111");
  assert.equal(linkWhatsApp("5531996099111"), "https://wa.me/5531996099111");
  assert.equal(linkWhatsApp(""), "");
  assert.equal(formatarTelefone("31996099111"), "(31) 99609-9111");
  assert.equal(formatarTelefone("5531996099111"), "(31) 99609-9111");
  assert.equal(formatarTelefone("(31) 3333-4444"), "(31) 3333-4444");
  assert.equal(formatarTelefone(""), "");
  assert.equal(formatarTelefone("123"), "");
});

test("telefone de outro país aparece com + e abre WhatsApp; Brasil não muda", () => {
  assert.equal(formatarTelefone("553133334444"), "(31) 3333-4444");
  assert.equal(formatarTelefone("+55 (31) 99609-9111"), "(31) 99609-9111");
  assert.equal(linkWhatsApp("+55 (31) 3333-4444"), "https://wa.me/553133334444");
  assert.equal(linkWhatsApp("3133334444"), "https://wa.me/553133334444");

  assert.equal(formatarTelefone("+54 9 11 2345-6789"), "+549 112 345 6789");
  assert.equal(formatarTelefone("5491123456789"), "+549 112 345 6789");
  assert.equal(linkWhatsApp("+54 9 11 2345-6789"), "https://wa.me/5491123456789");
  assert.equal(linkWhatsApp("5491123456789"), "https://wa.me/5491123456789");

  assert.equal(formatarTelefone("+1 202 555 1234"), "+1 202 555 1234");
  assert.equal(formatarTelefone("+1 (202) 555-1234"), "+1 202 555 1234");
  assert.equal(linkWhatsApp("+1 202 555 1234"), "https://wa.me/12025551234");
  assert.equal(formatarTelefone("12025551234"), "(12) 02555-1234");
  assert.equal(linkWhatsApp("12025551234"), "https://wa.me/5512025551234");

  assert.equal(formatarTelefone("+1"), "");
  assert.equal(formatarTelefone("abc"), "");
  assert.equal(formatarTelefone("+"), "");
  assert.equal(linkWhatsApp(""), "");
  assert.equal(linkWhatsApp("123"), "");
  assert.equal(linkWhatsApp("+"), "");
  const quinze = "123456789012345";
  assert.equal(formatarTelefone("+" + quinze), "+123 456 789 012 345");
  assert.equal(linkWhatsApp("+" + quinze), "https://wa.me/" + quinze);
  assert.equal(formatarTelefone("55119999999999"), "");
  assert.equal(linkWhatsApp("55119999999999"), "https://wa.me/55119999999999");
});

test("bandeira e país só aparecem fora do Brasil", () => {
  const argentina = descreverTelefone("+54 9 11 2345-6789");
  assert.equal(argentina.internacional, true);
  assert.equal(argentina.nome, "Argentina");
  assert.equal(argentina.bandeira, "🇦🇷");
  assert.equal(argentina.numero, "+549 112 345 6789");
  assert.equal(argentina.texto, "Argentina · +549 112 345 6789");
  assert.equal(descreverTelefone("5491123456789").nome, "Argentina");

  const portugal = descreverTelefone("+351 912 345 678");
  assert.equal(portugal.nome, "Portugal");
  assert.equal(portugal.bandeira, "🇵🇹");
  assert.match(portugal.texto, /^Portugal · \+/);

  const eua = descreverTelefone("+1 202 555 1234");
  assert.equal(eua.nome, "EUA/Canadá");
  assert.equal(eua.bandeira, "🇺🇸");
  assert.equal(eua.texto, "EUA/Canadá · +1 202 555 1234");

  const uruguai = descreverTelefone("+598 99 123 456");
  assert.equal(uruguai.nome, "Uruguai");
  assert.equal(uruguai.bandeira, "🇺🇾");
  assert.equal(descreverTelefone("+58 412 123 4567").nome, "Venezuela");

  const celular = descreverTelefone("31996099111");
  const com55 = descreverTelefone("5531996099111");
  const mais55 = descreverTelefone("+55 (31) 99609-9111");
  assert.equal(celular.internacional, false);
  assert.equal(celular.bandeira, "");
  assert.equal(celular.nome, "");
  assert.equal(celular.texto, "(31) 99609-9111");
  assert.equal(com55.bandeira, "");
  assert.equal(com55.texto, formatarTelefone("5531996099111"));
  assert.equal(mais55.internacional, false);
  assert.equal(mais55.bandeira, "");

  const desconhecido = descreverTelefone("+86 138 0013 8000");
  assert.equal(desconhecido.internacional, true);
  assert.equal(desconhecido.bandeira, "🌐");
  assert.equal(desconhecido.nome, "");
  assert.equal(desconhecido.texto, desconhecido.numero);
  assert.match(desconhecido.numero, /^\+86/);
});

test("a lista de etiquetas explica telefone de outro país", async () => {
  const fn = await readFile(
    new URL("../supabase/functions/etiquetas-melhor-envio/index.ts", import.meta.url),
    "utf8",
  );
  const shared = await readFile(
    new URL("../supabase/functions/_shared/etiquetas.ts", import.meta.url),
    "utf8",
  );
  assert.match(fn, /telefone_estrangeiro: MOTIVO_TELEFONE_ESTRANGEIRO/);
  assert.match(shared, /A etiqueta precisa de um telefone brasileiro com DDD\./);
  assert.match(shared, /export function telefoneMe/);
});

test("filtros, busca e toggle de teste", () => {
  const base = [
    pedidoFixture({
      id: "a",
      codigo: "261119003",
      cliente_nome: "Ana Silva",
      cliente_email: "ana@exemplo.com",
      cliente_cpf: "12345678909",
      status: "pago",
      entrega_tipo: "envio",
      teste: true,
      created_at: "2026-11-19T17:00:00.000Z",
    }),
    pedidoFixture({
      id: "b",
      codigo: "261119012",
      cliente_nome: "Bia Costa",
      cliente_email: "bia@exemplo.com",
      status: "pendente",
      entrega_tipo: "retirada",
      teste: false,
      created_at: "2026-11-20T15:00:00.000Z",
    }),
    pedidoFixture({
      id: "c",
      codigo: "261118001",
      cliente_nome: "Carla",
      status: "enviado",
      entrega_tipo: "envio",
      teste: false,
      created_at: "2026-11-18T12:00:00.000Z",
    }),
  ];

  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "", de: "", ate: "" }).length, 3);
  assert.equal(filtrarPedidos(base, { mostrarTestes: false, entrega: "todos", status: "", busca: "", de: "", ate: "" }).length, 2);
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "retirada", status: "", busca: "", de: "", ate: "" }).map((p) => p.id).join(), "b");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "pago", busca: "", de: "", ate: "" }).map((p) => p.id).join(), "a");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "261119012", de: "", ate: "" }).map((p) => p.id).join(), "b");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "#261119003", de: "", ate: "" }).map((p) => p.id).join(), "a");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "bia@", de: "", ate: "" }).map((p) => p.id).join(), "b");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "12345678909", de: "", ate: "" }).map((p) => p.id).join(), "a");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "", de: "2026-11-19", ate: "2026-11-19" }).map((p) => p.id).join(), "a");
  assert.equal(filtrarPedidos(base, { mostrarTestes: true, entrega: "todos", status: "", busca: "", de: "2026-11-19", ate: "2026-11-20" }).map((p) => p.id).sort().join(), "a,b");
});

test("opções de status seguem o tipo de entrega", () => {
  assert.ok(opcoesStatus("envio").includes("etiqueta_gerada"));
  assert.ok(!opcoesStatus("envio").includes("pronto_retirada"));
  assert.ok(opcoesStatus("retirada").includes("pronto_retirada"));
  assert.ok(opcoesStatus("retirada").includes("cancelado"));
  assert.ok(opcoesStatus("envio").includes("reembolsado"));
});

test("confirmações de cancelar, reembolsar e apagar teste", () => {
  const pago = pedidoFixture({
    codigo: "261119012",
    total_centavos: 6000,
    forma_pagamento: "Pix",
    teste: true,
  });
  assert.match(mensagemCancelar(pago), /#261119012/);
  assert.match(mensagemCancelar(pago), /estoque/);
  assert.match(mensagemReembolsar(pago).replace(/\s/g, " "), /R\$ 60,00/);
  assert.match(mensagemReembolsar(pago), /Mercado Pago/);
  assert.match(mensagemReembolsar(pago), /Pix/);
  assert.match(mensagemReembolsar(pago), /desfazer/);
  assert.match(mensagemJaReembolsado(), /já foi reembolsado/);
  assert.match(mensagemJaReembolsado(), /marcar o pedido como reembolsado/);
  assert.match(mensagemApagarTeste(pago), /teste/);
  assert.match(mensagemApagarTeste(pago), /#261119012/);
});

test("sessão de outra conta não fica gravada", () => {
  const storage = memoria();
  storage.setItem("foveo.admin.sessao", JSON.stringify({
    access_token: "a",
    refresh_token: "r",
    expires_at: 2_000_000_000,
    email: "outra@exemplo.com",
  }));
  assert.equal(lerSessao(storage), null);

  const admin = montarSessao({
    access_token: "a",
    refresh_token: "r",
    expires_in: 3600,
    user: { email: EMAIL_ADMIN },
  }, 1_700_000_000_000);
  assert.ok(admin);
  assert.equal(admin.email, EMAIL_ADMIN);
  assert.equal(sessaoPrecisaRenovar(admin, 1_700_000_000_000), false);
  assert.equal(sessaoPrecisaRenovar(admin, admin.expires_at * 1000), true);
});

test("login recusa credencial errada e conta que não é do ateliê", async () => {
  const fetchRuim = async () => resposta(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" });
  const ruim = await entrar({ url: "https://exemplo", anonKey: "k" }, "contato@foveoatelie.com.br", "x", fetchRuim, 0);
  assert.equal(ruim.ok, false);
  assert.equal(ruim.mensagem, "E-mail ou senha não conferem.");

  const chamadas = [];
  const fetchOutra = async (url, init) => {
    chamadas.push({ url, init });
    if (String(url).includes("grant_type=password")) {
      return resposta(200, {
        access_token: "tok",
        refresh_token: "ref",
        expires_in: 3600,
        user: { email: "outra@exemplo.com" },
      });
    }
    return resposta(204, {});
  };
  const outra = await entrar({ url: "https://exemplo", anonKey: "k" }, "outra@exemplo.com", "x", fetchOutra, 1_700_000_000_000);
  assert.equal(outra.ok, false);
  assert.match(outra.mensagem, /não administra/);
  assert.equal(chamadas.length, 2);
  assert.match(chamadas[1].url, /\/logout$/);
});

test("lista de pedidos usa o token da sessão, não a chave sozinha", async () => {
  let autorizacao = "";
  const fetchLista = async (_url, init) => {
    autorizacao = init.headers.Authorization;
    return resposta(200, [{
      id: "11111111-1111-1111-1111-111111111111",
      codigo: "261119009",
      created_at: "2026-11-19T17:00:00.000Z",
      cliente_nome: "Ana",
      total_centavos: 15000,
      status: "pago",
      teste: true,
      itens: [],
      entrega_tipo: "retirada",
    }]);
  };
  const lista = await listarPedidos({ url: "https://exemplo", anonKey: "chave" }, "token-da-sessao", fetchLista);
  assert.equal(lista.ok, true);
  assert.equal(lista.linhas[0].teste, true);
  assert.equal(autorizacao, "Bearer token-da-sessao");
});

test("lista de pedidos tolera ausência das colunas de cupom", async () => {
  assert.equal(
    selectPedidosPareceSemCupom(400, { message: "column pedidos.cupom_codigo does not exist", code: "42703" }),
    true,
  );
  assert.equal(selectPedidosPareceSemCupom(500, { message: "boom" }), false);
  assert.match(SELECT_PEDIDOS_SEM_CUPOM, /total_centavos/);
  assert.doesNotMatch(SELECT_PEDIDOS_SEM_CUPOM, /cupom_codigo/);

  const urls = [];
  const fetchLista = async (url) => {
    urls.push(String(url));
    if (urls.length === 1) {
      return resposta(400, { message: "column pedidos.cupom_codigo does not exist", code: "42703" });
    }
    return resposta(200, [{
      id: "11111111-1111-1111-1111-111111111111",
      codigo: "261119009",
      created_at: "2026-11-19T17:00:00.000Z",
      cliente_nome: "Ana",
      total_centavos: 15000,
      status: "pago",
      itens: [],
      entrega_tipo: "retirada",
    }]);
  };
  const lista = await listarPedidos({ url: "https://exemplo", anonKey: "chave" }, "tok", fetchLista);
  assert.equal(lista.ok, true);
  assert.equal(lista.linhas[0].cupom_codigo, "");
  assert.equal(lista.linhas[0].cupom_revisao, false);
  assert.equal(urls.length, 2);
  assert.match(urls[1], /select=/);
  assert.doesNotMatch(urls[1], /cupom_codigo/);
});

test("alterar status, apagar teste e reembolso chamam os endpoints certos", async () => {
  const urls = [];
  const fetchSpy = async (url, init) => {
    urls.push({ url: String(url), method: init.method, body: init.body });
    if (String(url).includes("reembolsar-pedido")) {
      return resposta(200, { ok: true, status: "reembolsado" });
    }
    return resposta(200, { ok: true, status: "cancelado" });
  };
  const cfg = { url: "https://exemplo", anonKey: "chave" };
  const cancelar = await alterarStatusPedido(cfg, "tok", "11111111-1111-1111-1111-111111111111", "cancelado", fetchSpy);
  assert.equal(cancelar.ok, true);
  assert.match(urls[0].url, /rpc\/admin_alterar_status_pedido$/);
  assert.match(urls[0].body, /"p_status":"cancelado"/);

  const apagar = await apagarPedidoTeste(cfg, "tok", "11111111-1111-1111-1111-111111111111", fetchSpy);
  assert.equal(apagar.ok, true);
  assert.match(urls[1].url, /rpc\/admin_apagar_pedido_teste$/);

  const reembolso = await reembolsarPedido(cfg, "tok", "11111111-1111-1111-1111-111111111111", fetchSpy);
  assert.equal(reembolso.ok, true);
  assert.match(urls[2].url, /functions\/v1\/reembolsar-pedido$/);
  assert.match(urls[2].body, /pedido_id/);
});

test("reembolso recusado pelo Mercado Pago não inventa sucesso", async () => {
  const fetchMp = async () => resposta(409, {
    ok: false,
    erro: "mp_recusou",
    mensagem: "Sem saldo na conta do Mercado Pago para devolver esse valor.",
  });
  const resultado = await reembolsarPedido(
    { url: "https://exemplo", anonKey: "k" },
    "tok",
    "11111111-1111-1111-1111-111111111111",
    fetchMp,
  );
  assert.equal(resultado.ok, false);
  assert.equal(resultado.ja_reembolsado, undefined);
  assert.equal(
    mensagemDeAcao(resultado.body, "falhou"),
    "Sem saldo na conta do Mercado Pago para devolver esse valor.",
  );
});

test("pagamento já reembolsado no Mercado Pago pede sincronização", async () => {
  const fetchJa = async () => resposta(409, {
    ok: false,
    ja_reembolsado: true,
    erro: "ja_reembolsado",
  });
  const resultado = await reembolsarPedido(
    { url: "https://exemplo", anonKey: "k" },
    "tok",
    "11111111-1111-1111-1111-111111111111",
    fetchJa,
  );
  assert.equal(resultado.ok, false);
  assert.equal(resultado.ja_reembolsado, true);

  const urls = [];
  const fetchSync = async (url, init) => {
    urls.push({ url: String(url), body: init.body });
    return resposta(200, { ok: true, status: "reembolsado" });
  };
  const sync = await confirmarReembolso(
    { url: "https://exemplo", anonKey: "k" },
    "tok",
    "11111111-1111-1111-1111-111111111111",
    "mp_ja_reembolsado",
    fetchSync,
  );
  assert.equal(sync.ok, true);
  assert.match(urls[0].url, /rpc\/admin_confirmar_reembolso$/);
  assert.match(urls[0].body, /"p_origem":"mp_ja_reembolsado"/);
});

test("mensagens não repetem o texto cru do servidor", () => {
  assert.equal(mensagemDeEntrada(400, { error_code: "invalid_credentials" }), "E-mail ou senha não conferem.");
  assert.equal(mensagemDePedidos(401, { code: "42501" }), "A leitura dos pedidos foi recusada. A migration do painel precisa estar aplicada.");
  assert.match(mensagemDePedidos(500, { message: "segredo interno" }), /Não foi possível carregar/);
  assert.doesNotMatch(mensagemDePedidos(500, { message: "segredo interno" }), /segredo/);
  assert.equal(mensagemDeAcao({ erro: "nao_teste" }), "Pedido real não pode ser apagado.");
  assert.equal(mensagemDeAcao({ erro: "use_reembolso" }), "Reembolso passa pelo Mercado Pago, não pela troca de status.");
});

test("a migration do estágio 1 não abre pedidos para a chave da loja", async () => {
  const sql = await readFile(new URL("../supabase/migrations/20261119230000_admin_acesso.sql", import.meta.url), "utf8");
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /contato@foveoatelie\.com\.br/);
  assert.match(sql, /GRANT SELECT, UPDATE ON TABLE public\.pedidos TO authenticated/);
  assert.match(sql, /261119003/);
  assert.match(sql, /261119009/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(sql, /DROP POLICY pedidos_sem_acesso_cliente/);
  assert.match(sql, /pedidos_admin_leitura/);
  assert.match(sql, /pedidos_admin_atualizacao/);
});

test("a migration da etapa 2 trava estoque, histórico e apagar teste", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261120060000_admin_pedidos_etapa2.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /cliente_cpf/);
  assert.match(sql, /pedido_status_historico/);
  assert.match(sql, /admin_alterar_status_pedido/);
  assert.match(sql, /admin_confirmar_reembolso/);
  assert.match(sql, /admin_apagar_pedido_teste/);
  assert.match(sql, /estoque_restaurado_em/);
  assert.match(sql, /teste IS TRUE/);
  assert.match(sql, /SET search_path = pg_catalog/);
  assert.match(sql, /REVOKE UPDATE, DELETE, INSERT ON TABLE public\.pedidos FROM authenticated/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.match(sql, /etiqueta_gerada/);
  assert.match(sql, /pronto_retirada/);
  assert.match(sql, /reembolsado/);
});

test("a Edge Function de reembolso não expõe o token e exige o admin", async () => {
  const src = await readFile(
    new URL("../supabase/functions/reembolsar-pedido/index.ts", import.meta.url),
    "utf8",
  );
  assert.match(src, /MERCADO_PAGO_ACCESS_TOKEN/);
  assert.match(src, /contato@foveoatelie\.com\.br/);
  assert.match(src, /\/v1\/orders\/.*\/refund/);
  assert.match(src, /admin_confirmar_reembolso/);
  assert.match(src, /ja_reembolsado:\s*true/);
  assert.match(src, /refund_amount_exceeds/);
  assert.match(src, /charged_back/);
  assert.doesNotMatch(src, /jsonPainel\([^)]*tokenMp/);
  assert.doesNotMatch(src, /mensagem:.*tokenMp/);
});

test("a migration de reembolso já feito amplia a origem do histórico", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261120140000_reembolso_ja_feito.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /mp_ja_reembolsado/);
  assert.match(sql, /admin_confirmar_reembolso/);
  assert.match(sql, /p_origem/);
  assert.match(sql, /SET search_path = pg_catalog/);
  assert.match(sql, /is_admin\(\)/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ""), /GRANT[^;]*TO anon/i);
});

test("a tela de login mostra só a marca e o formulário", async () => {
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  const tela = app.slice(app.indexOf("function telaEntrar"), app.indexOf("function telaSumida"));
  assert.match(tela, /class:\s*"sr-only"/);
  assert.match(tela, /text:\s*"Entrar"/);
  assert.match(tela, /id:\s*"form-entrar"/);
  assert.match(tela, /marca-entrada/);
  assert.doesNotMatch(tela, /titulo\("Entrar"\)/);
  assert.doesNotMatch(tela, /Use a conta do ateliê/);
  assert.doesNotMatch(tela, /class:\s*"lede"/);
});

test("o detalhe e as confirmações existem na interface", async () => {
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  assert.match(app, /painel-detalhe/);
  assert.match(app, /data-fechar-detalhe/);
  assert.match(app, /Escape/);
  assert.match(app, /notas-pedido/);
  assert.match(app, /data-apagar-teste/);
  assert.match(app, /data-confirmar-sim/);
  assert.match(app, /sincronizar_reembolso/);
  assert.match(app, /mensagemJaReembolsado/);
  assert.match(app, /naoLabel/);
  assert.match(app, /filtros-pedidos/);
  assert.match(app, /data-toggle-testes/);
});

test("origem do histórico fica em português", () => {
  assert.equal(rotuloOrigem("mercado_pago"), "Mercado Pago");
  assert.equal(rotuloOrigem("checkout"), "Checkout");
  assert.equal(rotuloOrigem("admin"), "Ajuste manual");
  assert.equal(rotuloOrigem("manual"), "Ajuste manual");
  assert.equal(rotuloOrigem("webhook"), "Mercado Pago");
  assert.equal(rotuloOrigem("reembolso"), "Reembolso");
  assert.equal(rotuloOrigem("mp_ja_reembolsado"), "Mercado Pago (já reembolsado)");
  assert.equal(rotuloOrigem("sistema"), "Sistema");
  assert.equal(rotuloOrigem("melhor_envio"), "Melhor Envio");
  assert.equal(rotuloOrigem("fonte_desconhecida"), "Fonte Desconhecida");
  assert.equal(rotuloOrigem(""), "");
});

test("a lista no computador não espreme nem quebra palavra no meio", async () => {
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(css, /word-break:\s*break-all/);
  assert.doesNotMatch(css, /min-width:\s*56rem/);
  assert.match(css, /td\[data-campo="velas"\][\s\S]*?white-space:\s*normal/);
  assert.match(css, /td\[data-campo="entrega"\][\s\S]*?white-space:\s*normal/);
  assert.match(css, /pedidos-com-detalhe \.detalhe-camada[\s\S]*position:\s*fixed/);
  assert.match(css, /\.detalhe\s*\{[\s\S]*27\.5rem/);
  assert.doesNotMatch(css, /pedidos-com-detalhe \.pedidos-miolo[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s*min\(/);
  assert.match(css, /\.detalhe-campo\s*\{[\s\S]*column-gap:\s*1\.25rem/);
  assert.match(css, /\.detalhe-campo\s*\{[\s\S]*9\.5rem/);
});

test("o menu lateral no computador recolhe e fixa o estado", async () => {
  assert.equal(proximoRail(RAIL_AUTO), RAIL_ABERTO);
  assert.equal(proximoRail(RAIL_ABERTO), RAIL_RECOLHIDO);
  assert.equal(proximoRail(RAIL_RECOLHIDO), RAIL_AUTO);
  assert.match(rotuloRail(RAIL_AUTO), /Fixar/);
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  assert.match(css, /--rail-w:\s*4rem/);
  assert.match(css, /\.casca\.rail-aberta \.rail/);
  assert.match(css, /\.casca\.rail-hover \.rail/);
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  assert.match(app, /data-rail-fixar/);
  assert.match(app, /RAIL_HOVER_MS\s*=\s*300/);
  assert.match(app, /iconeWhatsApp|wa-icone/);
  assert.match(app, /nav-icone/);
  assert.match(app, /text:\s*"WhatsApp"/);
  assert.match(app, /Abrir WhatsApp de/);
  assert.match(app, /linkWaComNumero/);
  assert.match(app, /wa-com-numero/);
  assert.match(app, /formatarTelefone/);
  assert.match(app, /viewBox:\s*"142 85 796 910"/);
  assert.match(app, /fill:\s*"currentColor"/);
  assert.match(css, /\.wa-com-numero/);
});

test("detalhe do pedido e início falam em valor líquido e taxas MP", async () => {
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  const telas = await readFile(new URL("../admin/js/telas.mjs", import.meta.url), "utf8");
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  assert.match(app, /Valor líquido/);
  assert.match(app, /Líquido recebido do MP/);
  assert.match(app, /taxaMpPedido/);
  assert.match(app, /taxaAntecipacaoPedido/);
  assert.match(app, /liquidoVelasPedido/);
  assert.match(app, /mostrarDicaGrafico/);
  assert.match(telas, /Faturamento total/);
  assert.match(telas, /cartaoFinanceiro/);
  assert.match(telas, /notaFinanceiro/);
  assert.match(telas, /Taxa MP efetiva/);
  assert.match(telas, /grafico-barra-bruto/);
  assert.match(telas, /grafico-barra-liquido/);
  assert.match(telas, /grafico-dica/);
  assert.match(telas, /Líquido das velas/);
  assert.match(css, /\.grafico-barra-liquido/);
  assert.match(css, /\.grafico-dica/);
  assert.doesNotMatch(telas, /Vendas da semana/);
  assert.doesNotMatch(telas, /Vendas do mês/);
});

test("início ignora teste e separa envio, pagamento, semana, mês e liberação", () => {
  const agora = new Date("2026-11-20T15:00:00.000Z");
  assert.deepEqual(mesAtualSp(agora), { ano: 2026, mes: 11 });
  assert.deepEqual(semanaQueContem("2026-11-20"), { de: "2026-11-16", ate: "2026-11-22" });
  assert.equal(podeAvancarMes(2026, 11, agora), false);
  assert.equal(podeAvancarMes(2026, 10, agora), true);
  assert.deepEqual(deslocarMes(2026, 1, -1), { ano: 2025, mes: 12 });

  const pedidos = [
    pedidoFixture({
      id: "envio",
      status: "pago",
      total_centavos: 8900,
      mp_liquido_centavos: 8500,
      mp_liberacao_em: "2026-12-05T12:00:00.000Z",
      pago_em: "2026-11-18T15:00:00.000Z",
      created_at: "2026-11-18T14:00:00.000Z",
    }),
    pedidoFixture({
      id: "etiqueta",
      status: "etiqueta_gerada",
      total_centavos: 17800,
      mp_liquido_centavos: 17000,
      mp_liberacao_em: "2026-11-10T12:00:00.000Z",
      pago_em: "2026-11-20T18:00:00.000Z",
      created_at: "2026-11-20T17:00:00.000Z",
    }),
    pedidoFixture({
      id: "retirada",
      status: "pronto_retirada",
      entrega_tipo: "retirada",
      total_centavos: 8900,
      pago_em: "2026-11-02T15:00:00.000Z",
      created_at: "2026-11-02T14:00:00.000Z",
    }),
    pedidoFixture({
      id: "pendente",
      status: "pendente",
      total_centavos: 8900,
      created_at: "2026-11-19T15:00:00.000Z",
    }),
    pedidoFixture({
      id: "enviado",
      status: "enviado",
      total_centavos: 6000,
      pago_em: "2026-10-28T15:00:00.000Z",
      created_at: "2026-10-28T14:00:00.000Z",
    }),
    pedidoFixture({
      id: "teste",
      status: "pago",
      teste: true,
      total_centavos: 50000,
      mp_liquido_centavos: 48000,
      mp_liberacao_em: "2026-12-01T12:00:00.000Z",
      pago_em: "2026-11-19T15:00:00.000Z",
      created_at: "2026-11-19T14:00:00.000Z",
    }),
    pedidoFixture({
      id: "reembolso",
      status: "reembolsado",
      total_centavos: 8900,
      pago_em: "2026-11-17T15:00:00.000Z",
      created_at: "2026-11-17T14:00:00.000Z",
    }),
  ];

  const resumo = resumoInicio(pedidos, agora);
  assert.equal(resumo.aguardandoEnvio, 3);
  assert.equal(resumo.aguardandoPagamento, 1);
  assert.equal(resumo.vendasSemanaCentavos, 8900 + 17800);
  assert.equal(resumo.vendasMesCentavos, 8900 + 17800 + 8900);
  assert.equal(resumo.aLiberarCentavos, 8500);
  assert.equal(pedidoContaVenda(pedidos[5]), false);
  assert.equal(pedidoContaVenda(pedidos[6]), false);
  assert.ok(resumo.semana);
  assert.ok(resumo.mes);
  assert.equal(resumo.semana.faturamentoCentavos, 8900 + 17800);
  assert.equal(resumo.mes.faturamentoCentavos, 8900 + 17800 + 8900);
});

test("resumo financeiro separa faturamento, frete, taxas MP e líquido das velas", () => {
  const agora = new Date("2026-12-17T15:00:00.000Z");
  // Espelha #261217001: produtos 150, frete 43,32, total 193,32, taxas 9,62, líquido MP 183,70.
  const pago = pedidoFixture({
    id: "261217001",
    status: "etiqueta_gerada",
    subtotal_centavos: 18000,
    desconto_centavos: 3000,
    frete_centavos: 4332,
    total_centavos: 19332,
    mp_taxa_centavos: 962,
    mp_taxa_antecipacao_centavos: 481,
    mp_liquido_centavos: 18370,
    forma_pagamento: "Cartão de crédito",
    pago_em: "2026-12-17T12:00:00.000Z",
    created_at: "2026-12-17T11:00:00.000Z",
  });
  assert.equal(taxaMpPedido(pago), 962);
  assert.equal(taxaAntecipacaoPedido(pago), 481);
  assert.equal(taxaPadraoPedido(pago), 481);
  assert.equal(liquidoMpPedido(pago), 18370);
  assert.equal(liquidoVelasPedido(pago), 14038);

  const semTaxa = pedidoFixture({
    id: "antigo",
    status: "pago",
    frete_centavos: 2000,
    total_centavos: 10000,
    mp_taxa_centavos: null,
    mp_liquido_centavos: null,
    pago_em: "2026-12-16T12:00:00.000Z",
    created_at: "2026-12-16T11:00:00.000Z",
  });
  assert.equal(taxaMpPedido(semTaxa), null);
  assert.equal(liquidoVelasPedido(semTaxa), null);
  assert.equal(taxaAntecipacaoPedido(semTaxa), null);

  const manual = pedidoFixture({
    id: "manual",
    origem: "manual",
    status: "pago",
    frete_centavos: 0,
    total_centavos: 6000,
    forma_pagamento: "Pix direto",
    pago_em: "2026-12-15T12:00:00.000Z",
    created_at: "2026-12-15T11:00:00.000Z",
  });
  assert.equal(taxaMpPedido(manual), 0);
  assert.equal(taxaAntecipacaoPedido(manual), 0);
  assert.equal(liquidoVelasPedido(manual), 6000);
  assert.equal(liquidoMpPedido(manual), 6000);

  const pendente = pedidoFixture({
    id: "pendente",
    status: "pendente",
    total_centavos: 9000,
    frete_centavos: 1000,
    created_at: "2026-12-17T10:00:00.000Z",
  });
  assert.equal(taxaMpPedido(pendente), null);
  assert.equal(liquidoVelasPedido(pendente), null);

  const cancelado = pedidoFixture({
    id: "cancelado",
    status: "cancelado",
    total_centavos: 9000,
    mp_taxa_centavos: 400,
    pago_em: "2026-12-14T12:00:00.000Z",
  });
  assert.equal(pedidoContaVenda(cancelado), false);

  const resumo = resumoInicio([pago, semTaxa, manual, pendente, cancelado], agora);
  assert.equal(resumo.mes.faturamentoCentavos, 19332 + 10000 + 6000);
  assert.equal(resumo.mes.freteCentavos, 4332 + 2000);
  assert.equal(resumo.mes.taxasMpCentavos, 962);
  assert.equal(resumo.mes.taxaAntecipacaoCentavos, 481);
  assert.equal(resumo.mes.taxaPadraoCentavos, 481);
  assert.equal(resumo.mes.faturamentoComTaxaCentavos, 19332 + 6000);
  assert.equal(resumo.mes.liquidoVelasCentavos, 14038 + 6000);
  assert.equal(resumo.mes.liquidoMpCentavos, 18370 + 6000);
  assert.equal(resumo.mes.semTaxa, 1);
  assert.equal(resumo.semana.faturamentoCentavos, 19332 + 10000 + 6000);
  assert.match(notaFinanceiro(resumo.mes), /parcial/);
  assert.match(notaFinanceiro(resumo.mes), /frete/);
  assert.match(notaFinanceiro({
    faturamentoCentavos: 19332,
    freteCentavos: 4332,
    taxasMpCentavos: 962,
    liquidoVelasCentavos: 14038,
    liquidoMpCentavos: 18370,
    semTaxa: 0,
  }), /líquido/);

  const efetiva = taxaEfetivaDoBloco(resumo.mes);
  assert.equal(efetiva.parcial, true);
  assert.equal(efetiva.texto, formatarTaxaEfetiva(962, 19332 + 6000));
  assert.match(efetiva.texto, /%/);
  assert.equal(resumo.mes.cartao.pedidos, 1);
  assert.equal(resumo.mes.pix.pedidos, 1);
  assert.match(notaMetodosPagamento(resumo.mes), /Pix/);
  assert.match(notaMetodosPagamento(resumo.mes), /Cartão/);
});

test("taxa efetiva e Pix vs Cartão usam só a base com taxa registrada", () => {
  assert.equal(grupoFormaPagamento("Pix"), "pix");
  assert.equal(grupoFormaPagamento("Pix direto"), "pix");
  assert.equal(grupoFormaPagamento("Cartão de crédito"), "cartao");
  assert.equal(grupoFormaPagamento("Cartão maquininha"), "cartao");
  assert.equal(grupoFormaPagamento("Dinheiro"), "outro");
  assert.equal(formatarTaxaEfetiva(498, 10000), "4,98%");
  assert.equal(formatarTaxaEfetiva(0, 0), "");

  const agora = new Date("2026-12-18T15:00:00.000Z");
  const pix = pedidoFixture({
    id: "pix",
    status: "pago",
    total_centavos: 10000,
    frete_centavos: 0,
    mp_taxa_centavos: 99,
    mp_taxa_antecipacao_centavos: 0,
    forma_pagamento: "Pix",
    pago_em: "2026-12-18T12:00:00.000Z",
    created_at: "2026-12-18T11:00:00.000Z",
  });
  const cartao = pedidoFixture({
    id: "cartao",
    status: "pago",
    total_centavos: 20000,
    frete_centavos: 1000,
    mp_taxa_centavos: 1000,
    mp_taxa_antecipacao_centavos: 400,
    forma_pagamento: "Cartão de crédito",
    pago_em: "2026-12-17T12:00:00.000Z",
    created_at: "2026-12-17T11:00:00.000Z",
  });
  const legado = pedidoFixture({
    id: "legado",
    status: "pago",
    total_centavos: 5000,
    mp_taxa_centavos: null,
    forma_pagamento: "Pix",
    pago_em: "2026-12-16T12:00:00.000Z",
    created_at: "2026-12-16T11:00:00.000Z",
  });
  const resumo = resumoInicio([pix, cartao, legado], agora);
  assert.equal(resumo.semana.taxasMpCentavos, 99 + 1000);
  assert.equal(resumo.semana.taxaAntecipacaoCentavos, 400);
  assert.equal(resumo.semana.taxaPadraoCentavos, 99 + 600);
  assert.equal(resumo.semana.faturamentoComTaxaCentavos, 10000 + 20000);
  assert.equal(resumo.semana.semTaxa, 1);
  assert.equal(taxaEfetivaDoBloco(resumo.semana).texto, formatarTaxaEfetiva(1099, 30000));
  assert.equal(resumo.semana.pix.pedidos, 2);
  assert.equal(resumo.semana.pix.taxasMpCentavos, 99);
  assert.equal(resumo.semana.pix.faturamentoComTaxaCentavos, 10000);
  assert.equal(resumo.semana.cartao.pedidos, 1);
  assert.equal(resumo.semana.cartao.taxasMpCentavos, 1000);
  assert.equal(
    formatarTaxaEfetiva(resumo.semana.cartao.taxasMpCentavos, resumo.semana.cartao.faturamentoComTaxaCentavos),
    "5,00%",
  );
});

test("gráfico do mês soma reais, pedidos e velas, e o acumulado ignora teste", () => {
  const agora = new Date("2026-11-20T15:00:00.000Z");
  const mes = periodoMes(2026, 11);
  assert.equal(mes.de, "2026-11-01");
  assert.equal(mes.ate, "2026-11-30");
  assert.equal(listarDias("2026-11-01", "2026-11-30").length, 30);
  assert.equal(validarPeriodo("2026-11-20", "2026-11-01"), "A data inicial precisa ser antes da final.");
  assert.match(validarPeriodo("2026-01-01", "2026-06-01"), /120/);

  const pedidos = [
    pedidoFixture({
      status: "pago",
      total_centavos: 8900,
      pago_em: "2026-11-18T15:00:00.000Z",
      created_at: "2026-11-18T14:00:00.000Z",
      itens: [
        { produto_id: "acolher", nome: "Acolher", qtd: 1, preco_unitario_centavos: 8900 },
        { produto_id: "permanecer", nome: "Permanecer", qtd: 1, preco_unitario_centavos: 8900 },
      ],
    }),
    pedidoFixture({
      id: "b",
      status: "entregue",
      total_centavos: 17800,
      pago_em: "2026-11-18T18:00:00.000Z",
      created_at: "2026-11-18T17:00:00.000Z",
      itens: [{ produto_id: "despertar", nome: "Despertar", qtd: 2, preco_unitario_centavos: 8900 }],
    }),
    pedidoFixture({
      id: "teste",
      status: "pago",
      teste: true,
      total_centavos: 99900,
      pago_em: "2026-11-18T19:00:00.000Z",
      created_at: "2026-11-18T19:00:00.000Z",
    }),
  ];

  const reais = serieVendas(pedidos, mes.de, mes.ate, METRICA_REAIS);
  const dia = reais.pontos.find((ponto) => ponto.dia === "2026-11-18");
  assert.equal(dia.valor, 8900 + 17800);
  assert.equal(dia.reais, 8900 + 17800);
  assert.equal(reais.totalReais, 8900 + 17800);
  assert.equal(reais.pontos.at(-1).acumulado, reais.totalReais);
  assert.equal(reais.pontos[0].dia, "2026-11-01");

  const contagem = serieVendas(pedidos, mes.de, mes.ate, METRICA_PEDIDOS);
  const diaPedidos = contagem.pontos.find((ponto) => ponto.dia === "2026-11-18");
  assert.equal(diaPedidos.valor, 2);
  assert.equal(diaPedidos.acumulado, 2);
  assert.equal(contagem.pontos.at(-1).acumulado, 2);
  assert.equal(contagem.totalReais, 8900 + 17800);

  const velas = serieVendas(pedidos, mes.de, mes.ate, METRICA_VELAS);
  const diaVelas = velas.pontos.find((ponto) => ponto.dia === "2026-11-18");
  assert.equal(diaVelas.valor, 4);
  assert.equal(diaVelas.acumulado, 4);
  assert.equal(velas.pontos.at(-1).acumulado, 4);
  assert.equal(velas.totalReais, 8900 + 17800);
  assert.equal(reais.metrica, METRICA_REAIS);
  assert.equal(contagem.metrica, METRICA_PEDIDOS);
  assert.equal(velas.metrica, METRICA_VELAS);
});

test("série de faturamento traz bruto e líquido por dia, com legado sem taxa", () => {
  const pedidos = [
    pedidoFixture({
      id: "com-taxa",
      status: "pago",
      total_centavos: 19332,
      frete_centavos: 4332,
      mp_taxa_centavos: 962,
      mp_taxa_antecipacao_centavos: 481,
      mp_liquido_centavos: 18370,
      forma_pagamento: "Cartão de crédito",
      pago_em: "2026-12-17T12:00:00.000Z",
      created_at: "2026-12-17T11:00:00.000Z",
    }),
    pedidoFixture({
      id: "legado",
      status: "pago",
      total_centavos: 10000,
      frete_centavos: 2000,
      mp_taxa_centavos: null,
      mp_liquido_centavos: null,
      pago_em: "2026-12-17T15:00:00.000Z",
      created_at: "2026-12-17T14:00:00.000Z",
    }),
    pedidoFixture({
      id: "pix",
      status: "pago",
      total_centavos: 8900,
      frete_centavos: 0,
      mp_taxa_centavos: 89,
      mp_taxa_antecipacao_centavos: 0,
      forma_pagamento: "Pix",
      pago_em: "2026-12-18T12:00:00.000Z",
      created_at: "2026-12-18T11:00:00.000Z",
    }),
  ];

  const serie = serieVendas(pedidos, "2026-12-17", "2026-12-18", METRICA_REAIS);
  const dia17 = serie.pontos.find((ponto) => ponto.dia === "2026-12-17");
  const dia18 = serie.pontos.find((ponto) => ponto.dia === "2026-12-18");
  assert.equal(dia17.valor, 19332 + 10000);
  assert.equal(dia17.reais, 19332 + 10000);
  assert.equal(dia17.liquidoVelas, 14038);
  assert.equal(dia17.freteCentavos, 4332 + 2000);
  assert.equal(dia17.taxasMpCentavos, 962);
  assert.equal(dia17.taxaAntecipacaoCentavos, 481);
  assert.equal(dia17.taxaPadraoCentavos, 481);
  assert.equal(dia17.semTaxa, 1);
  assert.equal(dia18.valor, 8900);
  assert.equal(dia18.liquidoVelas, 8811);
  assert.equal(dia18.semTaxa, 0);
  assert.equal(serie.totalReais, 19332 + 10000 + 8900);
  assert.equal(serie.totalLiquidoVelas, 14038 + 8811);

  const det = detalheFinanceiroPonto(dia17);
  assert.equal(det.brutoCentavos, 29332);
  assert.equal(det.liquidoVelasCentavos, 14038);
  assert.equal(det.temAntecipacao, true);
  assert.equal(det.semTaxa, 1);
});

test("o acumulado do gráfico acompanha a métrica escolhida", async () => {
  const pedidos = [
    pedidoFixture({
      status: "pago",
      total_centavos: 8900,
      pago_em: "2026-11-10T15:00:00.000Z",
      created_at: "2026-11-10T14:00:00.000Z",
      itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 1, preco_unitario_centavos: 8900 }],
    }),
    pedidoFixture({
      id: "b",
      status: "entregue",
      total_centavos: 17800,
      pago_em: "2026-11-18T18:00:00.000Z",
      created_at: "2026-11-18T17:00:00.000Z",
      itens: [
        { produto_id: "despertar", nome: "Despertar", qtd: 1, preco_unitario_centavos: 8900 },
        { produto_id: "permanecer", nome: "Permanecer", qtd: 1, preco_unitario_centavos: 8900 },
      ],
    }),
  ];

  const pedidosSerie = serieVendas(pedidos, "2026-11-01", "2026-11-30", METRICA_PEDIDOS);
  const dia10 = pedidosSerie.pontos.find((ponto) => ponto.dia === "2026-11-10");
  const dia18 = pedidosSerie.pontos.find((ponto) => ponto.dia === "2026-11-18");
  assert.equal(dia10.acumulado, 1);
  assert.equal(dia18.acumulado, 2);

  const velasSerie = serieVendas(pedidos, "2026-11-01", "2026-11-30", METRICA_VELAS);
  assert.equal(velasSerie.pontos.find((ponto) => ponto.dia === "2026-11-10").acumulado, 1);
  assert.equal(velasSerie.pontos.find((ponto) => ponto.dia === "2026-11-18").acumulado, 3);

  const reaisSerie = serieVendas(pedidos, "2026-11-01", "2026-11-30", METRICA_REAIS);
  assert.equal(reaisSerie.pontos.find((ponto) => ponto.dia === "2026-11-10").acumulado, 8900);
  assert.equal(reaisSerie.pontos.find((ponto) => ponto.dia === "2026-11-18").acumulado, 8900 + 17800);

  const telas = await readFile(new URL("../admin/js/telas.mjs", import.meta.url), "utf8");
  assert.match(telas, /Acumulado de pedidos/);
  assert.match(telas, /Acumulado de velas/);
  assert.match(telas, /Acumulado em R\$/);
  assert.match(telas, /graficoLinha\(pontos, estado\.metrica/);
  assert.match(telas, /eixoBonito\(maior, metrica\)/);
  assert.doesNotMatch(telas, /eixoBonito\(maior, METRICA_REAIS\)/);
});

test("estoque agrupa a coleção e marca menos de 3 como baixo", () => {
  const velas = juntarEstoque(
    [
      { id: "permanecer", nome: "Permanecer", colecao: "Coleção 2026", ordem: 3, ativo: true },
      { id: "acolher", nome: "Acolher", colecao: "Coleção 2026", ordem: 1, ativo: true },
      { id: "despertar", nome: "Despertar", ordem: 2, ativo: true },
    ],
    [
      { produto_id: "acolher", disponivel: 2, reservado: 1 },
      { produto_id: "despertar", disponivel: 3, reservado: 0 },
      { produto_id: "permanecer", disponivel: 1, reservado: 0 },
    ],
  );
  const grupos = agruparEstoque(velas);
  assert.equal(grupos.length, 1);
  assert.equal(grupos[0].colecao, "Coleção 2026");
  assert.deepEqual(grupos[0].itens.map((vela) => vela.id), ["acolher", "despertar", "permanecer"]);
  assert.equal(grupos[0].itens[0].baixo, true);
  assert.equal(grupos[0].itens[1].baixo, false);
  assert.equal(grupos[0].itens[2].baixo, true);
  assert.equal(grupos[0].itens[0].reservado, 1);
  assert.equal(rotuloMovimento("ajuste"), "Ajuste manual");
  assert.equal(rotuloMovimento("producao"), "Entrada de produção");
  assert.equal(rotuloMovimento("saida"), "Saída");
  assert.equal(rotuloMovimento("saida", "presente"), "Saída · Presente");
  assert.equal(rotuloMovimento("saida", "amostra"), "Saída · Amostra ou divulgação");
  assert.equal(rotuloMovimento("saida", "perda"), "Saída · Perda ou defeito");
  assert.equal(rotuloMovimento("saida", "uso_proprio"), "Saída · Uso próprio");
  assert.equal(rotuloMovimento("saida", "venda"), "Saída");
  assert.equal(rotuloMovimento("venda"), "Venda");
  assert.equal(validarEntrada("10"), "");
  assert.match(validarEntrada("0"), /maior que zero/);
  assert.match(validarAjuste("-1"), /zero/);
  assert.equal(validarAjuste("0"), "");
});

test("clientes agrupam por CPF, senão por e-mail, e o total deixa teste e reembolso de fora", () => {
  const pedidos = [
    pedidoFixture({
      id: "1",
      codigo: "261118001",
      cliente_nome: "Marina Alves",
      cliente_email: "marina@exemplo.com",
      cliente_telefone: "31988887777",
      cliente_cpf: "12345678909",
      status: "entregue",
      total_centavos: 17800,
      created_at: "2026-11-08T15:00:00.000Z",
      pago_em: "2026-11-08T15:00:00.000Z",
    }),
    pedidoFixture({
      id: "2",
      codigo: "261120004",
      cliente_nome: "Marina A.",
      cliente_email: "marina.nova@exemplo.com",
      cliente_telefone: "31988887777",
      cliente_cpf: "123.456.789-09",
      status: "pago",
      total_centavos: 8900,
      created_at: "2026-11-20T15:00:00.000Z",
      pago_em: "2026-11-20T15:00:00.000Z",
    }),
    pedidoFixture({
      id: "3",
      codigo: "261119002",
      cliente_nome: "Marina Alves",
      cliente_email: "marina@exemplo.com",
      cliente_cpf: "12345678909",
      status: "reembolsado",
      total_centavos: 8900,
      created_at: "2026-11-12T15:00:00.000Z",
    }),
    pedidoFixture({
      id: "4",
      codigo: "261119009",
      cliente_nome: "Marina Alves",
      cliente_email: "marina@exemplo.com",
      cliente_cpf: "12345678909",
      status: "pago",
      teste: true,
      total_centavos: 50000,
      created_at: "2026-11-19T15:00:00.000Z",
    }),
    pedidoFixture({
      id: "5",
      codigo: "261116003",
      cliente_nome: "Helena Duarte",
      cliente_email: "helena@exemplo.com",
      cliente_telefone: "31977776666",
      cliente_cpf: "",
      status: "retirado",
      entrega_tipo: "retirada",
      total_centavos: 8900,
      created_at: "2026-11-16T18:00:00.000Z",
      pago_em: "2026-11-16T18:00:00.000Z",
    }),
  ];
  // CPF com máscara não passa no normalizar (só dígitos). O fixture usa normalizarPedido.
  pedidos[1] = pedidoFixture({
    id: "2",
    codigo: "261120004",
    cliente_nome: "Marina A.",
    cliente_email: "marina.nova@exemplo.com",
    cliente_telefone: "31988887777",
    cliente_cpf: "12345678909",
    status: "pago",
    total_centavos: 8900,
    created_at: "2026-11-20T15:00:00.000Z",
    pago_em: "2026-11-20T15:00:00.000Z",
  });

  const clientes = agruparClientes(pedidos);
  assert.equal(clientes.length, 2);
  assert.equal(clientes[0].nome, "Marina A.");
  assert.equal(clientes[0].quantidade, 3);
  assert.equal(clientes[0].totalCentavos, 17800 + 8900);
  assert.equal(clientes[1].nome, "Helena Duarte");
  assert.equal(clientes[1].chave.startsWith("email:"), true);
  assert.equal(filtrarClientes(clientes, "helena@").length, 1);
  assert.equal(filtrarClientes(clientes, "123.456.789-09").length, 1);
  assert.equal(filtrarClientes(clientes, "ninguém").length, 0);
});

test("saída sem venda chama admin_registrar_saida e não vira venda", async () => {
  assert.equal(validarSaida("1", "presente", "Marina", ""), "");
  assert.match(validarQuantidadeSaida(""), /saíram/);
  assert.match(validarSaida("0", "presente", "", ""), /maior que zero/);
  assert.match(validarSaida("2", "", "", ""), /motivo/);
  assert.match(validarSaida("2", "brinde", "", ""), /motivo/);
  assert.match(validarSaida("2", "presente", "x".repeat(81), ""), /80/);
  assert.match(validarSaida("2", "perda", "", "y".repeat(401)), /400/);
  const nota = textoParaQuem({
    destinatario: "Marina",
    observacao: "Aniversário",
    cliente_cpf: "12345678909",
    cliente_email: "marina@exemplo.com",
  });
  assert.equal(nota, "Para Marina · Aniversário");
  assert.doesNotMatch(nota, /12345678909|marina@exemplo/);
  assert.equal(textoParaQuem({ destinatario: "  ", observacao: "" }), "");

  const mov = normalizarMovimento({
    id: "9b1c2d3e-4f50-6789-abcd-ef0123456789",
    produto_id: "acolher",
    tipo: "saida",
    motivo: "presente",
    destinatario: "Marina",
    quantidade: -1,
    saldo_disponivel: 4,
    saldo_reservado: 2,
    observacao: "Aniversário",
    pedido_id: null,
    created_at: "2026-12-07T15:00:00.000Z",
    produtos: { nome: "Acolher" },
    pedidos: null,
  });
  assert.equal(mov.tipo, "saida");
  assert.equal(mov.motivo, "presente");
  assert.equal(mov.produto_nome, "Acolher");
  assert.equal(mov.pedido_codigo, "");
  assert.equal(rotuloMovimento(mov.tipo, mov.motivo), "Saída · Presente");

  const urls = [];
  const fetchSpy = async (url, init) => {
    urls.push({ url: String(url), body: init && init.body });
    return resposta(200, { ok: true, disponivel: 4, reservado: 2, quantidade: -1, motivo: "presente" });
  };
  const cfg = { url: "https://exemplo", anonKey: "chave" };
  const saida = await registrarSaida(cfg, "tok", "acolher", 1, "presente", "Marina", "Aniversário", fetchSpy);
  assert.equal(saida.ok, true);
  assert.match(urls[0].url, /rpc\/admin_registrar_saida$/);
  assert.match(urls[0].body, /"p_quantidade":1/);
  assert.match(urls[0].body, /"p_motivo":"presente"/);
  assert.match(urls[0].body, /"p_destinatario":"Marina"/);
  assert.doesNotMatch(urls[0].url, /pedidos|admin_registrar_venda_manual|admin_ajuste_estoque/);

  const geral = decodeURIComponent(consultaMovimentos({ tipo: "saida", produtoId: "acolher", limite: 40 }));
  assert.match(geral, /tipo=eq\.saida/);
  assert.match(geral, /produto_id=eq\.acolher/);
  assert.match(geral, /limit=41/);
  assert.match(geral, /produtos\(nome\)/);
  assert.match(geral, /pedidos\(codigo\)/);
  assert.doesNotMatch(geral, /cpf|cliente_nome|cliente_email|telefone|whatsapp/);
  assert.match(decodeURIComponent(consultaMovimentos({ tipo: "reserva" })), /tipo=in\.\(reserva,liberacao\)/);
  assert.doesNotMatch(consultaMovimentos({ tipo: "venda);drop", produtoId: "acolher,or.eq.x" }), /drop|or\.eq/);
  assert.match(consultaMovimentos({ tipo: "" }), /order=created_at\.desc/);
  assert.doesNotMatch(consultaMovimentos({ tipo: "" }), /tipo=/);
  assert.match(
    mensagemDeMovimentos(400, { code: "42703" }),
    /migration de saídas/,
  );
  assert.equal(ROTAS["/movimentos"], "movimentos");
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  const telas = await readFile(new URL("../admin/js/telas.mjs", import.meta.url), "utf8");
  const painel = await readFile(new URL("../admin/js/painel.mjs", import.meta.url), "utf8");
  assert.match(telas, /Registrar saída/);
  assert.match(painel, /Saídas e presentes/);
  assert.match(telas, /Para quem \/ observação/);
  assert.match(css, /grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/);
  assert.doesNotMatch(telas, /Foveo(?!ō)/);
});

test("entrada e ajuste chamam as funções admin, sem update direto", async () => {
  const urls = [];
  const fetchSpy = async (url, init) => {
    urls.push({ url: String(url), body: init.body });
    return resposta(200, { ok: true, disponivel: 12, reservado: 1 });
  };
  const cfg = { url: "https://exemplo", anonKey: "chave" };
  const entrada = await entradaProducao(cfg, "tok", "acolher", 10, "Fiz 10 Acolher", fetchSpy);
  assert.equal(entrada.ok, true);
  assert.match(urls[0].url, /rpc\/admin_entrada_producao$/);
  assert.match(urls[0].body, /"p_quantidade":10/);
  const ajuste = await ajusteEstoque(cfg, "tok", "permanecer", 4, "Contagem da prateleira", fetchSpy);
  assert.equal(ajuste.ok, true);
  assert.match(urls[1].url, /rpc\/admin_ajuste_estoque$/);
  assert.match(urls[1].body, /"p_disponivel":4/);
});

test("a migration da etapa 3 não abre escrita nem o anon", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261120120000_admin_etapa3.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /colecao/);
  assert.match(sql, /Coleção 2026/);
  assert.match(sql, /estoque_movimentos/);
  assert.match(sql, /admin_entrada_producao/);
  assert.match(sql, /admin_ajuste_estoque/);
  assert.match(sql, /SET search_path = pg_catalog/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /estoque_disponivel_nao_negativo/);
  assert.match(sql, /estoque_registra_movimento/);
  assert.match(sql, /REVOKE INSERT, UPDATE, DELETE ON TABLE public\.estoque FROM authenticated/);
  assert.match(sql, /GRANT SELECT ON TABLE public\.estoque_movimentos TO authenticated/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /GRANT INSERT[^;]*estoque/i);
  assert.doesNotMatch(semComentario, /GRANT UPDATE[^;]*estoque/i);
  assert.doesNotMatch(semComentario, /GRANT DELETE[^;]*estoque/i);
});

test("as telas novas cabem no computador sem cortar coluna", async () => {
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  const telas = await readFile(new URL("../admin/js/telas.mjs", import.meta.url), "utf8");
  assert.match(telas, /Aguardando envio/);
  assert.match(telas, /Entrada de produção/);
  assert.match(telas, /Registrar saída/);
  assert.match(telas, /Ajuste rápido/);
  assert.match(telas, /Saldo depois/);
  assert.match(telas, /Última compra/);
  assert.match(telas, /data-abrir-pedido/);
  assert.doesNotMatch(telas, /Foveo(?!ō)/);
  assert.match(css, /td\[data-campo="obs"\][\s\S]*white-space:\s*normal/);
  assert.match(css, /word-break:\s*normal/);
  assert.doesNotMatch(css, /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(css, /word-break:\s*break-all/);
  assert.match(telas, /class:\s*"th-num"/);
  assert.match(css, /\.lista-clientes th\.th-num[\s\S]*text-align:\s*right/);
  assert.match(css, /\.marca-entrada\s*\{[\s\S]*max-width:\s*calc\(100vw - 3rem\)/);
  assert.match(css, /max-width:\s*59\.99rem\)[\s\S]*\.nav\s*\{[\s\S]*position:\s*static/);
});

test("resumo da etiqueta avisa saldo curto e não libera a compra", () => {
  const curto = resumoEtiquetas({
    quantidade: 2,
    gerar: 0,
    total_centavos: 5000,
    saldo_centavos: 1200,
    falta_centavos: 3800,
    pode_comprar: false,
  });
  assert.match(curto.frase, /2 pedidos/);
  assert.equal(curto.falta.replace(/\s/g, " "), "R$ 38,00");
  assert.equal(curto.podeComprar, false);

  const ok = resumoEtiquetas({
    quantidade: 1,
    gerar: 0,
    total_centavos: 1800,
    saldo_centavos: 5000,
    falta_centavos: 0,
    pode_comprar: true,
  });
  assert.equal(ok.podeComprar, true);
  assert.equal(ok.falta, "");
});

test("compra de etiqueta lista cada falha com o código e o motivo", () => {
  assert.deepEqual(linhasFalhasEtiquetas({
    ok: false,
    mensagem: "Alguma etiqueta não foi comprada. As outras seguiram.",
    falhas: [
      { codigo: "261127001", motivo: "O Melhor Envio recusou o carrinho (HTTP 422): agency: inválida. Nada foi comprado.", http: 422 },
      { codigo: "", motivo: "" },
      null,
    ],
  }), [
    "#261127001: O Melhor Envio recusou o carrinho (HTTP 422): agency: inválida. Nada foi comprado.",
    "Não foi comprada.",
  ]);
  assert.deepEqual(linhasFalhasEtiquetas({ ok: true, falhas: [] }), []);
  assert.deepEqual(linhasFalhasEtiquetas(null), []);
});

test("etiqueta só para envio pago, e o rastreio aponta a transportadora", () => {
  const pago = pedidoFixture({ status: "pago", entrega_tipo: "envio", me_order_id: "", rastreio: "" });
  assert.equal(podeGerarEtiqueta(pago), true);
  assert.equal(podeImprimirEtiqueta(pago), false);
  const gerada = pedidoFixture({
    status: "etiqueta_gerada",
    me_order_id: "9b1c2d3e-4f50-6789-abcd-ef0123456789",
    rastreio: "AA123456789BR",
  });
  assert.equal(podeGerarEtiqueta(gerada), false);
  assert.equal(podeImprimirEtiqueta(gerada), true);
  assert.equal(podeGerarEtiqueta(pedidoFixture({ teste: true })), false);
  assert.equal(podeGerarEtiqueta(pedidoFixture({ entrega_tipo: "retirada" })), false);
  const conferir = pedidoFixture({
    status: "pago",
    me_order_id: "9b1c2d3e-4f50-6789-abcd-ef0123456789",
    me_status: "precisa_conferir",
    rastreio: "",
  });
  assert.equal(precisaConferirEtiqueta(conferir), true);
  assert.equal(podeGerarEtiqueta(conferir), false);
  assert.equal(rotuloMeStatus("precisa_conferir"), "Precisa conferir");
  const links = linksRastreio("LGI-ME262H5H7S2BR");
  assert.deepEqual(links.map((l) => l.rotulo), ["Acompanhar nos Correios", "Acompanhar no Melhor Rastreio"]);
  assert.equal(links[0].url, "https://rastreamento.correios.com.br/app/index.php?objetos=LGI-ME262H5H7S2BR");
  assert.equal(links[1].url, "https://www.melhorrastreio.com.br/rastreio/LGI-ME262H5H7S2BR");
  assert.deepEqual(linksRastreio("abc"), []);
  assert.equal(limparRastreio(" LGI-ME262H5H7S2BR \n"), "LGI-ME262H5H7S2BR");
  assert.equal(limparRastreio("AA 123.456.789 BR"), "AA123456789BR");
  assert.equal(rotuloMeStatus("posted"), "Postada");
  assert.equal(rotuloOrigem("melhor_envio"), "Melhor Envio");
});

test("a etapa 4 não abre pedidos nem e-mails para anon", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261120180000_admin_etapa4_envio.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /search_path = pg_catalog/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /melhor_envio/);
  assert.match(sql, /pedido_emails/);
  assert.match(sql, /interval '2 minutes'/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_registrar_etiqueta/);
  assert.match(sql, /TO service_role/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /GRANT[^;]*pedido_emails[^;]*TO authenticated/i);

  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  assert.match(app, /Gerar etiquetas da quarta/);
  assert.match(app, /tituloEtiquetasLote|quarta_lote_fmt/);
  assert.match(app, /Comprar etiquetas/);
  assert.match(app, /Não vou comprar/);
  assert.match(app, /Imprimir em A4/);
  assert.match(app, /Imprimir na térmica/);
  assert.match(app, /notificarCliente/);
  assert.match(app, /Conferir etiqueta/);
  assert.match(app, /Não compre outra/);
  assert.match(app, /data-conferir-etiqueta/);

  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  assert.match(css, /\.detalhe-topo[\s\S]*position:\s*sticky/);
  assert.match(css, /scroll-margin-top:\s*5\.5rem/);
});

test("a etapa 5 guarda o token e os avisos fora do anon", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261120220000_admin_etapa5_avisos.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /REVOKE ALL ON TABLE private\.melhor_envio_oauth FROM PUBLIC, anon, authenticated, service_role/);
  assert.match(sql, /FOR UPDATE/);
  assert.match(sql, /avisos_dedupe/);
  assert.match(sql, /p_depois >= 3/);
  assert.match(sql, /foveo_manutencao_diaria/);
  assert.match(sql, /30 11 \* \* \*/);
  assert.match(sql, /GRANT SELECT ON TABLE public\.avisos TO authenticated/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /INSERT INTO private\.melhor_envio_oauth/);
  assert.match(sql, /access_token, refresh_token, expires_at/);
  assert.match(sql, /timestamptz '2026-12-20/);

  const telas = await readFile(new URL("../admin/js/telas.mjs", import.meta.url), "utf8");
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  assert.equal(ROTAS["/avisos"], "avisos");
  assert.match(telas, /Avisos/);
  assert.match(telas, /Resolver/);
  assert.match(telas, /Nenhum aviso por aqui/);
  assert.doesNotMatch(telas, /Foveo(?!ō)/);
  assert.match(css, /grid-template-columns:\s*repeat\(8,/);
  assert.equal(rotuloTipoAviso("estoque_baixo"), "Estoque baixo");
  assert.equal(rotuloTipoAviso("saldo_baixo"), "Saldo do frete");
  const aviso = normalizarAviso({
    id: "9b1c2d3e-4f50-6789-abcd-ef0123456789",
    tipo: "token_melhor_envio",
    mensagem: "Não consegui renovar o token do Melhor Envio.",
    resolvido: false,
    created_at: "2026-11-20T14:00:00.000Z",
  });
  assert.equal(aviso.tipo, "token_melhor_envio");
  assert.equal(normalizarAviso({ ...aviso, tipo: "outro" }), null);
  assert.equal(rotuloTipoAviso("feedback_novo"), "Feedback");
  assert.equal(ROTAS["/respostas"], "respostas");
});

test("marcar e apagar resposta pedem só id e is_test na representação", async () => {
  const urls = [];
  const fetchSpy = async (url, init) => {
    urls.push({
      url: String(url),
      method: init.method,
      prefer: init.headers.Prefer,
      body: init.body,
    });
    return resposta(200, [{ id: "11111111-1111-4111-8111-111111111111", is_test: true }]);
  };
  const cfg = { url: "https://exemplo", anonKey: "chave" };
  const id = "11111111-1111-4111-8111-111111111111";

  const marcar = await marcarRespostaTeste(cfg, "tok", id, true, fetchSpy);
  assert.equal(marcar.ok, true);
  assert.equal(urls[0].method, "PATCH");
  assert.equal(urls[0].prefer, "return=representation");
  assert.match(urls[0].url, /\/rest\/v1\/feedback_respostas\?id=eq\.[0-9a-f-]+&select=id,is_test$/);
  assert.doesNotMatch(urls[0].url, /ip_hash/);
  assert.match(urls[0].body, /"is_test":true/);

  const apagar = await apagarResposta(cfg, "tok", id, fetchSpy);
  assert.equal(apagar.ok, true);
  assert.equal(urls[1].method, "DELETE");
  assert.equal(urls[1].prefer, "return=representation");
  assert.match(urls[1].url, /\/rest\/v1\/feedback_respostas\?id=eq\.[0-9a-f-]+&select=id,is_test$/);
  assert.doesNotMatch(urls[1].url, /ip_hash/);
});

test("o resumo do feedback conta nota, vela e período", async () => {
  const boa = normalizarResposta({
    id: "11111111-1111-4111-8111-111111111111",
    created_at: "2026-11-04T15:00:00.000Z",
    candles: ["Acolher", "Despertar"],
    rating: 5,
    sensacao: "Quente na pele",
    mudaria: "",
    depoimento: "Indicaria",
    instagram_share: "Sim, anônimo",
    novidades: "Sim",
    nome: "Ana",
    contato: "ana@exemplo.com",
    source: "foveoatelie.com.br",
    is_test: false,
  });
  const teste = normalizarResposta({
    id: "22222222-2222-4222-8222-222222222222",
    created_at: "2026-10-02T15:00:00.000Z",
    candles: ["Não lembro"],
    rating: 2,
    sensacao: "",
    mudaria: "",
    depoimento: "",
    instagram_share: "Não",
    novidades: "Não",
    is_test: true,
  });
  assert.equal(normalizarResposta({ ...boa, rating: 9 }), null);
  assert.equal(normalizarResposta({ ...boa, candles: ["Outra"] }), null);
  assert.ok(boa);
  assert.equal(boa.dia, "2026-11-04");
  const semTeste = filtrarRespostas([boa, teste], { mostrarTestes: false, de: "", ate: "" });
  assert.deepEqual(semTeste.map((item) => item.id), [boa.id]);
  const novembro = filtrarRespostas([boa, teste], {
    mostrarTestes: true,
    de: "2026-11-01",
    ate: "2026-11-30",
  });
  assert.deepEqual(novembro.map((item) => item.id), [boa.id]);
  assert.equal(validarPeriodoFeedback("2026-11-30", "2026-11-01"), "A data inicial precisa ser antes da final.");
  assert.equal(validarPeriodoFeedback("", "2026-11-01"), "Informe o começo e o fim do período.");
  const resumo = resumoRespostas([boa]);
  assert.equal(resumo.total, 1);
  assert.equal(resumo.media, "5,0");
  assert.equal(resumo.querem, 1);
  assert.equal(formatarMediaNota([boa, { rating: 4 }]), "4,5");
  assert.equal(contagemVelas([boa]).find((item) => item.rotulo === "Acolher").valor, 1);
  assert.equal(contagemVelas([boa]).find((item) => item.rotulo === "Permanecer").valor, 0);
  assert.equal(resumo.textos[0].itens[0].texto, "Quente na pele");
  assert.equal(resumo.textos[1].itens.length, 0);
  assert.equal(resumo.contatos[0].nome, "Ana");
  assert.equal(contatoResposta(boa).modo, "antigo");
  assert.equal(contatoResposta(boa).contato, "ana@exemplo.com");
  const nova = normalizarResposta({
    ...boa,
    id: "33333333-3333-4333-8333-333333333333",
    nome: "",
    contato: "",
    nome_completo: "Maria Silva",
    whatsapp: "5511988887777",
    email: "maria@exemplo.com",
  });
  assert.equal(contatoResposta(nova).modo, "novo");
  assert.equal(contatoResposta(nova).nome, "Maria Silva");
  assert.equal(linkWhatsApp(nova.whatsapp), "https://wa.me/5511988887777");
  assert.equal(formatarTelefone(nova.whatsapp), "(11) 98888-7777");
  const resumoNovo = resumoRespostas([nova]);
  assert.equal(resumoNovo.contatos[0].nome, "Maria Silva");
  assert.equal(resumoNovo.contatos[0].whatsapp, "5511988887777");
  assert.equal(resumoNovo.contatos[0].email, "maria@exemplo.com");
  const storage = memoria();
  assert.equal(lerMostrarTestesRespostas(storage), false);
  gravarMostrarTestesRespostas(storage, true);
  assert.equal(lerMostrarTestesRespostas(storage), true);

  const sql = await readFile(
    new URL("../supabase/migrations/20261123210000_feedback_respostas.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /feedback_novo/);
  assert.match(sql, /is_test boolean NOT NULL DEFAULT false/);
  assert.match(sql, /interval '1 hour'/);
  assert.match(sql, /interval '20 seconds'/);
  assert.match(sql, /v_recentes >= 6/);
  assert.match(sql, /GRANT UPDATE \(is_test\)/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.enviar_feedback\(jsonb\) TO service_role/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /GRANT INSERT/i);

  const contato = await readFile(
    new URL("../supabase/migrations/20261124120000_feedback_contato.sql", import.meta.url),
    "utf8",
  );
  const contatoSemComentario = contato.replace(/--.*$/gm, "");
  assert.match(contato, /ADD COLUMN nome_completo text/);
  assert.match(contato, /ADD COLUMN whatsapp text/);
  assert.match(contato, /ADD COLUMN email text/);
  assert.match(contato, /GRANT SELECT \(nome_completo, whatsapp, email\)/);
  assert.match(contato, /jsonb_exists\(p_payload, 'whatsapp'\)/);
  assert.match(contato, /v_novidades = 'Sim' AND v_whatsapp = '' AND v_email = ''/);
  assert.doesNotMatch(contatoSemComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(contato, /DROP TABLE/);
  const cssRespostas = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  assert.match(cssRespostas, /\.nav-icone\s*\{[^}]*display:\s*block/);
  assert.match(cssRespostas, /\.resposta-dl a/);
  assert.match(cssRespostas, /grid-template-columns:\s*repeat\(8,/);
});

test("expirado e recusado no painel também devolvem estoque uma vez", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261127120000_liberar_reserva_ao_expirar.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /admin_alterar_status_pedido/);
  assert.match(semComentario, /p_status IN \('cancelado', 'expirado', 'recusado'\)/);
  assert.match(semComentario, /PERFORM private\.restaurar_estoque_pedido\(ped\)/);
  assert.match(sql, /estoque_restaurado_em = COALESCE\(estoque_restaurado_em, pg_catalog\.now\(\)\)/);
  assert.match(sql, /corrigir_reservas_presas_expirados\.sql/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);

  const correcao = await readFile(
    new URL("../supabase/scripts/corrigir_reservas_presas_expirados.sql", import.meta.url),
    "utf8",
  );
  assert.match(correcao, /origem = 'admin'/);
  assert.match(correcao, /SET reservado = GREATEST\(reservado - qtd, 0\)/);
  assert.match(correcao, /estoque_restaurado_em/);
  assert.doesNotMatch(correcao, /disponivel = disponivel \+/);
});

function pedidoEmbalar(id, extra) {
  return normalizarPedido({
    id,
    codigo: "26112" + id,
    created_at: "2026-11-27T15:30:00Z",
    pago_em: "2026-11-27T15:34:37Z",
    cliente_nome: "Ana",
    itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 2 }],
    entrega_tipo: "envio",
    status: "pago",
    teste: false,
    ...extra,
  });
}

test("Para embalar lista só pago ou etiqueta gerada sem embalado_em, sem teste, o mais antigo primeiro", () => {
  const linhas = [
    pedidoEmbalar("1", { pago_em: "2026-11-27T18:00:00Z" }),
    pedidoEmbalar("2", { pago_em: "2026-11-27T10:00:00Z", status: "etiqueta_gerada" }),
    pedidoEmbalar("3", { embalado_em: "2026-11-27T19:00:00Z" }),
    pedidoEmbalar("4", { status: "enviado" }),
    pedidoEmbalar("5", { status: "pronto_retirada", entrega_tipo: "retirada" }),
    pedidoEmbalar("6", { status: "pendente" }),
    pedidoEmbalar("7", { teste: true, pago_em: "2026-11-27T09:00:00Z" }),
  ];
  assert.deepEqual(listarParaEmbalar(linhas, false).map((p) => p.id), ["2", "1"]);
  assert.deepEqual(listarParaEmbalar(linhas, true).map((p) => p.id), ["7", "2", "1"]);
  assert.deepEqual(listarEmbalados(linhas, false).map((p) => p.id), ["3"]);
  assert.equal(rotuloHistorico({ status: "pago", evento: "desembalado" }), "Embalagem desfeita");
});

test("Para embalar soma as velas por fragrância e por produto", () => {
  const linhas = [
    pedidoEmbalar("1", { itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 2 }, { produto_id: "permanecer", nome: "Permanecer", qtd: 1 }] }),
    pedidoEmbalar("2", { itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 3 }] }),
    pedidoEmbalar("3", { teste: true, itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 9 }] }),
  ];
  const lista = listarParaEmbalar(linhas, false);
  const totais = totaisPorVela(lista);
  assert.deepEqual(totais.velas.map((v) => [v.nome, v.qtd]), [["Acolher", 5], ["Permanecer", 1]]);
  assert.equal(totais.total, 6);
  assert.deepEqual(velasParaEmbalarPorProduto(linhas), { acolher: 5, permanecer: 1 });
  const resumo = resumoInicio(linhas, new Date("2026-11-28T12:00:00Z"));
  assert.equal(resumo.paraEmbalar, 2);
  assert.equal(resumo.velasParaEmbalar, 6);
});

test("juntarEstoque leva a quantidade paga aguardando embalagem", () => {
  const produtos = [{ id: "acolher", nome: "Acolher", ordem: 1 }, { id: "despertar", nome: "Despertar", ordem: 2 }];
  const linhas = [{ produto_id: "acolher", disponivel: 5, reservado: 1 }, { produto_id: "despertar", disponivel: 2, reservado: 0 }];
  const velas = juntarEstoque(produtos, linhas, { acolher: 4 });
  assert.equal(velas[0].paraEmbalar, 4);
  assert.equal(velas[1].paraEmbalar, 0);
  assert.equal(juntarEstoque(produtos, linhas)[0].paraEmbalar, null);
});

test("tempoDesde e etiqueta no card de embalar", () => {
  const agora = new Date("2026-11-29T12:00:00Z");
  assert.equal(tempoDesde("2026-11-29T11:59:40Z", agora), "agora");
  assert.equal(tempoDesde("2026-11-29T11:15:00Z", agora), "há 45 min");
  assert.equal(tempoDesde("2026-11-29T07:00:00Z", agora), "há 5 h");
  assert.equal(tempoDesde("2026-11-28T11:00:00Z", agora), "há 1 dia");
  assert.equal(tempoDesde("2026-11-25T11:00:00Z", agora), "há 4 dias");
  assert.equal(tempoDesde("", agora), "");
  assert.equal(rotuloEtiquetaEmbalar(pedidoEmbalar("1")), "Etiqueta não gerada");
  assert.equal(rotuloEtiquetaEmbalar(pedidoEmbalar("1", { entrega_tipo: "retirada" })), "Sem etiqueta (retirada)");
  assert.match(rotuloEtiquetaEmbalar(pedidoEmbalar("1", { status: "etiqueta_gerada", rastreio: "AB123", me_order_id: "x" })), /^Etiqueta gerada/);
});

test("histórico mostra Embalado e movimento traz o código do pedido", () => {
  assert.equal(rotuloHistorico({ status: "pago", evento: "embalado" }), "Embalado");
  assert.equal(rotuloHistorico({ status: "pago", evento: "" }), "Pago");
  const mov = normalizarMovimento({
    id: "m1",
    produto_id: "acolher",
    tipo: "venda",
    quantidade: -1,
    saldo_disponivel: 4,
    saldo_reservado: 0,
    pedido_id: "p1",
    pedidos: { codigo: "261127001" },
    created_at: "2026-11-27T16:13:22Z",
  });
  assert.equal(mov.pedido_codigo, "261127001");
  assert.equal(normalizarMovimento({ quantidade: 1, saldo_disponivel: 1, pedidos: null }).pedido_codigo, "");
});

test("marcarEmbalado chama a RPC e a lista filtra no servidor", async () => {
  const chamadas = [];
  const fetchSpy = async (url, init) => {
    chamadas.push({ url, body: init && init.body });
    return resposta(200, url.includes("/rpc/") ? { ok: true } : []);
  };
  const cfg = { url: "https://exemplo.supabase.co", anonKey: "anon" };
  const r = await marcarEmbalado(cfg, "tok", "abc", fetchSpy);
  assert.equal(r.ok, true);
  assert.match(chamadas[0].url, /rpc\/admin_marcar_embalado$/);
  assert.match(chamadas[0].body, /"p_pedido_id":"abc"/);
  await listarPedidosParaEmbalar(cfg, "tok", fetchSpy);
  assert.match(decodeURIComponent(chamadas[1].url), /status=in\.\(pago,etiqueta_gerada\)/);
  assert.doesNotMatch(chamadas[1].url, /embalado_em=is/);
  await desfazerEmbalado(cfg, "tok", "abc", fetchSpy);
  assert.match(chamadas[2].url, /rpc\/admin_desfazer_embalado$/);
  assert.match(chamadas[2].body, /"p_pedido_id":"abc"/);
  assert.equal(mensagemDeAcao({ erro: "nao_embalavel" }), "Só pedido pago, ainda não enviado, pode ser marcado como embalado.");
  assert.equal(ROTAS["/embalar"], "embalar");
});

test("CPF aceita com ou sem máscara, confere os dígitos e aparece mascarado", () => {
  assert.deepEqual(validarCpf("529.982.247-25"), { ok: true, cpf: "52998224725" });
  assert.deepEqual(validarCpf(" 52998224725 "), { ok: true, cpf: "52998224725" });
  assert.deepEqual(validarCpf("123.456.789-09"), { ok: true, cpf: "12345678909" });
  assert.equal(validarCpf("").ok, false);
  assert.equal(validarCpf("5299822472").mensagem, "O CPF tem 11 números.");
  assert.equal(validarCpf("529.982.247-24").ok, false);
  assert.equal(validarCpf("111.111.111-11").ok, false);
  assert.equal(mascararCpf("12345678909"), "***.456.789-**");
  assert.equal(mascararCpf(""), "");
  assert.equal(mensagemDeAcao({ ok: false, erro: "cpf_invalido" }), "Esse CPF não é válido. Confira os números.");
});

test("salvar CPF chama a RPC do admin só com os dígitos", async () => {
  const chamadas = [];
  const fetchSpy = async (url, init) => {
    chamadas.push({ url, init });
    return resposta(200, { ok: true });
  };
  const cfg = { url: "https://exemplo.supabase.co", anonKey: "anon" };
  const r = await salvarCpfPedido(cfg, "tok", "abc", "12345678909", fetchSpy);
  assert.equal(r.ok, true);
  assert.match(chamadas[0].url, /rpc\/admin_salvar_cpf_pedido$/);
  assert.equal(chamadas[0].init.method, "POST");
  assert.equal(chamadas[0].init.headers.Authorization, "Bearer tok");
  assert.deepEqual(JSON.parse(chamadas[0].init.body), { p_pedido_id: "abc", p_cpf: "12345678909" });
});

test("401 do gateway vira sessão expirada, sem o texto em inglês", () => {
  const gateway = { ok: false, status: 401, body: { code: "UNAUTHORIZED_ASYMMETRIC_JWT", message: "Invalid JWT" } };
  assert.equal(mensagemDeResposta(gateway, "Não consegui montar o resumo."), "A sessão expirou. Entre de novo.");
  const postgrest = { ok: false, status: 401, body: { code: "PGRST301", message: "JWT expired" } };
  assert.equal(mensagemDeResposta(postgrest, "Não foi possível salvar o CPF."), "A sessão expirou. Entre de novo.");
  const outro = { ok: false, status: 500, body: { message: "Internal Server Error" } };
  assert.equal(mensagemDeResposta(outro, "Não consegui montar o resumo."), "Não consegui montar o resumo.");
  const daFuncao = { ok: false, status: 503, body: { ok: false, erro: "indisponivel", mensagem: "Melhor Envio ainda não está configurado." } };
  assert.equal(mensagemDeResposta(daFuncao, "x"), "Melhor Envio ainda não está configurado.");
});

test("a migration do CPF grava só dígitos válidos e exige o admin", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261204120000_admin_salvar_cpf_pedido.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /admin_salvar_cpf_pedido\(/);
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /SET search_path = pg_catalog/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /cpf_invalido/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_salvar_cpf_pedido\(uuid, text\) FROM PUBLIC, anon/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /GRANT[^;]*ON TABLE/i);
});

test("a migration de Para embalar grava embalado_em, histórico e pedido_id nos movimentos", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261129200000_para_embalar_e_movimentos_com_pedido.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /ADD COLUMN IF NOT EXISTS embalado_em timestamptz/);
  assert.match(sql, /admin_marcar_embalado/);
  assert.match(sql, /SET search_path = pg_catalog/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /'embalado'/);
  assert.match(sql, /'desembalado'/);
  assert.match(sql, /admin_desfazer_embalado/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_desfazer_embalado\(uuid\) TO authenticated/);
  assert.doesNotMatch(semComentario, /SET embalado_em = (pg_catalog\.)?now\(\)\s+WHERE status/);
  assert.doesNotMatch(semComentario, /UPDATE public\.pedidos\s+SET embalado_em[^;]*WHERE (?!id = ped\.id)/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_marcar_embalado\(uuid\) TO authenticated/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  for (const nome of ["reservar_pedido", "aplicar_retorno_mp", "liberar_pedido", "expirar_reservas", "restaurar_estoque_pedido"]) {
    assert.match(sql, new RegExp("CREATE OR REPLACE FUNCTION private\\." + nome));
  }
  const updates = semComentario.match(/UPDATE public\.estoque\n/g) || [];
  const marcas = semComentario.match(/PERFORM private\.marcar_pedido_estoque\(/g) || [];
  assert.equal(updates.length, marcas.length);
  assert.match(sql, /e7c73b3f-24c3-4c9a-91e2-10f92ba1c556/);
  assert.match(sql, /261127001/);
});


test("preço sugerido da venda manual espelha a regra da loja", () => {
  assert.equal(precoSugeridoCentavos(0), 0);
  assert.equal(precoSugeridoCentavos(1), 6000);
  assert.equal(precoSugeridoCentavos(2), 11000);
  assert.equal(precoSugeridoCentavos(3), 15000);
  assert.equal(precoSugeridoCentavos(4), 21000);
  assert.equal(precoSugeridoCentavos(5), 26000);
  assert.equal(precoSugeridoCentavos(6), 30000);
  assert.equal(reaisParaCampo(11050), "110,50");
  assert.equal(lerReais("110"), 11000);
  assert.equal(lerReais("110,5"), 11050);
  assert.equal(lerReais("R$ 1.234,50"), 123450);
  assert.equal(lerReais("1,234"), null);
  assert.equal(lerReais(""), null);
});

test("validar venda manual exige nome, pelo menos uma vela e total", () => {
  const velas = [
    { id: "acolher", nome: "Acolher", disponivel: 10 },
    { id: "despertar", nome: "Despertar", disponivel: 2 },
  ];
  const base = rascunhoVendaVazio(velas, new Date("2026-12-05T15:00:00-03:00"), "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  const vazio = validarVendaManual(base, velas, new Date("2026-12-05T15:00:00-03:00"));
  assert.equal(vazio.ok, false);
  assert.ok(vazio.erros.velas);
  assert.ok(vazio.erros.nome);
  assert.ok(vazio.erros.total);

  const ok = validarVendaManual({
    ...base,
    quantidades: { acolher: "2", despertar: "" },
    nome: "Maria",
    total: "110,00",
    forma: FORMAS_PAGAMENTO_MANUAL[0],
    entrega: ENTREGAS_MANUAL[0].valor,
    data: "2026-12-05",
  }, velas, new Date("2026-12-05T15:00:00-03:00"));
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.corpo.p_itens, [{ produto_id: "acolher", qtd: 2 }]);
  assert.equal(ok.corpo.p_total_centavos, 11000);
  assert.equal(ok.corpo.p_cliente_nome, "Maria");
  assert.equal(ok.corpo.p_idempotency_key, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");

  const semEstoque = validarVendaManual({
    ...base,
    quantidades: { acolher: "", despertar: "3" },
    nome: "Maria",
    total: "150,00",
  }, velas, new Date("2026-12-05T15:00:00-03:00"));
  assert.equal(semEstoque.ok, false);
  assert.match(semEstoque.erros.velas, /Despertar/);
  assert.equal(totalVelasRascunho({ acolher: "2", despertar: "1" }), 3);
  assert.match(gerarChaveVenda({ randomUUID: () => "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" }), /bbbbbbbb/);
});

test("venda manual grava Brasil e outro país só com dígitos", () => {
  const velas = [{ id: "acolher", nome: "Acolher", disponivel: 10 }];
  const agora = new Date("2026-12-05T15:00:00-03:00");
  const base = rascunhoVendaVazio(velas, agora, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  const checar = (telefone) => validarVendaManual({
    ...base,
    quantidades: { acolher: "1" },
    nome: "Maria",
    total: "60,00",
    telefone,
  }, velas, agora);

  assert.equal(checar("(31) 99609-9111").corpo.p_cliente_telefone, "31996099111");
  assert.equal(checar("5531996099111").corpo.p_cliente_telefone, "5531996099111");
  assert.equal(checar("(31) 3333-4444").corpo.p_cliente_telefone, "3133334444");
  assert.equal(checar("+55 (31) 3333-4444").corpo.p_cliente_telefone, "553133334444");
  assert.equal(checar("+54 9 11 2345-6789").corpo.p_cliente_telefone, "5491123456789");
  assert.equal(checar("5491123456789").corpo.p_cliente_telefone, "5491123456789");
  assert.equal(checar("+1 202 555 1234").corpo.p_cliente_telefone, "12025551234");
  assert.equal(checar("").corpo.p_cliente_telefone, null);
  assert.equal(checar("abc").ok, true);
  assert.equal(checar("abc").corpo.p_cliente_telefone, null);

  const curto = checar("123");
  assert.equal(curto.ok, false);
  assert.match(curto.erros.telefone, /outro país/);
  assert.equal(curto.erros.telefone, mensagemDeAcao({ erro: "telefone_invalido" }));
  assert.equal(checar("+123456789012345").ok, false);
  assert.equal(checar("12345678901234").ok, false);
});

test("pedido manual: selo, status sem reembolso e sem etiqueta", () => {
  const manual = pedidoFixture({ origem: "manual", frete: { id: "combinada", servico: "Entrega combinada" }, entrega_tipo: "retirada" });
  const site = pedidoFixture({ origem: "site" });
  assert.equal(pedidoManual(manual), true);
  assert.equal(pedidoManual(site), false);
  assert.equal(pedidoNotificaCliente(manual), false);
  assert.equal(pedidoNotificaCliente(site), true);
  assert.equal(rotuloEntrega(manual), "Entrega combinada");
  assert.ok(!opcoesStatusPedido(manual).includes("reembolsado"));
  assert.ok(!opcoesStatusPedido(manual).includes("pendente"));
  assert.ok(opcoesStatusPedido(manual).includes("cancelado"));
  assert.deepEqual(opcoesStatusPedido({ ...manual, status: "cancelado" }), ["cancelado"]);
  assert.equal(podeGerarEtiqueta({ ...manual, entrega_tipo: "envio", status: "pago" }), false);
  assert.equal(podeImprimirEtiqueta({ ...manual, me_order_id: 1, me_status: "released" }), false);
  assert.equal(precisaConferirEtiqueta({ ...manual, entrega_tipo: "envio", me_status: "pending" }), false);
  assert.match(rotuloEtiquetaEmbalar(manual), /manual/i);
  assert.equal(normalizarPedido({ origem: "manual" }).origem, "manual");
  assert.equal(normalizarPedido({}).origem, "site");
  assert.match(mensagemVendaRegistrada({ codigo: "261205001", ja: false }), /#261205001/);
  assert.match(mensagemVendaRegistrada({ codigo: "261205001", ja: true }), /já estava registrada/);
  assert.match(mensagemVendaRegistrada({ codigo: "261205001", aviso: "reserva_em_risco" }), /reserva/);
  assert.match(mensagemDeAcao({ erro: "estoque", produto_nome: "Acolher", disponivel: 1 }), /1 disponível/);
  assert.match(mensagemDeAcao({ erro: "itens_invalidos" }), /vela/);
});

test("registrar venda manual chama a RPC com os parâmetros p_", async () => {
  const chamadas = [];
  const fetchSpy = async (url, init) => {
    chamadas.push({ url, body: init.body });
    return resposta(200, { ok: true, id: "1", codigo: "261205001", status: "pago", total_centavos: 11000, ja: false });
  };
  const cfg = { url: "https://exemplo.supabase.co", anonKey: "anon" };
  const corpo = {
    p_itens: [{ produto_id: "acolher", qtd: 2 }],
    p_cliente_nome: "Maria",
    p_total_centavos: 11000,
    p_forma_pagamento: "Pix direto",
    p_entrega: "combinada",
    p_data: "2026-12-05",
    p_cliente_telefone: null,
    p_cliente_email: null,
    p_observacoes: null,
    p_idempotency_key: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  };
  const r = await registrarVendaManual(cfg, "tok", corpo, fetchSpy);
  assert.equal(r.ok, true);
  assert.match(chamadas[0].url, /rpc\/admin_registrar_venda_manual$/);
  assert.deepEqual(JSON.parse(chamadas[0].body), corpo);
});

test("a migration de venda manual baixa estoque uma vez, marca e-mails e exige admin", async () => {
  const sql = await readFile(
    new URL("../supabase/migrations/20261205120000_admin_venda_manual.sql", import.meta.url),
    "utf8",
  );
  const semComentario = sql.replace(/--.*$/gm, "");
  assert.match(sql, /ADD COLUMN IF NOT EXISTS origem/);
  assert.match(sql, /DEFAULT 'site'/);
  assert.match(sql, /admin_registrar_venda_manual\(/);
  assert.match(sql, /SECURITY DEFINER/);
  assert.match(sql, /SET search_path = pg_catalog/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /private\.marcar_pedido_estoque/);
  assert.match(sql, /foveo\.estoque_obs/);
  assert.match(sql, /Venda manual/);
  assert.match(sql, /INSERT INTO public\.pedido_emails/);
  assert.match(sql, /enviado_em/);
  assert.match(sql, /pagamento_confirmado/);
  assert.match(sql, /origem.*manual|'manual'/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_registrar_venda_manual/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_registrar_venda_manual/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /mp_order_id\s*=/);
  assert.doesNotMatch(semComentario, /me_order_id\s*=/);
  assert.doesNotMatch(semComentario, /admin_ajuste_estoque/);
});

test("o painel tem o botão e o diálogo de venda manual", async () => {
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  const css = await readFile(new URL("../admin/css/admin.css", import.meta.url), "utf8");
  const telas = await readFile(new URL("../admin/js/telas.mjs", import.meta.url), "utf8");
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  const design = await readFile(new URL("../DESIGN.md", import.meta.url), "utf8");
  assert.match(app, /Registrar venda manual/);
  assert.match(app, /Número de fora do Brasil vai com \+ e o código do país/);
  assert.match(app, /placeholder: "\(31\) 99999-0000 ou \+54 9 11 2345-6789"/);
  assert.match(app, /venda-ajuda-telefone/);
  assert.match(app, /data-venda-manual/);
  assert.match(app, /form-venda-manual/);
  assert.match(app, /seloManual|text: "Manual"/);
  assert.match(app, /Cancelar venda manual/);
  assert.match(app, /pedidoNotificaCliente/);
  assert.match(css, /\.dialogo-venda/);
  assert.match(css, /\.venda-vela/);
  assert.match(telas, /descreverTelefone\(cliente\.telefone\)/);
  assert.match(telas, /tel-bandeira/);
  assert.match(telas, /aria-hidden": "true"/);
  assert.match(app, /venda-pais-telefone/);
  assert.match(app, /tel-bandeira/);
  assert.match(css, /\.tel-bandeira/);
  assert.match(css, /aria-hidden|flex:\s*none/);
  assert.match(telas, /pedidoManual\(pedido\)/);
  assert.match(telas, /text: "Manual"/);
  assert.match(readme, /admin_registrar_venda_manual/);
  assert.match(design, /Selo Manual/);
});


test("o painel tem a rota e o item de menu Para embalar", async () => {
  const app = await readFile(new URL("../admin/js/app.mjs", import.meta.url), "utf8");
  const toml = await readFile(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.match(app, /\["\/embalar", "Embalar", "embalar"\]/);
  assert.match(toml, /from = "\/embalar"/);
});

function pedidoFixture(extra) {
  return normalizarPedido({
    id: "00000000-0000-0000-0000-000000000000",
    codigo: "261119000",
    created_at: "2026-11-19T17:00:00.000Z",
    cliente_nome: "Cliente",
    cliente_email: "cliente@exemplo.com",
    cliente_telefone: "31999990000",
    itens: [{ produto_id: "acolher", nome: "Acolher", qtd: 1, preco_unitario_centavos: 6000 }],
    entrega_tipo: "envio",
    endereco: { cidade: "BH", uf: "MG" },
    frete_centavos: 0,
    subtotal_centavos: 6000,
    desconto_centavos: 0,
    total_centavos: 6000,
    status: "pago",
    teste: false,
    ...extra,
  });
}

function memoria() {
  const dados = new Map();
  return {
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  };
}

function resposta(status, corpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => corpo,
  };
}
