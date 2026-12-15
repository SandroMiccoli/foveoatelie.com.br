// Prévia do cupom na sacola. Recalcula o combo no servidor e devolve o
// desconto só sobre as velas. Deploy: README.md das functions.

import { credenciaisSupabase } from "../_shared/frete.ts";
import { json, origemPermitida, cabecalhosCors } from "../_shared/http.ts";
import { normalizarCupomCodigo } from "../_shared/pedido.ts";

const LIMITE_CORPO = 8000;
const LIMITE_ITENS = 20;
const LIMITE_QTD = 99;
// Limite simples por IP (instância): evita força bruta de códigos.
const LIMITE_TENTATIVAS = 30;
const JANELA_MS = 60_000;
const tentativasPorIp = new Map<string, { n: number; reset: number }>();

type ItemCliente = { produto_id: string; qtd: number };

function ipDoPedido(req: Request): string {
  const encaminhado = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "";
  const primeiro = encaminhado.split(",")[0]?.trim() || "";
  return primeiro || "desconhecido";
}

function excedeuLimite(ip: string): boolean {
  const agora = Date.now();
  let entrada = tentativasPorIp.get(ip);
  if (!entrada || agora >= entrada.reset) {
    entrada = { n: 0, reset: agora + JANELA_MS };
    tentativasPorIp.set(ip, entrada);
  }
  entrada.n += 1;
  if (tentativasPorIp.size > 5000) {
    for (const [chave, valor] of tentativasPorIp) {
      if (agora >= valor.reset) tentativasPorIp.delete(chave);
    }
  }
  return entrada.n > LIMITE_TENTATIVAS;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cabecalhosCors(origin) });
  }
  if (origin && !origemPermitida(origin)) return json(origin, 403, { erro: "origem" });
  if (req.method !== "POST") return json(origin, 405, { erro: "metodo" });

  if (excedeuLimite(ipDoPedido(req))) {
    return json(origin, 429, { erro: "cupom_indisponivel" });
  }

  const cred = credenciaisSupabase();
  if (!cred) return json(origin, 503, { erro: "cupom_indisponivel" });

  let bruto = "";
  try {
    bruto = await req.text();
  } catch (_err) {
    return json(origin, 400, { erro: "pedido_invalido" });
  }
  if (bruto.length > LIMITE_CORPO) return json(origin, 400, { erro: "pedido_invalido" });

  let corpo: unknown;
  try {
    corpo = JSON.parse(bruto);
  } catch (_err) {
    return json(origin, 400, { erro: "pedido_invalido" });
  }
  if (!corpo || typeof corpo !== "object") return json(origin, 400, { erro: "pedido_invalido" });

  const dados = corpo as Record<string, unknown>;
  const codigo = normalizarCupomCodigo(dados.codigo);
  if (!codigo) return json(origin, 400, { erro: "cupom_invalido" });

  const itens = lerItens(dados.itens);
  if (!itens) return json(origin, 400, { erro: "pedido_invalido" });

  const email = typeof dados.cliente_email === "string"
    ? dados.cliente_email.trim().toLowerCase().slice(0, 120)
    : "";
  const cpf = typeof dados.cliente_cpf === "string"
    ? dados.cliente_cpf.replace(/\D/g, "").slice(0, 11)
    : "";

  const payload: Record<string, unknown> = {
    codigo,
    itens: itens.map((item) => ({ produto_id: item.produto_id, qtd: item.qtd })),
  };
  if (email) payload.cliente_email = email;
  if (/^\d{11}$/.test(cpf)) payload.cliente_cpf = cpf;

  const resultado = await rpc(cred, "validar_cupom", { payload });
  if (!resultado) return json(origin, 503, { erro: "cupom_indisponivel" });
  if (resultado.ok !== true) {
    const erro = typeof resultado.erro === "string" ? resultado.erro : "cupom_invalido";
    const status = erro === "pedido_invalido" ? 400 : 409;
    return json(origin, status, { erro });
  }

  const maxVelas = resultado.max_velas;
  return json(origin, 200, {
    codigo: typeof resultado.codigo === "string" ? resultado.codigo : codigo,
    percentual: typeof resultado.percentual === "number" ? resultado.percentual : 0,
    max_velas: typeof maxVelas === "number" && Number.isInteger(maxVelas) ? maxVelas : null,
    desconto_centavos: typeof resultado.desconto_centavos === "number" ? resultado.desconto_centavos : 0,
    produtos_centavos: typeof resultado.produtos_centavos === "number" ? resultado.produtos_centavos : 0,
    combo_centavos: typeof resultado.combo_centavos === "number" ? resultado.combo_centavos : 0,
    desconto_combo_centavos: typeof resultado.desconto_combo_centavos === "number"
      ? resultado.desconto_combo_centavos
      : 0,
  });
});

function lerItens(lista: unknown): ItemCliente[] | null {
  if (!Array.isArray(lista) || lista.length < 1 || lista.length > LIMITE_ITENS) return null;
  const mapa = new Map<string, number>();
  for (const bruto of lista) {
    if (!bruto || typeof bruto !== "object") return null;
    const item = bruto as Record<string, unknown>;
    const id = item.produto_id;
    const qtd = item.qtd;
    if (typeof id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return null;
    if (typeof qtd !== "number" || !Number.isInteger(qtd) || qtd < 1 || qtd > LIMITE_QTD) return null;
    mapa.set(id, (mapa.get(id) ?? 0) + qtd);
  }
  const itens: ItemCliente[] = [];
  let total = 0;
  for (const [produto_id, qtd] of mapa) {
    if (qtd > LIMITE_QTD) return null;
    total += qtd;
    itens.push({ produto_id, qtd });
  }
  if (total < 1 || total > LIMITE_QTD) return null;
  return itens;
}

async function rpc(
  cred: { url: string; key: string },
  nome: string,
  corpo: unknown,
): Promise<Record<string, unknown> | null> {
  let res: Response;
  try {
    res = await fetch(`${cred.url}/rest/v1/rpc/${nome}`, {
      method: "POST",
      headers: {
        apikey: cred.key,
        Authorization: `Bearer ${cred.key}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(12000),
    });
  } catch (err) {
    console.error("validar-cupom: rpc", nome, err instanceof Error ? err.message : err);
    return null;
  }
  if (!res.ok) {
    console.error("validar-cupom: rpc", nome, res.status);
    return null;
  }
  try {
    const data = await res.json();
    return data && typeof data === "object" ? data as Record<string, unknown> : null;
  } catch (_err) {
    return null;
  }
}
