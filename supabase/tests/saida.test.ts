import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { rotuloMovimento, textoParaQuem } from "../../admin/js/painel.mjs";

async function sqlDaSaida() {
  const sql = await readFile(
    new URL("../migrations/20261207153000_admin_saida_estoque.sql", import.meta.url),
    "utf8",
  );
  const inicio = sql.indexOf("FUNCTION public.admin_registrar_saida");
  const fim = sql.indexOf("COMMENT ON FUNCTION public.admin_registrar_saida");
  assert.ok(inicio > 0 && fim > inicio);
  return { sql, fn: sql.slice(inicio, fim), semComentario: sql.replace(/--.*$/gm, "") };
}

test("admin_registrar_saida baixa o disponível e recusa saldo negativo", async () => {
  const { fn } = await sqlDaSaida();
  const update = fn.match(/UPDATE\s+public\.estoque[\s\S]*?RETURNING[\s\S]*?;/);
  assert.ok(update, "a função precisa de um UPDATE em estoque");
  const set = update[0].match(/SET([\s\S]*?)WHERE/);
  assert.ok(set);
  assert.match(set[1], /disponivel = disponivel - p_quantidade/);
  assert.doesNotMatch(set[1], /reservado/);
  assert.match(update[0], /disponivel >= p_quantidade/);

  const iAuth = fn.indexOf("'nao_autorizado'");
  const iLock = fn.indexOf("FOR UPDATE");
  const iNeg = fn.indexOf("'ficaria_negativo'");
  const iUpdate = fn.indexOf("disponivel - p_quantidade");
  assert.ok(iAuth > 0 && iAuth < iLock, "não admin sai antes de travar a linha");
  assert.ok(iNeg > iLock && iNeg < iUpdate, "saldo insuficiente recusa antes de baixar");
  assert.match(fn, /linha\.disponivel < p_quantidade/);
  assert.match(fn, /foveo\.estoque_tipo', 'saida'/);
  assert.doesNotMatch(fn, /INSERT INTO/i);
  assert.doesNotMatch(fn, /reservado\s*=/);
});

test("admin_registrar_saida só roda para admin e não vira pedido", async () => {
  const { sql, fn, semComentario } = await sqlDaSaida();
  assert.match(fn, /SECURITY DEFINER/);
  assert.match(fn, /SET search_path = pg_catalog/);
  assert.match(fn, /public\.is_admin\(\)/);
  assert.match(fn, /'nao_autorizado'/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_registrar_saida\(text, integer, text, text, text\) FROM PUBLIC, anon/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.admin_registrar_saida\(text, integer, text, text, text\) TO authenticated/);
  assert.doesNotMatch(semComentario, /GRANT[^;]*TO anon/i);
  assert.doesNotMatch(semComentario, /GRANT INSERT[^;]*estoque/i);
  assert.doesNotMatch(semComentario, /GRANT UPDATE[^;]*estoque/i);
  assert.doesNotMatch(sql, /INSERT INTO public\.pedidos/i);
  assert.doesNotMatch(fn, /total_centavos|faturamento|admin_registrar_venda_manual/);
  assert.match(sql, /'presente'::text/);
  assert.match(sql, /'amostra'::text/);
  assert.match(sql, /'perda'::text/);
  assert.match(sql, /'uso_proprio'::text/);
  assert.match(sql, /'saida'::text/);
  assert.match(sql, /tipo NOT IN \('producao', 'ajuste', 'venda', 'devolucao', 'reserva', 'liberacao', 'saida'\)/);
  assert.match(sql, /foveo\.estoque_motivo/);
  assert.match(sql, /foveo\.estoque_para/);
  assert.match(sql, /p_tipo NOT IN \('venda', 'ajuste', 'producao', 'saida'\)/);
  assert.match(sql, /char_length\(destinatario\) BETWEEN 1 AND 80/);
  assert.match(sql, /estoque_movimentos_observacao_check|char_length\(obs\) > 400/);
});

test("rótulos de saída não contam como venda", () => {
  assert.equal(rotuloMovimento("saida", "presente"), "Saída · Presente");
  assert.equal(rotuloMovimento("saida", "amostra"), "Saída · Amostra ou divulgação");
  assert.equal(rotuloMovimento("saida", "perda"), "Saída · Perda ou defeito");
  assert.equal(rotuloMovimento("saida", "uso_proprio"), "Saída · Uso próprio");
  assert.equal(rotuloMovimento("venda"), "Venda");
  assert.equal(rotuloMovimento("ajuste"), "Ajuste manual");
  assert.equal(rotuloMovimento("producao"), "Entrada de produção");
  assert.equal(rotuloMovimento("devolucao"), "Devolução");
  assert.notEqual(rotuloMovimento("saida", "presente"), rotuloMovimento("venda"));
  const nota = textoParaQuem({ destinatario: "Ana", observacao: "visita", cliente_cpf: "12345678909" });
  assert.equal(nota, "Para Ana · visita");
  assert.doesNotMatch(nota, /123/);
});
