-- Venda manual pelo painel
--
-- NÃO aplicar em produção sem revisar. Rodar no SQL editor do projeto
-- foveo-loja, depois de 20261204200000_rastreio_aceita_hifen.sql (e das
-- migrations anteriores, em especial 20261129200000_para_embalar_e_movimentos_com_pedido.sql,
-- que cria private.marcar_pedido_estoque). Não use `supabase db push`.
-- Aplicar antes de publicar o painel: o painel passa a ler pedidos.origem.
--
-- O que muda:
--   * pedidos.origem: 'site' (padrão, todo pedido que já existe) ou
--     'manual' (venda combinada fora do site: Pix direto, dinheiro etc.).
--   * public.admin_registrar_venda_manual(...): cria o pedido já pago, com
--     os itens no mesmo formato do checkout, e baixa o estoque uma vez.
--     Exige is_admin(). Idempotente pela idempotency_key do pedido.
--
-- Estoque. Pedido pago do site reserva (reservado + n) e o webhook troca a
-- reserva por baixa (disponivel - n, reservado - n). Venda manual não
-- reserva: baixa direto o disponivel, só se disponivel >= n (a constraint
-- estoque_disponivel_nao_negativo continua valendo). O UPDATE passa pelo
-- gatilho estoque_registra_movimento, que grava o movimento como venda,
-- com o pedido ligado por private.marcar_pedido_estoque, e dispara o aviso
-- de estoque baixo, como qualquer baixa. Cancelar a venda manual usa o
-- caminho que já existe (admin_alterar_status_pedido -> restaurar_estoque_pedido):
-- devolve o disponivel uma vez e grava estoque_restaurado_em.
--
-- O que uma venda manual não dispara:
--   * Mercado Pago: não há mp_order_id nem mp_payment_id. O webhook e a
--     consulta só agem sobre pedido que já tem order.
--   * Melhor Envio: não há endereço nem serviço de frete (frete.id não é
--     numérico), então classificarPedido nunca devolve "comprar".
--   * E-mail ao cliente: os quatro eventos de pedido_emails já nascem como
--     enviados. reservar_email_cliente responde "já saiu" para todos, e o
--     webhook do Melhor Envio e a notificar-cliente não mandam nada.
--
-- O que não muda:
--   * reservar_pedido, aplicar_retorno_mp, expirar_reservas, liberar_pedido,
--     restaurar_estoque_pedido, admin_ajuste_estoque e o gatilho de estoque.
--   * anon sem GRANT. pedidos continua sem INSERT direto para authenticated.

-- ── origem do pedido ───────────────────────────────────────────────────

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'site';

ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_origem_check;

ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_origem_check
  CHECK (origem = ANY (ARRAY['site'::text, 'manual'::text]));

COMMENT ON COLUMN public.pedidos.origem IS
  'site: pedido criado pelo checkout. manual: venda registrada no painel, já paga, sem Mercado Pago, etiqueta nem e-mail.';

-- ── admin: registrar venda manual ──────────────────────────────────────
-- p_itens: [{"produto_id": "acolher", "qtd": 2}, ...] (mesmos ids da loja).
-- p_total_centavos: o que a cliente pagou. Nulo usa calcular_preco_centavos
--   (1 = R$ 60, 2 = R$ 110, 3 = R$ 150, a cada 3 soma R$ 150 + o resto).
--   Abaixo do subtotal vira desconto_centavos; acima vira frete_centavos.
-- p_forma_pagamento: Pix direto | Dinheiro | Cartão maquininha | Outro.
-- p_entrega: combinada | retirada | envio. combinada e retirada gravam
--   entrega_tipo = 'retirada' (sem endereço, sem etiqueta). envio grava
--   entrega_tipo = 'envio', sem endereço: a postagem é feita fora do painel.
-- p_data: dia da venda em America/Sao_Paulo. Nulo é hoje (hora atual).
--   Outro dia grava meio-dia de São Paulo. Não aceita futuro nem mais de
--   366 dias atrás. O estoque baixa agora, qualquer que seja a data.
-- p_idempotency_key: uuid da tentativa. Repetir devolve o mesmo pedido sem
--   baixar o estoque de novo.

