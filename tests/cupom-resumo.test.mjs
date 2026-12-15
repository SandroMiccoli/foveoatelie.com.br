import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

test("sacola mostra cupom no mesmo estilo do desconto combo", async () => {
  const html = await readFile(join(raiz, "index.html"), "utf8");
  const combo = html.match(
    /<div class="cart-totals-row cart-totals-row--discount" id="cart-discount-row"[^>]*>[\s\S]*?<\/div>/,
  );
  const cupom = html.match(
    /<div class="cart-totals-row cart-totals-row--discount" id="cart-cupom-discount-row"[^>]*>[\s\S]*?<\/div>/,
  );
  assert.ok(combo, "linha de desconto combo");
  assert.ok(cupom, "linha de cupom");
  assert.match(combo[0], /Desconto combo/);
  assert.match(cupom[0], /id="cart-cupom-discount-label">Cupom/);
  assert.match(cupom[0], /id="cart-cupom-discount"/);
  assert.doesNotMatch(html, /cart-cupom-split/);

  const ordem = html.indexOf("cart-discount-row");
  const ordemCupom = html.indexOf("cart-cupom-discount-row");
  const ordemFrete = html.indexOf("cart-freight-row");
  assert.ok(ordem > 0 && ordemCupom > ordem && ordemFrete > ordemCupom);
});

test("cart.js usa o desconto devolvido por validar-cupom na linha e no total", async () => {
  const js = await readFile(join(raiz, "assets/js/cart.js"), "utf8");
  assert.match(js, /function descontoCupomServidor/);
  assert.match(js, /cupomAplicado\.desconto_centavos/);
  assert.match(js, /"Cupom " \+ cupomAplicado\.codigo/);
  assert.match(js, /dom\.cupomDiscount\.textContent = "– " \+ formatarBRL\(cupomDesconto\)/);
  assert.doesNotMatch(js, /avaliarCupomLocal|avaliacaoCupomAtual|cupomSplit/);
});

test("resumo do pedido antes do pagamento tem a mesma linha de cupom", async () => {
  const js = await readFile(join(raiz, "assets/js/pedido.js"), "utf8");
  assert.match(js, /pedido-linha--desconto/);
  assert.match(js, /"Cupom " \+ dados\.cupom_codigo/);
  assert.match(js, /dados\.cupom_desconto_centavos/);
});
