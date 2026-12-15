// Testes de integração SQL dos cupons: sobe um Postgres local, aplica o
// bootstrap + migration e exercita validar_cupom / reservar_pedido.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..", "..");
const DB = process.env.FOVEO_CUPONS_TEST_DB || "foveo_cupons_test";
const PGUSER = process.env.FOVEO_CUPONS_TEST_USER || "foveo";
const PGPASSWORD = process.env.FOVEO_CUPONS_TEST_PASSWORD || "foveo";
const PGHOST = process.env.PGHOST || "127.0.0.1";
const PGPORT = process.env.PGPORT || "5432";
const ENV = { ...process.env, PGUSER, PGPASSWORD, PGHOST, PGPORT, PGDATABASE: DB };

const CPF_A = "39053344705";
const CPF_B = "52998224725";

function psql(sql, db = DB) {
  return execFileSync(
    "psql",
    ["-v", "ON_ERROR_STOP=1", "-d", db, "-At", "-c", sql],
    { env: { ...ENV, PGDATABASE: db }, encoding: "utf8" },
  ).trim();
}

function psqlFile(path, db = DB) {
  execFileSync(
    "psql",
    ["-v", "ON_ERROR_STOP=1", "-d", db, "-f", path],
    { env: { ...ENV, PGDATABASE: db }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
}

function jsonRpc(sql) {
  const out = psql(sql);
  if (!out) return null;
  return JSON.parse(out);
}

function prepararBanco() {
  try {
    execFileSync("psql", ["-d", "postgres", "-c", `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${DB}' AND pid <> pg_backend_pid();`], {
      env: { ...ENV, PGDATABASE: "postgres" },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (_err) {
    // banco ainda não existe
  }
  execFileSync("psql", ["-d", "postgres", "-c", `DROP DATABASE IF EXISTS ${DB};`], {
    env: { ...ENV, PGDATABASE: "postgres" },
    encoding: "utf8",
  });
  execFileSync("psql", ["-d", "postgres", "-c", `CREATE DATABASE ${DB} OWNER ${PGUSER};`], {
    env: { ...ENV, PGDATABASE: "postgres" },
    encoding: "utf8",
  });
  psqlFile(join(__dirname, "fixtures", "cupons_bootstrap.sql"));
  psqlFile(join(ROOT, "supabase/migrations/20261215120000_cupons.sql"));
  psql(`
    INSERT INTO public.produtos (id, nome, preco_unitario_centavos, ativo) VALUES
      ('acolher', 'Acolher', 6000, true),
      ('despertar', 'Despertar', 6000, true);
    INSERT INTO public.estoque (produto_id, disponivel, reservado) VALUES
      ('acolher', 50, 0),
      ('despertar', 50, 0);
  `);
}

function criarCupom(opts) {
  const codigo = opts.codigo;
  const percentual = opts.percentual;
  const maxVelas = opts.max_velas == null ? "NULL" : String(opts.max_velas);
  const maxUsos = opts.max_usos == null ? "NULL" : String(opts.max_usos);
  const um = opts.um_por_cliente ? "true" : "false";
  const ativo = opts.ativo === false ? "false" : "true";
  const expira = opts.expira_em ? `'${opts.expira_em}'::timestamptz` : "NULL";
  const bruto = psql(`
    INSERT INTO public.cupons (codigo, percentual, max_usos, max_velas, expira_em, um_por_cliente, ativo, usos)
    VALUES ('${codigo}', ${percentual}, ${maxUsos}, ${maxVelas}, ${expira}, ${um}, ${ativo}, ${opts.usos || 0})
    RETURNING id;
  `);
  const id = bruto.split(/\s+/).find((parte) => /^[0-9a-f-]{36}$/i.test(parte));
  assert.ok(id, "criarCupom sem id: " + bruto);
  return id;
}

function payloadValidar(codigo, itens, email, cpf) {
  const corpo = {
    codigo,
    itens,
  };
  if (email) corpo.cliente_email = email;
  if (cpf) corpo.cliente_cpf = cpf;
  return `SELECT public.validar_cupom('${JSON.stringify(corpo).replace(/'/g, "''")}'::jsonb)::text;`;
}

function payloadReservar(opts) {
  const corpo = {
    idempotency_key: opts.idempotency_key || randomUUID(),
    cliente_nome: opts.nome || "Cliente Teste",
    cliente_email: opts.email || "cliente@example.com",
    cliente_telefone: opts.telefone || "31999999999",
    entrega_tipo: opts.entrega_tipo || "retirada",
    endereco: null,
    itens: opts.itens || [{ produto_id: "acolher", qtd: opts.qtd || 1 }],
    frete: {
      id: "retirada",
      transportadora: "",
      servico: "Retirar em BH (combinar)",
      preco_centavos: opts.frete_centavos || 0,
      prazo_dias: null,
    },
  };
  if (opts.cpf) corpo.cliente_cpf = opts.cpf;
  if (opts.cupom) corpo.cupom_codigo = opts.cupom;
  if (opts.entrega_tipo === "envio") {
    corpo.endereco = {
      logradouro: "Rua A",
      numero: "1",
      bairro: "Centro",
      cidade: "Belo Horizonte",
      uf: "MG",
    };
    corpo.frete = {
      id: "pac",
      transportadora: "Correios",
      servico: "PAC",
      preco_centavos: opts.frete_centavos || 1890,
      prazo_dias: 5,
    };
  }
  return `SELECT public.reservar_pedido('${JSON.stringify(corpo).replace(/'/g, "''")}'::jsonb)::text;`;
}

test("cupons SQL: preparar banco e migration", () => {
  prepararBanco();
  const tabela = psql("SELECT to_regclass('public.cupons');");
  assert.equal(tabela, "cupons");
});

test("cupons SQL: exemplos de preço com max_velas", () => {
  criarCupom({ codigo: "CEM1", percentual: 100, max_velas: 1 });
  criarCupom({ codigo: "CINQ1", percentual: 50, max_velas: 1 });

  const cemDois = jsonRpc(payloadValidar("CEM1", [{ produto_id: "acolher", qtd: 2 }]));
  assert.equal(cemDois.ok, true);
  assert.equal(cemDois.produtos_centavos, 6000);
  assert.equal(cemDois.desconto_centavos, 5000);

  const cinquentaDois = jsonRpc(payloadValidar("CINQ1", [{ produto_id: "acolher", qtd: 2 }]));
  assert.equal(cinquentaDois.ok, true);
  assert.equal(cinquentaDois.produtos_centavos, 9000);

  const cinquentaTres = jsonRpc(payloadValidar("CINQ1", [
    { produto_id: "acolher", qtd: 2 },
    { produto_id: "despertar", qtd: 1 },
  ]));
  assert.equal(cinquentaTres.ok, true);
  assert.equal(cinquentaTres.produtos_centavos, 14000);

  const cemUm = jsonRpc(payloadValidar("CEM1", [{ produto_id: "acolher", qtd: 1 }]));
  assert.equal(cemUm.ok, true);
  assert.equal(cemUm.produtos_centavos, 0);
});

test("cupons SQL: inativo, expirado e esgotado", () => {
  criarCupom({ codigo: "OFF", percentual: 50, ativo: false });
  criarCupom({ codigo: "OLD", percentual: 50, expira_em: "2020-01-01T00:00:00Z" });
  criarCupom({ codigo: "FULL", percentual: 50, max_usos: 1, usos: 0 });

  const inativo = jsonRpc(payloadValidar("OFF", [{ produto_id: "acolher", qtd: 1 }]));
  assert.equal(inativo.ok, false);
  assert.equal(inativo.erro, "cupom_invalido");

  const expirado = jsonRpc(payloadValidar("OLD", [{ produto_id: "acolher", qtd: 1 }]));
  assert.equal(expirado.ok, false);
  assert.equal(expirado.erro, "cupom_expirado");

  const reserva = jsonRpc(payloadReservar({
    cupom: "FULL",
    cpf: CPF_A,
    qtd: 1,
    email: "full@example.com",
  }));
  assert.equal(reserva.ok, true);

  const esgotado = jsonRpc(payloadValidar("FULL", [{ produto_id: "acolher", qtd: 1 }], "outro@example.com", CPF_B));
  assert.equal(esgotado.ok, false);
  assert.equal(esgotado.erro, "cupom_esgotado");
});

test("cupons SQL: um-por-cliente checa e-mail ou CPF", () => {
  criarCupom({ codigo: "UM", percentual: 10, um_por_cliente: true });

  const primeira = jsonRpc(payloadReservar({
    cupom: "UM",
    cpf: CPF_A,
    email: "um@example.com",
    qtd: 1,
  }));
  assert.equal(primeira.ok, true);

  const mesmoEmail = jsonRpc(payloadValidar(
    "UM",
    [{ produto_id: "acolher", qtd: 1 }],
    "um@example.com",
    CPF_B,
  ));
  assert.equal(mesmoEmail.ok, false);
  assert.equal(mesmoEmail.erro, "cupom_ja_usado");

  const mesmoCpf = jsonRpc(payloadValidar(
    "UM",
    [{ produto_id: "acolher", qtd: 1 }],
    "outro-um@example.com",
    CPF_A,
  ));
  assert.equal(mesmoCpf.ok, false);
  assert.equal(mesmoCpf.erro, "cupom_ja_usado");
});

test("cupons SQL: reservar_pedido com cupom e CPF obrigatório", () => {
  criarCupom({ codigo: "RET", percentual: 100, max_velas: 1 });

  const semCpf = jsonRpc(payloadReservar({
    cupom: "RET",
    qtd: 1,
    entrega_tipo: "retirada",
  }));
  assert.equal(semCpf.ok, false);
  assert.equal(semCpf.erro, "cpf");

  const ok = jsonRpc(payloadReservar({
    cupom: "RET",
    cpf: CPF_B,
    qtd: 2,
    email: "ret@example.com",
    frete_centavos: 0,
  }));
  assert.equal(ok.ok, true);
  assert.equal(ok.total_centavos, 6000);
  assert.equal(ok.cupom_desconto_centavos, 5000);
});

test("cupons SQL: pagamento confirma mesmo com cupom inativo/acima do limite", () => {
  const idCupom = criarCupom({ codigo: "TARDE", percentual: 50, max_usos: 1, usos: 0 });

  const reserva = jsonRpc(payloadReservar({
    cupom: "TARDE",
    cpf: CPF_A,
    email: "tarde@example.com",
    qtd: 1,
    frete_centavos: 1890,
    entrega_tipo: "envio",
  }));
  assert.equal(reserva.ok, true);
  const pedidoId = reserva.id;

  // Esgota o cupom com outro pedido pago direto.
  psql(`
    UPDATE public.cupons SET usos = 1, ativo = false WHERE id = '${idCupom}';
    UPDATE public.pedidos SET status = 'expirado' WHERE id = '${pedidoId}';
  `);

  const pago = jsonRpc(`
    SELECT public.aplicar_retorno_mp(
      '${pedidoId}'::uuid,
      'ord_teste',
      'pay_teste',
      'processed',
      'accredited',
      4890,
      'pago'
    )::text;
  `);
  assert.equal(pago.ok, true);
  assert.equal(pago.status, "pago");
  assert.equal(pago.cupom_revisao, true);

  const ped = jsonRpc(`
    SELECT jsonb_build_object(
      'status', status,
      'cupom_revisao', cupom_revisao,
      'usos', (SELECT usos FROM public.cupons WHERE id = '${idCupom}'),
      'notas', COALESCE(notas_internas, '')
    )::text
    FROM public.pedidos WHERE id = '${pedidoId}';
  `);
  assert.equal(ped.status, "pago");
  assert.equal(ped.cupom_revisao, true);
  assert.equal(ped.usos, 2);
  assert.match(ped.notas, /limite|inativo/i);
});

test("cupons SQL: migration aplica sem ambiguidade em avaliar_cupom", () => {
  // Se a variável codigo colidir com a coluna, este SELECT estoura.
  const ok = jsonRpc(payloadValidar("CEM1", [{ produto_id: "acolher", qtd: 1 }]));
  assert.equal(ok.ok, true);
  assert.equal(ok.codigo, "CEM1");
});

// Garante que o arquivo da migration existe e menciona o truncamento.
test("cupons SQL: migration documenta truncamento a favor da loja", () => {
  const sql = readFileSync(join(ROOT, "supabase/migrations/20261215120000_cupons.sql"), "utf8");
  assert.match(sql, /trunca a favor da loja/);
  assert.match(sql, /codigo_norm/);
});