CREATE OR REPLACE FUNCTION public.admin_registrar_venda_manual(
  p_itens jsonb,
  p_cliente_nome text,
  p_total_centavos integer DEFAULT NULL,
  p_forma_pagamento text DEFAULT 'Pix direto',
  p_entrega text DEFAULT 'combinada',
  p_data date DEFAULT NULL,
  p_cliente_telefone text DEFAULT NULL,
  p_cliente_email text DEFAULT NULL,
  p_observacoes text DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  v_chave text;
  v_nome text;
  v_email text;
  v_telefone text;
  v_obs text;
  v_forma text;
  v_entrega text;
  v_entrega_tipo text;
  v_frete_id text;
  v_frete_nome text;
  v_hoje date;
  v_dia date;
  v_quando timestamptz;
  v_itens_norm jsonb;
  v_itens_gravar jsonb := '[]'::jsonb;
  v_linha jsonb;
  v_pid text;
  v_qtd integer;
  v_qtd_total integer := 0;
  v_subtotal integer := 0;
  v_total integer;
  v_desconto integer;
  v_frete integer;
  v_prod_nome text;
  v_prod_preco integer;
  v_prod_ativo boolean;
  v_disp integer;
  v_resv integer;
  v_aviso text := NULL;
  v_existente public.pedidos%ROWTYPE;
  v_novo uuid;
  v_codigo text;
BEGIN
  IF NOT (SELECT public.is_admin()) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;

  v_chave := NULLIF(pg_catalog.btrim(COALESCE(p_idempotency_key, '')), '');
  IF v_chave IS NULL
     OR v_chave !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'chave_invalida');
  END IF;

  -- Repetição da mesma tentativa: devolve o pedido, sem tocar no estoque.
  SELECT *
  INTO v_existente
  FROM public.pedidos
  WHERE idempotency_key = v_chave;

  IF FOUND THEN
    IF v_existente.origem <> 'manual' THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'chave_invalida');
    END IF;
    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'ja', true,
      'id', v_existente.id,
      'codigo', v_existente.codigo,
      'total_centavos', v_existente.total_centavos,
      'status', v_existente.status
    );
  END IF;

  v_nome := pg_catalog.btrim(COALESCE(p_cliente_nome, ''));
  IF char_length(v_nome) < 2 OR char_length(v_nome) > 120 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nome_invalido');
  END IF;

  v_email := lower(pg_catalog.btrim(COALESCE(p_cliente_email, '')));
  IF v_email <> '' AND (
    v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    OR char_length(v_email) > 120
  ) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'email_invalido');
  END IF;

  v_telefone := pg_catalog.regexp_replace(COALESCE(p_cliente_telefone, ''), '[^0-9]', '', 'g');
  IF v_telefone = '' THEN
    v_telefone := NULL;
  ELSIF v_telefone !~ '^[0-9]{10,13}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'telefone_invalido');
  END IF;

  v_obs := NULLIF(pg_catalog.btrim(COALESCE(p_observacoes, '')), '');
  IF v_obs IS NOT NULL AND char_length(v_obs) > 4000 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'notas_longas');
  END IF;

  v_forma := pg_catalog.btrim(COALESCE(p_forma_pagamento, ''));
  IF v_forma NOT IN ('Pix direto', 'Dinheiro', 'Cartão maquininha', 'Outro') THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'forma_invalida');
  END IF;

  v_entrega := COALESCE(p_entrega, '');
  IF v_entrega = 'combinada' THEN
    v_entrega_tipo := 'retirada';
    v_frete_id := 'combinada';
    v_frete_nome := 'Entrega combinada';
  ELSIF v_entrega = 'retirada' THEN
    v_entrega_tipo := 'retirada';
    v_frete_id := 'retirada';
    v_frete_nome := 'Retirada';
  ELSIF v_entrega = 'envio' THEN
    v_entrega_tipo := 'envio';
    v_frete_id := 'manual';
    v_frete_nome := 'Envio combinado fora do site';
  ELSE
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'entrega_invalida');
  END IF;

  v_hoje := (pg_catalog.now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_dia := COALESCE(p_data, v_hoje);
  IF v_dia > v_hoje THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'data_futura');
  END IF;
  IF v_dia < v_hoje - 366 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'data_antiga');
  END IF;
  IF v_dia = v_hoje THEN
    v_quando := pg_catalog.now();
  ELSE
    v_quando := (v_dia::timestamp + interval '12 hours') AT TIME ZONE 'America/Sao_Paulo';
  END IF;

  IF p_itens IS NULL OR pg_catalog.jsonb_typeof(p_itens) <> 'array'
     OR pg_catalog.jsonb_array_length(p_itens) < 1
     OR pg_catalog.jsonb_array_length(p_itens) > 20 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'itens_invalidos');
  END IF;

  SELECT pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object('produto_id', s.produto_id, 'qtd', s.qtd)
    ORDER BY s.produto_id
  )
  INTO v_itens_norm
  FROM (
    SELECT elem->>'produto_id' AS produto_id, (elem->>'qtd')::integer AS qtd
    FROM pg_catalog.jsonb_array_elements(p_itens) AS elem
    WHERE elem->>'produto_id' ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      AND elem->>'qtd' ~ '^[0-9]{1,2}$'
      AND (elem->>'qtd')::integer BETWEEN 1 AND 99
  ) AS s;

  IF v_itens_norm IS NULL
     OR pg_catalog.jsonb_array_length(v_itens_norm) <> pg_catalog.jsonb_array_length(p_itens) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'itens_invalidos');
  END IF;

  IF (
    SELECT COUNT(*)
    FROM pg_catalog.jsonb_array_elements(v_itens_norm) AS elem
  ) <> (
    SELECT COUNT(DISTINCT elem->>'produto_id')
    FROM pg_catalog.jsonb_array_elements(v_itens_norm) AS elem
  ) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'itens_invalidos');
  END IF;

  -- Solta reservas vencidas antes de conferir o estoque, como o checkout faz.
  PERFORM private.expirar_reservas();

  -- Trava as linhas de estoque na ordem do id e confere o disponível.
  FOR v_linha IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(v_itens_norm) AS t(value)
    ORDER BY value->>'produto_id'
  LOOP
    v_pid := v_linha->>'produto_id';
    v_qtd := (v_linha->>'qtd')::integer;
    v_qtd_total := v_qtd_total + v_qtd;

    SELECT p.nome, p.preco_unitario_centavos, p.ativo
    INTO v_prod_nome, v_prod_preco, v_prod_ativo
    FROM public.produtos AS p
    WHERE p.id = v_pid;

    IF NOT FOUND OR v_prod_ativo IS NOT TRUE THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'produto_invalido');
    END IF;

    SELECT e.disponivel
    INTO v_disp
    FROM public.estoque AS e
    WHERE e.produto_id = v_pid
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'produto_ausente');
    END IF;

    IF v_disp < v_qtd THEN
      RETURN pg_catalog.jsonb_build_object(
        'ok', false,
        'erro', 'estoque',
        'produto_id', v_pid,
        'produto_nome', v_prod_nome,
        'disponivel', v_disp
      );
    END IF;

    v_subtotal := v_subtotal + v_qtd * v_prod_preco;
    v_itens_gravar := v_itens_gravar || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'produto_id', v_pid,
        'nome', v_prod_nome,
        'qtd', v_qtd,
        'preco_unitario_centavos', v_prod_preco
      )
    );
  END LOOP;

  IF v_qtd_total < 1 OR v_qtd_total > 99 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'itens_invalidos');
  END IF;

  IF p_total_centavos IS NULL THEN
    v_total := public.calcular_preco_centavos(v_qtd_total);
  ELSE
    v_total := p_total_centavos;
  END IF;
  IF v_total IS NULL OR v_total < 1 OR v_total > 10000000 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'valor_invalido');
  END IF;

  v_desconto := GREATEST(v_subtotal - v_total, 0);
  v_frete := GREATEST(v_total - v_subtotal, 0);

  BEGIN
    INSERT INTO public.pedidos (
      status,
      cliente_nome,
      cliente_email,
      cliente_telefone,
      endereco,
      entrega_tipo,
      itens,
      subtotal_centavos,
      desconto_centavos,
      frete_centavos,
      total_centavos,
      frete,
      idempotency_key,
      pago_em,
      created_at,
      forma_pagamento,
      notas_internas,
      origem
    ) VALUES (
      'pago',
      v_nome,
      v_email,
      v_telefone,
      NULL,
      v_entrega_tipo,
      v_itens_gravar,
      v_subtotal,
      v_desconto,
      v_frete,
      v_total,
      pg_catalog.jsonb_build_object(
        'id', v_frete_id,
        'transportadora', '',
        'servico', v_frete_nome,
        'preco_centavos', v_frete,
        'prazo_dias', NULL
      ),
      v_chave,
      v_quando,
      v_quando,
      v_forma,
      v_obs,
      'manual'
    )
    RETURNING id, codigo INTO v_novo, v_codigo;
  EXCEPTION
    WHEN unique_violation THEN
      -- A mesma tentativa chegou em paralelo e a outra já gravou.
      SELECT *
      INTO v_existente
      FROM public.pedidos
      WHERE idempotency_key = v_chave;

      IF FOUND AND v_existente.origem = 'manual' THEN
        RETURN pg_catalog.jsonb_build_object(
          'ok', true,
          'ja', true,
          'id', v_existente.id,
          'codigo', v_existente.codigo,
          'total_centavos', v_existente.total_centavos,
          'status', v_existente.status
        );
      END IF;
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'chave_invalida');
  END;

  -- Baixa do disponível. Sem reserva: a venda já aconteceu. O gatilho
  -- registra o movimento como venda, ligado a este pedido.
  FOR v_linha IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(v_itens_norm) AS t(value)
    ORDER BY value->>'produto_id'
  LOOP
    v_pid := v_linha->>'produto_id';
    v_qtd := (v_linha->>'qtd')::integer;

    PERFORM private.marcar_pedido_estoque(v_novo);
    PERFORM pg_catalog.set_config('foveo.estoque_obs', 'Venda manual', true);

    UPDATE public.estoque
    SET disponivel = disponivel - v_qtd,
        updated_at = pg_catalog.now()
    WHERE produto_id = v_pid
      AND disponivel >= v_qtd
    RETURNING disponivel, reservado INTO v_disp, v_resv;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'estoque_inconsistente' USING ERRCODE = 'P0001';
    END IF;

    IF v_resv > v_disp THEN
      v_aviso := 'reserva_em_risco';
    END IF;
  END LOOP;

  INSERT INTO public.pedido_status_historico (pedido_id, status, origem, created_at)
  VALUES (v_novo, 'pago', 'admin', v_quando);

  -- Nenhum e-mail automático sai para venda manual. Os eventos nascem como
  -- enviados, e reservar_email_cliente responde "já saiu" para todos.
  INSERT INTO public.pedido_emails (pedido_id, evento, enviado_em)
  VALUES
    (v_novo, 'pagamento_confirmado', pg_catalog.now()),
    (v_novo, 'enviado', pg_catalog.now()),
    (v_novo, 'entregue', pg_catalog.now()),
    (v_novo, 'pronto_retirada', pg_catalog.now())
  ON CONFLICT (pedido_id, evento) DO NOTHING;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'ja', false,
    'id', v_novo,
    'codigo', v_codigo,
    'total_centavos', v_total,
    'status', 'pago',
    'aviso', v_aviso
  );
END;
$fn$;

COMMENT ON FUNCTION public.admin_registrar_venda_manual(
  jsonb, text, integer, text, text, date, text, text, text, text
) IS
  'Registra venda feita fora do site: pedido pago, origem manual, estoque baixado uma vez. Exige is_admin(). Sem Mercado Pago, etiqueta nem e-mail.';

REVOKE ALL ON FUNCTION public.admin_registrar_venda_manual(
  jsonb, text, integer, text, text, date, text, text, text, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_registrar_venda_manual(
  jsonb, text, integer, text, text, date, text, text, text, text
) TO authenticated;

NOTIFY pgrst, 'reload schema';
