# Pagamento — Mercado Pago Checkout Pro (Orders API)

A sacola deixa o WhatsApp só como contato. `criar-pedido` reserva o estoque, recota o frete e abre o checkout. `webhook-mercado-pago` marca o pedido como pago ou solta a reserva.

O checkout é `POST https://api.mercadopago.com/v1/orders` com `type: "online"` e `processing_mode: "manual"`, o modo do Checkout Pro nessa API. O header `X-Idempotency-Key` vai em toda criação. A resposta traz `checkout_url`, e o navegador redireciona para ela.

Documentação usada: [criar a order](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/create-order), [URLs de retorno](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/web-integration/configure-back-urls), [notificações](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-orders/notifications) e [webhooks](https://www.mercadopago.com.br/developers/pt/docs/your-integrations/notifications/webhooks).

O deploy fica com o Sandro. Daqui não se publica função, não se aplica migration e não se grava secret.

## Migration

Arquivos, nesta ordem, no SQL editor (só os que ainda não rodaram):

- `supabase/migrations/20261119100000_checkout_mercado_pago.sql`
- `supabase/migrations/20261119180000_pedido_codigo.sql`
- `supabase/migrations/20261119230000_admin_acesso.sql` (painel, etapa 1)
- `supabase/migrations/20261120060000_admin_pedidos_etapa2.sql` (painel, etapa 2)

O segundo acrescenta `pedidos.codigo` (`YYMMDDNNN`), preenche os pedidos que já existem e gera o próximo num gatilho. A sequência recomeça todo dia. A etapa 2 acrescenta histórico de status, CPF/notas opcionais, RPCs de cancelar/reembolsar/apagar teste e amplia os status do pedido.

As três migrations de 18/11/2026 já estão no projeto `foveo-loja` (`bbksditqlgdjftwowtje`) e não estão neste repositório. Por isso **não** use `supabase db push`: a CLI vê versões no remoto que não existem localmente e recusa. Abra o SQL editor do projeto e rode cada arquivo uma vez.

O que entra:

- colunas em `pedidos`: `mp_order_id`, `mp_status`, `mp_status_detail`, `mp_checkout_url`, `frete`, `idempotency_key`, `pago_em`
- `private.expirar_reservas()` solta reservas de pedidos `pendente` com `reserva_expira_em` vencido (30 minutos) e marca `expirado`
- `private.catalogo_rows()` passa a descontar só reserva ainda vigente, então a vitrine solta a vela mesmo antes da função de expirar rodar
- RPCs só para `service_role`: `reservar_pedido`, `registrar_order_mp`, `liberar_pedido`, `aplicar_retorno_mp`, `expirar_reservas`

`anon` continua sem leitura de `pedidos`. O preço do pedido é `calcular_preco_centavos` dentro de `reservar_pedido`. O frete que a função grava é o que `criar-pedido` acabou de cotar, não o número que o navegador mostrou.

## Secrets

Já existem: `MERCADO_PAGO_ACCESS_TOKEN` (teste), `MELHOR_ENVIO_TOKEN`, `MELHOR_ENVIO_BASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.

Falta, quando for conferir a origem do webhook:

```bash
supabase secrets set MERCADO_PAGO_WEBHOOK_SECRET=<assinatura da aplicação> --project-ref bbksditqlgdjftwowtje
```

A assinatura sai em Suas integrações → a aplicação → Webhooks → Configurar notificações → assinatura secreta. Sem esse secret a função **aceita** o POST e escreve um aviso no log. Dá para testar o fluxo, e qualquer um que conheça a URL consegue fingir um pagamento. Antes de cobrar gente de verdade, grave o secret.

Quando um pedido passa a `pago` (só nessa transição), o webhook avisa o ateliê. Sem as duas variáveis abaixo, o aviso é pulado e o pagamento segue normal.

```bash
supabase secrets set GROKBOT_PEDIDO_WEBHOOK_URL=<url https do bot> --project-ref bbksditqlgdjftwowtje
supabase secrets set GROKBOT_PEDIDO_WEBHOOK_KEY=<chave> --project-ref bbksditqlgdjftwowtje
```

O POST leva `{"evento":"pedido_pago","pedido_id":"<uuid>","codigo":"261119005"}`, com `Authorization: Bearer` e `X-Automation-Key`. O `codigo` é `YYMMDDNNN`: dia do pedido em São Paulo e a ordem dele naquele dia. Uma tentativa, 8 segundos. Falha só vai pro log, sem a chave.

## Taxas e líquido do Mercado Pago

A migration `20261217200000_mp_taxas_financeiro.sql` cria `salvar_financeiro_mp`. A migration `20261219120000_mp_taxa_antecipacao.sql` adiciona `mp_taxa_antecipacao_centavos`. O webhook e a consulta, depois de `aplicar_retorno_mp`, buscam o pagamento (`GET /v1/payments` ou search por `external_reference`) e gravam:

- `mp_taxa_centavos`: taxa total (fee_details + charges como `financed_advance_fee`, ou bruto − `net_received_amount`)
- `mp_taxa_antecipacao_centavos`: só `financed_advance_fee` (antecipação)
- `mp_liquido_centavos`: `transaction_details.net_received_amount`
- `mp_liberacao_em`: `money_release_date`
- `forma_pagamento`: tipo legível (Pix, cartão, etc.)

Ordem: **rodar as migrations no SQL editor antes** de redeployar as funções. Pedidos pagos antigos sem taxa ficam com `mp_taxa_centavos` nulo (o painel mostra líquido parcial, sem inventar taxa). Sem antecipação salva, o painel trata a taxa toda como padrão até o backfill. Para preencher:

```bash
export SUPABASE_URL=https://bbksditqlgdjftwowtje.supabase.co
export SUPABASE_SERVICE_ROLE_KEY=...
export MERCADO_PAGO_ACCESS_TOKEN=...
deno run --allow-env --allow-net supabase/scripts/backfill-taxas-mp.ts
```

`consultar-pedido` também tenta preencher taxa em pedido já pago sem `mp_taxa_centavos` (com o mesmo intervalo de 5 s).

## Deploy

Na raiz do repositório, com a CLI autenticada:

```bash
supabase functions deploy criar-pedido --project-ref bbksditqlgdjftwowtje --no-verify-jwt

supabase functions deploy webhook-mercado-pago --project-ref bbksditqlgdjftwowtje --no-verify-jwt

supabase functions deploy consultar-pedido --project-ref bbksditqlgdjftwowtje --no-verify-jwt

# Painel: reembolso. JWT do usuário logado (verify_jwt = true).
supabase functions deploy reembolsar-pedido --project-ref bbksditqlgdjftwowtje
```

Depois da migration de taxas, redeploy obrigatório de `webhook-mercado-pago` e `consultar-pedido` (compartilham `_shared/aplicar-order.ts`).

`--no-verify-jwt` está também em `supabase/config.toml` para as funções da sacola. A sacola manda a chave publishable, que não é um JWT. O Mercado Pago chama o webhook sem JWT. `reembolsar-pedido` exige JWT e confere `contato@foveoatelie.com.br`.

URLs:

- criar pedido: `https://bbksditqlgdjftwowtje.supabase.co/functions/v1/criar-pedido`
- webhook: `https://bbksditqlgdjftwowtje.supabase.co/functions/v1/webhook-mercado-pago`
- consultar pedido: `https://bbksditqlgdjftwowtje.supabase.co/functions/v1/consultar-pedido`
- reembolsar pedido: `https://bbksditqlgdjftwowtje.supabase.co/functions/v1/reembolsar-pedido`

## Webhook no painel

Em Suas integrações, na aplicação do Checkout Pro, modo Teste (e depois Produção, com outro token):

1. Webhooks → Configurar notificações.
2. URL: `https://bbksditqlgdjftwowtje.supabase.co/functions/v1/webhook-mercado-pago`
3. Evento **Order (Mercado Pago)**, tópico `order`. Não marque o tópico antigo de Pagamentos no lugar deste: o handler ignora o que não for `order`.
4. Salve e copie a assinatura para `MERCADO_PAGO_WEBHOOK_SECRET`.

A order também manda `config.online.callback_url` com essa mesma URL. No guia atual da Orders API a notificação de order se configura no painel; o `callback_url` é o campo de webhook por order no SDK atual (`config.online.callback_url`). As duas apontam para o mesmo lugar. URL configurada na criação tem prioridade sobre a do painel, segundo o guia de webhooks.

A função responde 200 em até 22 segundos. Assinatura inválida, com o secret definido, responde 401. O log dessa rejeição traz o `ts`, se veio `x-request-id`, o `data.id`, os manifestos tentados e os 8 primeiros caracteres do `v1` recebido e do calculado. A chave não entra no log.

A conferência segue o validador do SDK: manifesto `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`, HMAC-SHA256 em hex, comparado com `v1`. Se `data.id` tiver letra, tenta também a forma em minúsculas, porque o guia pede o id alfanumérico em minúsculo e o SDK atual usa o valor como chegou. O `ts` da Orders API vem em milissegundos (13 dígitos); o de pagamentos antigos vem em segundos. A janela é de 10 minutos.

## O que o comprador vê

Na sacola: nome, e-mail, WhatsApp e, se não for retirada em BH, o endereço. O CEP continua o da cotação. "Pagar com Mercado Pago" manda para o `checkout_url`.

Volta do checkout, com `auto_return: "all"`, em `/pedido/?pedido=<uuid>`. As rotas antigas (`/pedido/confirmado/`, `/pedido/recusado/`, `/pedido/pendente/`) mostram a mesma página. Ela chama `consultar-pedido`. Se o pedido ainda está `pendente` e já tem `mp_order_id`, a função busca a order no Mercado Pago com o token nosso e aplica o mesmo caminho do webhook, no máximo uma vez a cada 5 segundos por pedido. A sacola do navegador só some quando o status é `pago`.

- `pago`: "Pagamento aprovado", o primeiro nome, o resumo e a quarta-feira da postagem. O botão abre o WhatsApp da Foveō com o código do pedido (`YYMMDDNNN`, por exemplo #261119005). O link da página continua com o UUID.
- `pendente`: "Pagamento em análise", o resumo, o aviso de que Pix e cartão podem levar alguns minutos e que a página atualiza sozinha. A consulta automática dura cerca de 1 minuto. "Conferir pagamento de novo" e o WhatsApp (com o número do pedido e "pagamento em análise") continuam na tela. Cartão recusado com a order ainda aberta (`action_required` / `waiting_retry`, ou o último pagamento `rejected`/`failed`) continua `pendente` no banco, para a reserva valer, e a página mostra "Pagamento não aprovado" com "Tentar pagar de novo" enquanto `reserva_expira_em` não venceu. Pix em `waiting_payment` segue em análise. `failed`, `expired` e `canceled` soltam a reserva como antes.
- `recusado`, `expirado` ou `cancelado`: a sacola fica. Tem o link de volta pra ela e o WhatsApp.

O fechamento é segunda 23:59, no fuso de São Paulo. Pago até segunda → quarta da mesma semana; de terça 00:00 a domingo 23:59 → quarta seguinte. Domingo 22/11/2026 posta em 25/11. Segunda 23/11 posta em 25/11. Terça 24/11 posta em 02/12. A data usa `pago_em`, ou `created_at` se o pagamento ainda não tiver hora. Retirada em BH usa a mesma quarta na página do pedido (o e-mail de retirada não fala de postagem). O lote "Gerar etiquetas da quarta" no painel inclui pedidos cuja postagem é até a próxima quarta (ou a de hoje, se hoje for quarta).

Quem baixa o estoque é o webhook, depois de `GET /v1/orders/{id}`. A reserva dura 30 minutos (`expiration_time: PT30M` na order, `reserva_expira_em` no banco). Se o Mercado Pago recusar `PT30M`, o log da função mostra o código do erro; nesse caso troque a constante em `criar-pedido/index.ts` para `P1D` e saiba que o link de pagamento passa a durar mais que a reserva.

Pedido pago com a reserva já expirada e o estoque vendido de novo fica com `mp_status = processed` e `status` ainda `expirado` ou `cancelado`. Aí o estorno é manual.

## Teste de ponta a ponta

Use credenciais de **teste** (`MERCADO_PAGO_ACCESS_TOKEN` de teste, prefixo `APP_USR` da conta de teste). Cartão real não passa nesse token.

1. Aplique a migration (se ainda não rodou) e publique `criar-pedido`, `webhook-mercado-pago` e `consultar-pedido`.
2. No site de staging (`https://dev.foveoatelie.com.br`), ponha uma vela na sacola, calcule o frete ou escolha "Retirar em BH (combinar)", preencha os dados e pague.
3. Entre no checkout com a conta de **teste comprador** da aplicação (Suas integrações → Contas de teste → Comprador). O login de teste pede o código de 6 dígitos que aparece nessa mesma tela. Não use a conta vendedora para pagar.
4. Cartões de teste, CVV 123, validade 11/30. O resultado sai do nome do titular, não do número:

| Resultado | Titular | Documento |
| --- | --- | --- |
| Aprovado | `APRO` | CPF `12345678909` |
| Recusado | `OTHE` | CPF `12345678909` |
| Pendente | `CONT` | — |

Números: Mastercard `5480 8328 0103 3311`, Visa `4235 6477 2802 5682`. A lista inteira está em [cartões de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/test-cards) e o passo a passo da compra em [compra de teste](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro/integration-test/test-purchases).

5. Com `APRO`, a volta é `/pedido/`, a página mostra "Pagamento aprovado" depois que o webhook marca `pago`, e a sacola esvazia. `disponivel` e `reservado` descem. Com `OTHE`, o status fica `recusado`, a página avisa e a sacola continua. Com `CONT`, fica "Pagamento em análise" e a página pergunta de novo por até um minuto.
6. Dá para simular o webhook no painel (Simular notificação, evento de order, o `data.id` da order). Sem o secret, a função processa mesmo assim. Com o secret, a simulação do painel precisa bater a assinatura.

O preço na tela é só exibição. Um real a menos no JSON do navegador não muda o que o Mercado Pago cobra: `reservar_pedido` chama `calcular_preco_centavos` (1 = R$ 60, 2 = R$ 110, 3 = R$ 150, e o resto segue a tabela) e a cotação de frete roda de novo no servidor.

## Etapa 4 — etiqueta, status e e-mail

Duas migrations, nesta ordem, no SQL editor, cada arquivo inteiro, uma vez. Não usar `supabase db push`.

1. `supabase/migrations/20261120180000_admin_etapa4_envio.sql`
2. `supabase/migrations/20261120200000_admin_etapa4_conferencia.sql`

O painel compra a etiqueta só depois da confirmação na tela. O resumo pede a cotação atual no Melhor Envio (não gasta saldo) e compara com o saldo. A compra trava os pedidos (`admin_reservar_compra_etiqueta`), põe no carrinho, grava o id como `pendente` e só então faz o checkout se o preço do carrinho couber no saldo. Se o checkout não responder, a função pergunta o status ao Melhor Envio: pago segue para gerar; não pago só sai do carrinho se o DELETE voltar 2xx e o status continuar sem pagamento. Caso contrário fica `precisa_conferir` e o botão "Conferir etiqueta" tenta de novo. Um 404 nesse conferir não solta o pedido: só sai se o DELETE do carrinho voltar 2xx e a leitura seguinte continuar sem pagamento. Senão continua `precisa_conferir`. Não compre outra etiqueta nesse estado. O webhook não troca `comprando`, `pendente` nem `precisa_conferir` enquanto o evento não provar o pagamento. Antes de gravar "released", a função confere de novo se a etiqueta foi paga.

Remetente (origem 31030-285, Foveō Ateliê) sai de secret. Nada de endereço pessoal no código. Informe CPF **ou** CNPJ.

```bash
supabase secrets set \
  MELHOR_ENVIO_FROM_NAME="Foveō Ateliê" \
  MELHOR_ENVIO_FROM_EMAIL="contato@foveoatelie.com.br" \
  MELHOR_ENVIO_FROM_PHONE="31900000000" \
  MELHOR_ENVIO_FROM_DOCUMENT="<CPF com 11 dígitos, ou vazio se houver CNPJ>" \
  MELHOR_ENVIO_FROM_COMPANY_DOCUMENT="<CNPJ com 14 dígitos, ou vazio se houver CPF>" \
  MELHOR_ENVIO_FROM_ADDRESS="<logradouro>" \
  MELHOR_ENVIO_FROM_NUMBER="<número>" \
  MELHOR_ENVIO_FROM_COMPLEMENT="<opcional>" \
  MELHOR_ENVIO_FROM_DISTRICT="<bairro>" \
  MELHOR_ENVIO_FROM_CITY="Belo Horizonte" \
  MELHOR_ENVIO_FROM_STATE="MG" \
  MELHOR_ENVIO_FROM_POSTAL_CODE="31030285" \
  MELHOR_ENVIO_AGENCY_ID="<só Latam, Azul ou Buslog; senão não defina>" \
  MELHOR_ENVIO_APP_SECRET="<segredo do app, para o webhook>" \
  SMTP_HOST="smtp.gmail.com" \
  SMTP_PORT="465" \
  SMTP_USER="<conta Gmail que envia como o domínio>" \
  SMTP_PASS="<senha de app>" \
  --project-ref bbksditqlgdjftwowtje
```

`MELHOR_ENVIO_TOKEN` e `MELHOR_ENVIO_BASE_URL` (`https://melhorenvio.com.br`) já existem. O token tem de ser do mesmo aplicativo que recebe o webhook. `SMTP_PORT` 465 é TLS direto; 587 usa STARTTLS. O From e o Reply-To são sempre `contato@foveoatelie.com.br`, nome "Foveō Ateliê". A autenticação usa `SMTP_USER` e `SMTP_PASS`.

Deploy, na raiz, com a CLI autenticada. Não rode daqui.

```bash
supabase functions deploy etiquetas-melhor-envio --project-ref bbksditqlgdjftwowtje
supabase functions deploy notificar-cliente --project-ref bbksditqlgdjftwowtje
supabase functions deploy webhook-melhor-envio --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy rastrear-pedido --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy consultar-pedido --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy webhook-mercado-pago --project-ref bbksditqlgdjftwowtje --no-verify-jwt
```

`consultar-pedido` e `webhook-mercado-pago` precisam ir de novo: o primeiro passa a devolver o rastreio, o segundo manda o e-mail de pagamento confirmado. `verify_jwt` está em `supabase/config.toml`.

Webhook do Melhor Envio, em Integrações → Área Dev → o aplicativo → Novo Webhook:

`https://bbksditqlgdjftwowtje.supabase.co/functions/v1/webhook-melhor-envio`

A função confere `X-ME-Signature` (HMAC-SHA256 do corpo cru, com `MELHOR_ENVIO_APP_SECRET`). Sem o secret, ou com assinatura errada, responde 401. Postagem vira "Enviado". Entrega vira "Entregue". O histórico fica com origem "Melhor Envio". Retirada ("Pronto pra retirada" e "Retirado") continua manual. A térmica em lote pede um PDF só em `/api/v2/me/imprimir/pdf/{ids}`. Se o Melhor Envio recusar vários ids nesse caminho, o painel abre o PDF de folha, que a documentação garante como um arquivo.

A consulta pública conta falha no banco (`rastreio_falhas`): 5 por código e 20 por IP, numa hora. A resposta é a mesma de pedido inexistente. `anon` e `authenticated` não leem essa tabela. O SMTP corta conexão, leitura e escrita em 8 segundos. O e-mail de pagamento sai em segundo plano (`EdgeRuntime.waitUntil`), para o webhook do Mercado Pago responder logo. Se o webhook do Melhor Envio repetir, o e-mail pendente ou falho tenta de novo; o que já saiu não sai outra vez. A reserva do e-mail só é considerada abandonada depois de 15 minutos, e uma falha grava `falhou_em`.

A página pública está em `rastreio/` (HTML, CSS e JS). O script da página pós-pagamento está em `vitrine/assets/js/pedido.js`, para substituir `assets/js/pedido.js` no branch `main`. Não faça merge de `admin` em `main`: este branch não tem a vitrine. `anon` continua sem leitura de `pedidos`. A consulta passa pela função `rastrear-pedido`, com código `YYMMDDNNN` e e-mail ou CPF.

## Etapa 5 — avisos e renovação do token

Uma migration, o arquivo inteiro, uma vez, no SQL editor. Não usar `supabase db push`.

`supabase/migrations/20261120220000_admin_etapa5_avisos.sql`

Ela cria `private.melhor_envio_oauth` (RLS ligada, sem policy, sem grant para `anon`, `authenticated` nem `service_role`) e `public.avisos` (leitura só de admin autenticado). A renovação e o envio passam por funções `SECURITY DEFINER` concedidas só à `service_role`.

Secrets novos. `MELHOR_ENVIO_APP_SECRET` já existe e é o mesmo segredo do aplicativo: vale como `client_secret` do OAuth e como chave do HMAC do webhook. Não troque por outro valor.

```bash
supabase secrets set MELHOR_ENVIO_CLIENT_ID=<client id do aplicativo> --project-ref bbksditqlgdjftwowtje
supabase secrets set GROKBOT_AVISOS_WEBHOOK_URL=<url https do bot> --project-ref bbksditqlgdjftwowtje
supabase secrets set GROKBOT_AVISOS_WEBHOOK_KEY=<chave> --project-ref bbksditqlgdjftwowtje
```

`MELHOR_ENVIO_TOKEN` continua, com outro papel. É um token pessoal de longa duração, gerado em Permissões de acesso no Melhor Envio. Não é o access token do aplicativo. A loja usa o par da tabela. Este secret entra em dois casos: a tabela ainda está vazia, ou uma renovação forçada (depois de um 401) não responde. Aí a chamada tenta o pessoal uma vez, se ele for diferente do token da tabela.

Seed do par, uma vez, no SQL editor. Não grave os valores no repositório. Os três campos entram juntos: o access token atual do aplicativo, o refresh token e a validade real. Se o access saiu por volta de 2026-11-20, a validade é 2026-12-20. A manutenção das 08:30 renova quando falta menos de 7 dias, antes de um checkout precisar girar o par.

`expires_at` nulo não renova no meio de uma compra. A manutenção diária trata nulo como "renovar nesta rodada", às 08:30, para a data não ficar esquecida. O seed com a data real evita esse caminho.

```sql
INSERT INTO private.melhor_envio_oauth (access_token, refresh_token, expires_at)
VALUES (
  '<access_token atual do aplicativo>',
  '<refresh_token do aplicativo>',
  timestamptz '2026-12-20 00:00:00-03'
)
ON CONFLICT (id) DO UPDATE
SET access_token = EXCLUDED.access_token,
    refresh_token = EXCLUDED.refresh_token,
    expires_at = EXCLUDED.expires_at,
    renovando_ate = NULL,
    atualizado_em = pg_catalog.now();
```

O cron chama `manutencao-diaria` por `pg_net`. Sem estes dois secrets no vault, o agendamento não faz HTTP e a função só roda se alguém a chamar. A URL tem de ser `https`.

```sql
SELECT vault.create_secret('https://bbksditqlgdjftwowtje.supabase.co', 'foveo_supabase_url');
SELECT vault.create_secret('<service_role>', 'foveo_service_role_key');
```

O horário é `30 11 * * *` UTC, 08:30 em São Paulo. A função renova o token se faltar menos de 7 dias, ou se `expires_at` estiver nulo. Lê `GET /api/v2/me/balance` e, se o saldo estiver abaixo de R$ 15, grava o aviso do dia. Em seguida manda o que ainda não saiu.

Avisos: estoque abaixo de 3 (uma vez por cruzamento, em venda, produção ou ajuste; voltar a 3 libera a próxima), saldo abaixo de R$ 15 (uma vez por dia), problema de entrega no webhook (cancelada, não entregue, pausada, suspensa, devolução) e falha ao renovar o token (uma vez por dia). O POST ao bot usa `Authorization: Bearer` e `X-Automation-Key`, com timeout de 8 segundos, e não segura pagamento, etiqueta nem webhook. O painel lista em `/avisos`.

Deploy, na raiz, com a CLI autenticada. Não rode daqui. O bundle de cada função inclui os arquivos compartilhados que ela importa.

```bash
supabase functions deploy cotar-frete --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy criar-pedido --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy etiquetas-melhor-envio --project-ref bbksditqlgdjftwowtje
supabase functions deploy webhook-melhor-envio --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy webhook-mercado-pago --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy consultar-pedido --project-ref bbksditqlgdjftwowtje --no-verify-jwt
supabase functions deploy despachar-avisos --project-ref bbksditqlgdjftwowtje
supabase functions deploy manutencao-diaria --project-ref bbksditqlgdjftwowtje
```

`verify_jwt` está em `supabase/config.toml`. `despachar-avisos` e `manutencao-diaria` têm de ficar com `verify_jwt = true`. `papelDoJwt` só lê o papel do payload e não confere a assinatura. Quem confere é o gateway. Sem isso, qualquer um manda um JWT com `role` `service_role`. A diária só aceita esse papel. A de avisos aceita esse papel ou o admin do painel.

Arquivos de cada deploy, pelo `deno info` de cada `index.ts` (só arquivos deste repositório, sem repetir):

- `cotar-frete` (`verify_jwt` false): `cotar-frete/index.ts`, `_shared/http.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`.
- `criar-pedido` (`verify_jwt` false): `criar-pedido/index.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/http.ts`, `_shared/pedido.ts`.
- `etiquetas-melhor-envio` (`verify_jwt` true): `etiquetas-melhor-envio/index.ts`, `_shared/painel.ts`, `_shared/etiquetas.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/pedido.ts`.
- `webhook-melhor-envio` (`verify_jwt` false): `webhook-melhor-envio/index.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/etiquetas.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/pedido.ts`, `_shared/enviar-cliente.ts`, `_shared/correio.ts`, `_shared/smtp.ts`.
- `webhook-mercado-pago` (`verify_jwt` false): `webhook-mercado-pago/index.ts`, `_shared/aplicar-order.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/enviar-cliente.ts`, `_shared/correio.ts`, `_shared/etiquetas.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/pedido.ts`, `_shared/smtp.ts`.
- `consultar-pedido` (`verify_jwt` false): `consultar-pedido/index.ts`, `_shared/aplicar-order.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/enviar-cliente.ts`, `_shared/correio.ts`, `_shared/etiquetas.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/pedido.ts`, `_shared/smtp.ts`, `_shared/http.ts`.
- `despachar-avisos` (`verify_jwt` true): `despachar-avisos/index.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/painel.ts`.
- `manutencao-diaria` (`verify_jwt` true): `manutencao-diaria/index.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/etiquetas.ts`, `_shared/frete.ts`, `_shared/token-me.ts`, `_shared/pedido.ts`.

## Feedback — respostas do formulário

Uma migration, o arquivo inteiro, uma vez, no SQL editor. Não usar `supabase db push`. Não aplicar antes de ler.

`supabase/migrations/20261123210000_feedback_respostas.sql`

Ela cria `public.feedback_respostas` e libera o tipo `feedback_novo` nos avisos. `anon` não ganha GRANT. Quem responde no site chama a função `enviar-feedback`. A função valida, ignora o honeypot e grava pela RPC `enviar_feedback`, no máximo 6 vezes por IP a cada hora, com 20 segundos entre um envio e outro. O painel lê, marca `is_test` e apaga. Só `contato@foveoatelie.com.br`.

O aviso usa o webhook que já existe: `GROKBOT_AVISOS_WEBHOOK_URL` e `GROKBOT_AVISOS_WEBHOOK_KEY`. Não há secret novo. Cada resposta avisa uma vez. A frase leva as velas, a nota, o consentimento e a primeira linha de cada texto.

Ordem, com a CLI autenticada. Não rode daqui.

1. SQL editor: o arquivo da migration, inteiro.
2. Deploy da função. `verify_jwt` fica false porque a chave publishable não é um JWT. O corpo não é confiável.

```bash
supabase functions deploy enviar-feedback --project-ref bbksditqlgdjftwowtje --no-verify-jwt
```

Arquivos desse deploy: `enviar-feedback/index.ts`, `_shared/feedback.ts`, `_shared/avisos.ts`, `_shared/segundo-plano.ts`, `_shared/http.ts`.

3. Publicar o branch `admin` para a página Respostas aparecer em `/respostas`.
4. Publicar o formulário (branch do site) só depois da função estar no ar. Enquanto a função não existe, o envio responde erro em português e não perde a tela.

O CSV antigo da Netlify não está no repositório. Se for trazer os testes de 04/11, insira com `is_test = true`. Insert direto não dispara o aviso.

## Reserva ao expirar no painel

Uma migration, o arquivo inteiro, uma vez, no SQL editor. Não usar `supabase db push`.

`supabase/migrations/20261127120000_liberar_reserva_ao_expirar.sql`

Faz `admin_alterar_status_pedido` devolver estoque também em `expirado` e `recusado` (antes só em `cancelado`). `expirar_reservas`, `liberar_pedido` e o ramo de recusa/expiração de `aplicar_retorno_mp` passam a gravar `estoque_restaurado_em`.

Pedidos que o painel já marcou como expirado/recusado com a reserva presa: depois da migration, rode `supabase/scripts/corrigir_reservas_presas_expirados.sql` no SQL editor (ler antes; é idempotente).

## Para embalar e pedido nos movimentos de estoque

Uma migration, o arquivo inteiro, uma vez, no SQL editor, depois da de 27/11. Não usar `supabase db push`. Aplicar antes de publicar o painel: o painel passa a ler `pedidos.embalado_em`.

`supabase/migrations/20261129200000_para_embalar_e_movimentos_com_pedido.sql`

- `pedidos.embalado_em`, `admin_marcar_embalado(uuid)` e `admin_desfazer_embalado(uuid)` (evento `desembalado`, sem mudar status): a página Para embalar lista pedidos `pago` ou `etiqueta_gerada` sem `embalado_em`. Marcar embalado não muda o status; grava uma linha em `pedido_status_historico` com `evento = 'embalado'`.
- `reservar_pedido`, `aplicar_retorno_mp`, `liberar_pedido`, `expirar_reservas` e `restaurar_estoque_pedido` passam a gravar `pedido_id` em `estoque_movimentos` (via `private.marcar_pedido_estoque`).
- Backfill dos movimentos antigos sem pedido: o caso do pedido `261127001` e os que casam com segurança por instante, produto e quantidade.

Nenhuma Edge Function muda. Sem deploy.

## Rastreio dos Correios (Melhor Envio)

Fontes: [Webhooks](https://docs.melhorenvio.com.br/docs/webhooks),
[Listar informações de uma etiqueta](https://docs.melhorenvio.com.br/reference/listar-informacoes-de-uma-etiqueta),
[Pesquisar etiqueta](https://docs.melhorenvio.com.br/reference/pesquisar-etiqueta).

- O código vem em `tracking` (rastreio da transportadora) e `self_tracking`. Lemos `tracking` e,
  se vazio, `self_tracking`. O código é guardado como chega (trim, só `[A-Za-z0-9-]`, até 40).
- Código dos Correios: 2 letras + 9 dígitos + `BR` (`AA123456789BR`). Códigos próprios do Melhor Envio, como
  `ME220021P96BR` ou `ME262H5H7S2BR`, não têm esse formato e só recebem o link do Melhor Rastreio.
  Outras transportadoras podem trazer hífen (ex.: `LGI-ME262H5H7S2BR`).
- Segundo a doc, `tracking` pode vir `null` no `order.posted` e demorar até 1 dia útil após a postagem.
- Preenchimento tardio: `aplicar_evento_melhor_envio` mantém o rastreio já gravado quando o evento vem sem
  código e grava o código novo quando um evento seguinte (ex.: `order.delivered`) o traz. A rota
  `shipment/generate` e a conferência da etiqueta também leem o código. Se o e-mail "enviado" sair sem
  código, o pedido fica sem rastreio até o próximo evento ou até a conferência da etiqueta no painel.
- Links: Correios `https://rastreamento.correios.com.br/app/index.php?objetos=<código>` só preenche o campo
  (a página exige o captcha); o código aparece ao lado para copiar. Melhor Rastreio
  `https://www.melhorrastreio.com.br/rastreio/<código>`. Cliente: link dos Correios só se o código tem formato
  Correios; Melhor Rastreio sempre. Painel: os dois.
