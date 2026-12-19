# Foveō Ateliê — painel

O branch `admin` é o painel da loja, em admin.foveoatelie.com.br. A vitrine continua no branch `main`.

HTML, CSS e JavaScript em `admin/`. Sem build. A Netlify publica a pasta `admin`.

## Local

```bash
node scripts/servir-admin.mjs
```

Abra http://127.0.0.1:4173

## Banco

A etapa 4 acrescenta funções de etiqueta, webhook do Melhor Envio, e-mail e rastreio. O deploy continua manual: ver `supabase/functions/README.md`. Migrations novas ficam em `supabase/migrations/` e rodam no SQL editor do projeto foveo-loja. Não usar `supabase db push`.

A migration `20261205120000_admin_venda_manual.sql` cria `pedidos.origem` e a RPC `admin_registrar_venda_manual`. Rodar no SQL editor **antes** de publicar o painel com o botão “Registrar venda manual”. A venda entra já paga, baixa o estoque uma vez (mesmo gatilho das baixas do site), conta no Início pelo `pago_em`, e não dispara Mercado Pago, etiqueta do Melhor Envio nem e-mail ao cliente. Cancelar usa o status `cancelado` que já devolve o estoque.

A migration `20261207153000_admin_saida_estoque.sql` cria o tipo `saida` e a RPC `admin_registrar_saida`. Rodar no SQL editor **antes** de publicar o painel com “Registrar saída” e a página Movimentos. A saída baixa só o disponível (presente, amostra, perda ou uso do ateliê), não cria pedido e não entra no faturamento. O reservado não muda.

A migration `20261217200000_mp_taxas_financeiro.sql` cria `salvar_financeiro_mp` (taxa e líquido do Mercado Pago, inclusive antecipação `financed_advance_fee`). A migration `20261219120000_mp_taxa_antecipacao.sql` separa `mp_taxa_antecipacao_centavos`. Rodar as duas no SQL editor **antes** do redeploy de `webhook-mercado-pago` e `consultar-pedido`. Pedidos pagos antigos sem taxa ou sem antecipação: `deno run --allow-env --allow-net supabase/scripts/backfill-taxas-mp.ts` (ver `supabase/functions/README.md`). O Início do painel mostra faturamento bruto e líquido, taxa efetiva e Pix vs. Cartão.

A página pública de rastreio está em `rastreio/` e o script do pedido pago em `vitrine/assets/js/pedido.js`. Os dois são para copiar no branch `main`. Não misture `admin` em `main`: este branch não tem a vitrine.
