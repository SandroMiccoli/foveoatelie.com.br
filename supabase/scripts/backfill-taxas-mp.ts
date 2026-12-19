#!/usr/bin/env -S deno run --allow-env --allow-net
// Preenche mp_taxa_centavos / mp_taxa_antecipacao_centavos / mp_liquido_centavos /
// mp_liberacao_em / forma_pagamento nos pedidos pagos do site que ainda não
// têm taxa ou antecipação. Idempotente.
//
// Uso (na máquina do Sandro, com os secrets do projeto):
//
//   export SUPABASE_URL=https://bbksditqlgdjftwowtje.supabase.co
//   export SUPABASE_SERVICE_ROLE_KEY=...
//   export MERCADO_PAGO_ACCESS_TOKEN=...
//   deno run --allow-env --allow-net supabase/scripts/backfill-taxas-mp.ts
//
// Requer as migrations 20261217200000_mp_taxas_financeiro.sql e
// 20261219120000_mp_taxa_antecipacao.sql. Não inventa taxa: só grava o que a
// API do Mercado Pago devolver.

import {
  financeiroDoPagamento,
  financeiroTemDados,
} from "../functions/_shared/pedido.ts";

const STATUS_PAGO = [
  "pago",
  "etiqueta_gerada",
  "enviado",
  "entregue",
  "pronto_retirada",
  "retirado",
];

type PedidoRow = {
  id: string;
  codigo: string | null;
  mp_order_id: string | null;
  mp_payment_id: string | null;
  mp_taxa_centavos: number | null;
  mp_taxa_antecipacao_centavos: number | null;
};

async function main() {
  const url = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
  const key = (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "").trim();
  const token = (Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN") ?? "").trim();
  if (!url || !key || !token) {
    console.error("Faltam SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou MERCADO_PAGO_ACCESS_TOKEN");
    Deno.exit(1);
  }

  const pedidos = await listarPendentesFinanceiro(url, key);
  console.log(`Pedidos site pagos sem taxa ou sem antecipação: ${pedidos.length}`);
  let ok = 0;
  let pulados = 0;
  let falhas = 0;

  for (const ped of pedidos) {
    const rotulo = ped.codigo || ped.id.slice(0, 8);
    try {
      const pagamento = await buscarPagamento(token, ped);
      if (!pagamento) {
        console.warn(`#${rotulo}: pagamento não encontrado`);
        pulados += 1;
        continue;
      }
      const fin = financeiroDoPagamento(pagamento);
      if (!financeiroTemDados(fin)) {
        console.warn(`#${rotulo}: API sem taxa/líquido`);
        pulados += 1;
        continue;
      }
      const salvo = await rpc(url, key, "salvar_financeiro_mp", {
        p_pedido_id: ped.id,
        p_mp_taxa_centavos: fin.taxaCentavos,
        p_mp_liquido_centavos: fin.liquidoCentavos,
        p_mp_liberacao_em: fin.liberacaoEm,
        p_forma_pagamento: fin.formaPagamento,
        p_mp_payment_id: ped.mp_payment_id
          || (typeof pagamento.id === "string" || typeof pagamento.id === "number"
            ? String(pagamento.id)
            : null),
        p_mp_taxa_antecipacao_centavos: fin.antecipacaoCentavos,
      });
      if (!salvo || salvo.ok !== true) {
        console.error(`#${rotulo}: RPC`, salvo);
        falhas += 1;
        continue;
      }
      console.log(
        `#${rotulo}: taxa=${fin.taxaCentavos} antecipação=${fin.antecipacaoCentavos} líquido=${fin.liquidoCentavos} forma=${fin.formaPagamento ?? "-"}`,
      );
      ok += 1;
    } catch (err) {
      console.error(`#${rotulo}:`, err instanceof Error ? err.message : err);
      falhas += 1;
    }
  }

  console.log(`Pronto. ok=${ok} pulados=${pulados} falhas=${falhas}`);
  if (falhas > 0) Deno.exit(1);
}

async function listarPendentesFinanceiro(url: string, key: string): Promise<PedidoRow[]> {
  const semTaxa = await listarPedidosFiltro(url, key, { mp_taxa_centavos: "is.null" });
  const semAntecipacao = await listarPedidosFiltro(url, key, {
    mp_taxa_antecipacao_centavos: "is.null",
  });
  const porId = new Map<string, PedidoRow>();
  for (const ped of [...semTaxa, ...semAntecipacao]) porId.set(ped.id, ped);
  return [...porId.values()];
}

async function listarPedidosFiltro(
  url: string,
  key: string,
  extra: Record<string, string>,
): Promise<PedidoRow[]> {
  const filtroStatus = STATUS_PAGO.map((s) => `"${s}"`).join(",");
  const qs = new URLSearchParams({
    select: "id,codigo,mp_order_id,mp_payment_id,mp_taxa_centavos,mp_taxa_antecipacao_centavos",
    status: `in.(${filtroStatus})`,
    teste: "eq.false",
    or: "(origem.is.null,origem.eq.site)",
    order: "pago_em.asc",
    limit: "200",
    ...extra,
  });
  const res = await fetch(`${url}/rest/v1/pedidos?${qs}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`listar pedidos HTTP ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data as PedidoRow[] : [];
}

async function buscarPagamento(
  token: string,
  ped: PedidoRow,
): Promise<Record<string, unknown> | null> {
  if (ped.mp_payment_id) {
    const direto = await getJson(
      token,
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(ped.mp_payment_id)}`,
    );
    if (direto && financeiroTemDados(financeiroDoPagamento(direto))) return direto;
  }

  const busca = await getJson(
    token,
    "https://api.mercadopago.com/v1/payments/search"
      + `?external_reference=${encodeURIComponent(ped.id)}`
      + "&sort=date_created&criteria=desc",
  );
  const results = busca && Array.isArray(busca.results) ? busca.results : [];
  for (const item of results) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const st = String(row.status ?? "").toLowerCase();
    if (st !== "approved" && st !== "accredited") continue;
    if (financeiroTemDados(financeiroDoPagamento(row))) return row;
  }

  if (ped.mp_order_id) {
    const order = await getJson(
      token,
      `https://api.mercadopago.com/v1/orders/${encodeURIComponent(ped.mp_order_id)}`,
    );
    if (!order) return null;
    const tx = order.transactions;
    if (!tx || typeof tx !== "object") return null;
    const payments = (tx as { payments?: unknown }).payments;
    if (!Array.isArray(payments)) return null;
    for (const item of payments) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      if (financeiroTemDados(financeiroDoPagamento(row))) return row;
      const id = row.id;
      if (typeof id === "string" || typeof id === "number") {
        const nested = await getJson(
          token,
          `https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(id))}`,
        );
        if (nested && financeiroTemDados(financeiroDoPagamento(nested))) return nested;
      }
    }
  }
  return null;
}

async function getJson(token: string, url: string): Promise<Record<string, unknown> | null> {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    console.warn("GET", url, res.status);
    return null;
  }
  try {
    const data = await res.json();
    return data && typeof data === "object" ? data as Record<string, unknown> : null;
  } catch (_err) {
    return null;
  }
}

async function rpc(
  url: string,
  key: string,
  nome: string,
  corpo: Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  const res = await fetch(`${url}/rest/v1/rpc/${nome}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(corpo),
  });
  if (!res.ok) {
    console.error("rpc", nome, res.status, await res.text());
    return null;
  }
  try {
    const data = await res.json();
    return data && typeof data === "object" ? data as Record<string, unknown> : {};
  } catch (_err) {
    return {};
  }
}

if (import.meta.main) {
  await main();
}
