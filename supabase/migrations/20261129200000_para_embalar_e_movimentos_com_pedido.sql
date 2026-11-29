-- Para embalar + pedido_id nos movimentos de estoque
--
-- NÃO aplicar em produção sem revisar. Rodar no SQL editor do projeto
-- foveo-loja, depois de 20261127120000_liberar_reserva_ao_expirar.sql.
-- Não use `supabase db push`.
--
-- O que muda:
--   * pedidos.embalado_em: quando o ateliê marcou o pedido como embalado.
--     O status do pedido NÃO muda (pago → etiqueta_gerada → enviado e
--     pago → pronto_retirada → retirado seguem iguais), então etiqueta,
--     webhook do Melhor Envio, e-mails e rastreio não são afetados.
--   * pedido_status_historico.evento: texto livre curto, hoje só
--     'embalado'. A linha repete o status atual do pedido, e
--     linhaDoTempo (rastreio público) já ignora status repetido em
--     sequência, então a cliente não vê passo novo.
--   * public.admin_marcar_embalado(uuid): grava embalado_em e uma linha no
--     histórico. Só vale para pedido pago ou com etiqueta gerada.
--   * public.admin_desfazer_embalado(uuid): limpa embalado_em e grava
--     evento 'desembalado'. Não muda status nem manda e-mail.
--   * Nenhum pedido existente é marcado como embalado: todos os pagos ou
--     com etiqueta gerada aparecem em Para embalar.
--   * private.marcar_pedido_estoque(uuid): avisa o gatilho de estoque de
--     qual pedido vem o UPDATE (foveo.estoque_pedido). O gatilho
--     registrar_movimento_estoque já lia essa variável, mas só o painel
--     (produção e ajuste) a preenchia. Reserva, venda, liberação e
--     devolução do checkout gravavam pedido_id NULL.
--   * reservar_pedido, aplicar_retorno_mp, liberar_pedido,
--     expirar_reservas e restaurar_estoque_pedido são recriadas com o
--     corpo idêntico ao vigente mais a chamada acima antes de cada
--     UPDATE em estoque. expirar_reservas baixa o reservado agregado por
--     produto; o pedido só é gravado quando um único pedido expirou
--     aquele produto na rodada.
--   * backfill dos movimentos antigos com pedido_id NULL.

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS embalado_em timestamptz;

COMMENT ON COLUMN public.pedidos.embalado_em IS
  'Quando o ateliê marcou o pedido como embalado. Não muda o status. Pedido pago ou com etiqueta gerada e embalado_em nulo aparece em Para embalar.';

CREATE INDEX IF NOT EXISTS pedidos_para_embalar_idx
  ON public.pedidos (pago_em)
  WHERE embalado_em IS NULL
    AND status IN ('pago', 'etiqueta_gerada');

ALTER TABLE public.pedido_status_historico
  ADD COLUMN IF NOT EXISTS evento text;

ALTER TABLE public.pedido_status_historico
  DROP CONSTRAINT IF EXISTS pedido_status_historico_evento_check;

ALTER TABLE public.pedido_status_historico
  ADD CONSTRAINT pedido_status_historico_evento_check
  CHECK (evento IS NULL OR evento IN ('embalado', 'desembalado'));

COMMENT ON COLUMN public.pedido_status_historico.evento IS
  'Evento que não troca o status: embalado ou desembalado. Nulo nas mudanças de status.';

-- ── admin: marcar embalado ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_marcar_embalado(p_pedido_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
  embalou timestamptz;
BEGIN
  IF NOT (SELECT public.is_admin()) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;

  SELECT *
  INTO ped
  FROM public.pedidos
  WHERE id = p_pedido_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  IF ped.embalado_em IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'ja', true,
      'embalado_em', ped.embalado_em
    );
  END IF;

  IF ped.status NOT IN ('pago', 'etiqueta_gerada') THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_embalavel', 'status', ped.status);
  END IF;

  UPDATE public.pedidos
  SET embalado_em = pg_catalog.now()
  WHERE id = ped.id
  RETURNING embalado_em INTO embalou;

  INSERT INTO public.pedido_status_historico (pedido_id, status, origem, evento)
  VALUES (ped.id, ped.status, 'admin', 'embalado');

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'embalado_em', embalou
  );
END;
$fn$;

COMMENT ON FUNCTION public.admin_marcar_embalado(uuid) IS
  'Marca o pedido como embalado sem mudar o status e registra no histórico. Exige is_admin(). Só pago ou etiqueta_gerada.';

REVOKE ALL ON FUNCTION public.admin_marcar_embalado(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_marcar_embalado(uuid) TO authenticated;

-- ── admin: desfazer embalado ───────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_desfazer_embalado(p_pedido_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
BEGIN
  IF NOT (SELECT public.is_admin()) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;

  SELECT *
  INTO ped
  FROM public.pedidos
  WHERE id = p_pedido_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  IF ped.embalado_em IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', true, 'ja', true);
  END IF;

  UPDATE public.pedidos
  SET embalado_em = NULL
  WHERE id = ped.id;

  INSERT INTO public.pedido_status_historico (pedido_id, status, origem, evento)
  VALUES (ped.id, ped.status, 'admin', 'desembalado');

  RETURN pg_catalog.jsonb_build_object('ok', true);
END;
$fn$;

COMMENT ON FUNCTION public.admin_desfazer_embalado(uuid) IS
  'Limpa embalado_em e registra desembalado no histórico, sem mudar o status. Exige is_admin(). Idempotente.';

REVOKE ALL ON FUNCTION public.admin_desfazer_embalado(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_desfazer_embalado(uuid) TO authenticated;

-- ── estoque: de qual pedido vem o movimento ────────────────────────────

CREATE OR REPLACE FUNCTION private.marcar_pedido_estoque(p_pedido uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
BEGIN
  PERFORM pg_catalog.set_config('foveo.estoque_pedido', COALESCE(p_pedido::text, ''), true);
  PERFORM pg_catalog.set_config('foveo.estoque_tipo', '', true);
  PERFORM pg_catalog.set_config('foveo.estoque_obs', '', true);
END;
$fn$;

COMMENT ON FUNCTION private.marcar_pedido_estoque(uuid) IS
  'Define, só na transação, o pedido que o gatilho registrar_movimento_estoque grava em estoque_movimentos.pedido_id. Limpa tipo e observação herdados.';

REVOKE ALL ON FUNCTION private.marcar_pedido_estoque(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.marcar_pedido_estoque(uuid) TO service_role;

-- ── funções do checkout, com pedido_id no movimento ────────────────────
-- Corpos copiados das versões vigentes (checkout_mercado_pago,
-- admin_pedidos_etapa2 e liberar_reserva_ao_expirar). A única diferença é
-- a chamada a private.marcar_pedido_estoque antes de cada UPDATE em
-- public.estoque. CREATE OR REPLACE mantém os GRANT e REVOKE existentes.

CREATE OR REPLACE FUNCTION private.reservar_pedido(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  chave text;
  nome text;
  email text;
  telefone text;
  entrega text;
  frete_id text;
  frete_centavos integer;
  frete jsonb;
  endereco jsonb;
  bruto jsonb;
  itens_norm jsonb;
  endereco_norm jsonb;
  frete_norm jsonb;
  existente public.pedidos%ROWTYPE;
  linha jsonb;
  pid text;
  qtd integer;
  qtd_total integer := 0;
  subtotal integer := 0;
  combo integer;
  desconto integer;
  total integer;
  prod_nome text;
  prod_preco integer;
  prod_ativo boolean;
  disp integer;
  resv integer;
  novo uuid;
  itens_gravar jsonb := '[]'::jsonb;
BEGIN
  PERFORM private.expirar_reservas();

  IF payload IS NULL OR pg_catalog.jsonb_typeof(payload) <> 'object' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  chave := payload->>'idempotency_key';
  IF chave IS NULL
     OR chave !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  nome := pg_catalog.btrim(COALESCE(payload->>'cliente_nome', ''));
  email := lower(pg_catalog.btrim(COALESCE(payload->>'cliente_email', '')));
  telefone := COALESCE(payload->>'cliente_telefone', '');
  entrega := payload->>'entrega_tipo';
  frete := payload->'frete';
  endereco := NULLIF(payload->'endereco', 'null'::jsonb);
  bruto := payload->'itens';

  IF char_length(nome) < 2 OR char_length(nome) > 120 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;
  IF email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' OR char_length(email) > 120 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;
  IF telefone !~ '^[0-9]{10,13}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;
  IF entrega NOT IN ('envio', 'retirada') THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;
  IF frete IS NULL OR pg_catalog.jsonb_typeof(frete) <> 'object' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;
  IF (frete->>'preco_centavos') !~ '^[0-9]+$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  frete_centavos := (frete->>'preco_centavos')::integer;
  frete_id := frete->>'id';
  IF frete_id IS NULL OR char_length(frete_id) < 1 OR char_length(frete_id) > 40 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  IF entrega = 'retirada' THEN
    IF frete_id <> 'retirada' OR frete_centavos <> 0 OR endereco IS NOT NULL THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    END IF;
    endereco_norm := NULL;
  ELSE
    IF frete_id = 'retirada' OR frete_centavos < 0 THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    END IF;
    IF endereco IS NULL OR pg_catalog.jsonb_typeof(endereco) <> 'object' THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    END IF;
    endereco_norm := pg_catalog.jsonb_build_object(
      'cep', endereco->>'cep',
      'logradouro', endereco->>'logradouro',
      'numero', endereco->>'numero',
      'complemento', NULLIF(endereco->>'complemento', ''),
      'bairro', endereco->>'bairro',
      'cidade', endereco->>'cidade',
      'uf', endereco->>'uf'
    );
  END IF;

  frete_norm := pg_catalog.jsonb_build_object(
    'id', frete_id,
    'transportadora', COALESCE(frete->>'transportadora', ''),
    'servico', COALESCE(frete->>'servico', ''),
    'preco_centavos', frete_centavos,
    'prazo_dias', frete->'prazo_dias'
  );

  IF bruto IS NULL OR pg_catalog.jsonb_typeof(bruto) <> 'array'
     OR pg_catalog.jsonb_array_length(bruto) < 1
     OR pg_catalog.jsonb_array_length(bruto) > 20 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  SELECT pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object('produto_id', s.produto_id, 'qtd', s.qtd)
    ORDER BY s.produto_id
  )
  INTO itens_norm
  FROM (
    SELECT elem->>'produto_id' AS produto_id, (elem->>'qtd')::integer AS qtd
    FROM pg_catalog.jsonb_array_elements(bruto) AS elem
    WHERE elem->>'produto_id' ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      AND elem->>'qtd' ~ '^[0-9]+$'
      AND (elem->>'qtd')::integer BETWEEN 1 AND 99
  ) AS s;

  IF itens_norm IS NULL
     OR pg_catalog.jsonb_array_length(itens_norm) <> pg_catalog.jsonb_array_length(bruto) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  -- O navegador já soma quantidades do mesmo id. Duplicata aqui seria reserva em dobro.
  IF (
    SELECT COUNT(*)
    FROM pg_catalog.jsonb_array_elements(itens_norm) AS elem
  ) <> (
    SELECT COUNT(DISTINCT elem->>'produto_id')
    FROM pg_catalog.jsonb_array_elements(itens_norm) AS elem
  ) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  SELECT *
  INTO existente
  FROM public.pedidos
  WHERE idempotency_key = chave
  FOR UPDATE;

  IF FOUND THEN
    IF existente.status = 'pendente'
       AND existente.cliente_nome = nome
       AND existente.cliente_email = email
       AND existente.cliente_telefone IS NOT DISTINCT FROM telefone
       AND existente.entrega_tipo = entrega
       AND existente.frete_centavos = frete_centavos
       AND existente.frete = frete_norm
       AND existente.endereco IS NOT DISTINCT FROM endereco_norm
       AND (
         SELECT pg_catalog.jsonb_agg(
           pg_catalog.jsonb_build_object('produto_id', elem->>'produto_id', 'qtd', (elem->>'qtd')::integer)
           ORDER BY elem->>'produto_id'
         )
         FROM pg_catalog.jsonb_array_elements(existente.itens) AS elem
       ) = itens_norm
    THEN
      RETURN pg_catalog.jsonb_build_object(
        'ok', true,
        'reusado', true,
        'id', existente.id,
        'total_centavos', existente.total_centavos,
        'frete_centavos', existente.frete_centavos,
        'mp_order_id', existente.mp_order_id,
        'mp_checkout_url', existente.mp_checkout_url,
        'itens', existente.itens
      );
    END IF;
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'idempotencia');
  END IF;

  FOR linha IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(itens_norm) AS t(value)
  LOOP
    pid := linha->>'produto_id';
    qtd := (linha->>'qtd')::integer;
    qtd_total := qtd_total + qtd;

    SELECT p.nome, p.preco_unitario_centavos, p.ativo
    INTO prod_nome, prod_preco, prod_ativo
    FROM public.produtos AS p
    WHERE p.id = pid;

    IF NOT FOUND OR prod_ativo IS NOT TRUE THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    END IF;

    PERFORM 1
    FROM public.estoque
    WHERE produto_id = pid
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'estoque');
    END IF;

    subtotal := subtotal + qtd * prod_preco;
    itens_gravar := itens_gravar || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'produto_id', pid,
        'nome', prod_nome,
        'qtd', qtd,
        'preco_unitario_centavos', prod_preco
      )
    );
  END LOOP;

  IF qtd_total < 1 OR qtd_total > 99 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  -- Confere de novo, já com as linhas de estoque travadas, na ordem do id.
  FOR linha IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(itens_norm) AS t(value)
  LOOP
    pid := linha->>'produto_id';
    qtd := (linha->>'qtd')::integer;
    SELECT e.disponivel, e.reservado
    INTO disp, resv
    FROM public.estoque AS e
    WHERE e.produto_id = pid;

    IF disp - resv < qtd THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'estoque');
    END IF;
  END LOOP;

  combo := public.calcular_preco_centavos(qtd_total);
  desconto := GREATEST(subtotal - combo, 0);
  total := combo + frete_centavos;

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
    reserva_expira_em
  ) VALUES (
    'pendente',
    nome,
    email,
    telefone,
    endereco_norm,
    entrega,
    itens_gravar,
    subtotal,
    desconto,
    frete_centavos,
    total,
    frete_norm,
    chave,
    pg_catalog.now() + interval '30 minutes'
  )
    RETURNING id INTO novo;
  EXCEPTION
    WHEN unique_violation THEN
      novo := NULL;
  END;

  IF novo IS NULL THEN
    SELECT *
    INTO existente
    FROM public.pedidos
    WHERE idempotency_key = chave;

    IF NOT FOUND
       OR existente.status <> 'pendente'
       OR existente.cliente_nome <> nome
       OR existente.cliente_email <> email
       OR existente.cliente_telefone IS DISTINCT FROM telefone
       OR existente.entrega_tipo <> entrega
       OR existente.frete_centavos <> frete_centavos
       OR existente.frete IS DISTINCT FROM frete_norm
       OR existente.endereco IS DISTINCT FROM endereco_norm
       OR (
         SELECT pg_catalog.jsonb_agg(
           pg_catalog.jsonb_build_object('produto_id', elem->>'produto_id', 'qtd', (elem->>'qtd')::integer)
           ORDER BY elem->>'produto_id'
         )
         FROM pg_catalog.jsonb_array_elements(existente.itens) AS elem
       ) IS DISTINCT FROM itens_norm
    THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'idempotencia');
    END IF;

    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'reusado', true,
      'id', existente.id,
      'total_centavos', existente.total_centavos,
      'frete_centavos', existente.frete_centavos,
      'mp_order_id', existente.mp_order_id,
      'mp_checkout_url', existente.mp_checkout_url,
      'itens', existente.itens
    );
  END IF;

  FOR linha IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(itens_norm) AS t(value)
  LOOP
    PERFORM private.marcar_pedido_estoque(novo);
    UPDATE public.estoque
    SET reservado = reservado + (linha->>'qtd')::integer
    WHERE produto_id = linha->>'produto_id';
  END LOOP;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'reusado', false,
    'id', novo,
    'total_centavos', total,
    'frete_centavos', frete_centavos,
    'mp_order_id', NULL,
    'mp_checkout_url', NULL,
    'itens', itens_gravar
  );
END;
$fn$;

CREATE OR REPLACE FUNCTION private.restaurar_estoque_pedido(ped public.pedidos)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  item jsonb;
  pid text;
  qtd integer;
BEGIN
  IF ped.estoque_restaurado_em IS NOT NULL THEN
    RETURN false;
  END IF;

  -- Já cancelado/expirado/recusado/reembolsado: a reserva (ou a baixa)
  -- já saiu. Só marca o carimbo se ainda não havia.
  IF ped.status IN ('cancelado', 'expirado', 'recusado', 'reembolsado') THEN
    UPDATE public.pedidos
    SET estoque_restaurado_em = pg_catalog.now()
    WHERE id = ped.id
      AND estoque_restaurado_em IS NULL;
    RETURN false;
  END IF;

  IF ped.status = 'pendente' THEN
    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      IF item->>'qtd' !~ '^[0-9]+$' THEN
        CONTINUE;
      END IF;
      qtd := (item->>'qtd')::integer;
      PERFORM private.marcar_pedido_estoque(ped.id);
      UPDATE public.estoque
      SET reservado = GREATEST(reservado - qtd, 0)
      WHERE produto_id = pid;
    END LOOP;
  ELSIF ped.status IN (
    'pago',
    'etiqueta_gerada',
    'enviado',
    'entregue',
    'pronto_retirada',
    'retirado'
  ) THEN
    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      IF item->>'qtd' !~ '^[0-9]+$' THEN
        CONTINUE;
      END IF;
      qtd := (item->>'qtd')::integer;
      PERFORM private.marcar_pedido_estoque(ped.id);
      UPDATE public.estoque
      SET disponivel = disponivel + qtd
      WHERE produto_id = pid;
    END LOOP;
  ELSE
    RETURN false;
  END IF;

  UPDATE public.pedidos
  SET estoque_restaurado_em = pg_catalog.now()
  WHERE id = ped.id;

  RETURN true;
END;
$fn$;

CREATE OR REPLACE FUNCTION private.expirar_reservas()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped record;
  item jsonb;
  ids uuid[] := ARRAY[]::uuid[];
  deltas jsonb := '{}'::jsonb;
  donos jsonb := '{}'::jsonb;
  pid text;
  qtd integer;
  n integer;
BEGIN
  FOR ped IN
    SELECT id, itens
    FROM public.pedidos
    WHERE status = 'pendente'
      AND reserva_expira_em IS NOT NULL
      AND reserva_expira_em <= pg_catalog.now()
    ORDER BY id
    FOR UPDATE
  LOOP
    ids := ids || ped.id;

    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
    LOOP
      pid := item->>'produto_id';
      IF pid IS NULL OR item->>'qtd' !~ '^[0-9]+$' THEN
        CONTINUE;
      END IF;
      qtd := (item->>'qtd')::integer;
      IF qtd < 1 THEN
        CONTINUE;
      END IF;
      deltas := deltas || pg_catalog.jsonb_build_object(
        pid,
        COALESCE((deltas->>pid)::integer, 0) + qtd
      );
      -- Um único pedido dono do produto: grava o pedido no movimento.
      -- Mais de um: o movimento é agregado e fica sem pedido.
      IF (donos->>pid) IS NULL THEN
        donos := donos || pg_catalog.jsonb_build_object(pid, ped.id::text);
      ELSIF donos->>pid <> ped.id::text THEN
        donos := donos || pg_catalog.jsonb_build_object(pid, '');
      END IF;
    END LOOP;
  END LOOP;

  IF pg_catalog.cardinality(ids) = 0 THEN
    RETURN 0;
  END IF;

  FOR pid IN
    SELECT k
    FROM pg_catalog.jsonb_object_keys(deltas) AS t(k)
    ORDER BY k
  LOOP
    PERFORM private.marcar_pedido_estoque(NULLIF(donos->>pid, '')::uuid);
    UPDATE public.estoque
    SET reservado = GREATEST(reservado - (deltas->>pid)::integer, 0)
    WHERE produto_id = pid;
  END LOOP;

  UPDATE public.pedidos
  SET status = 'expirado',
      estoque_restaurado_em = COALESCE(estoque_restaurado_em, pg_catalog.now())
  WHERE id = ANY (ids);

  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$fn$;

CREATE OR REPLACE FUNCTION private.liberar_pedido(p_pedido_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
  item jsonb;
  pid text;
  qtd integer;
BEGIN
  SELECT *
  INTO ped
  FROM public.pedidos
  WHERE id = p_pedido_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  IF ped.status <> 'pendente' THEN
    RETURN pg_catalog.jsonb_build_object('ok', true, 'ja_resolvido', true, 'status', ped.status);
  END IF;

  -- Order já existe no Mercado Pago: quem decide é o webhook.
  IF ped.mp_order_id IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', true, 'mantido', true);
  END IF;

  FOR item IN
    SELECT value
    FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
    ORDER BY value->>'produto_id'
  LOOP
    pid := item->>'produto_id';
    IF item->>'qtd' !~ '^[0-9]+$' THEN
      CONTINUE;
    END IF;
    qtd := (item->>'qtd')::integer;
    PERFORM private.marcar_pedido_estoque(ped.id);
    UPDATE public.estoque
    SET reservado = GREATEST(reservado - qtd, 0)
    WHERE produto_id = pid;
  END LOOP;

  UPDATE public.pedidos
  SET status = 'cancelado',
      estoque_restaurado_em = COALESCE(estoque_restaurado_em, pg_catalog.now())
  WHERE id = ped.id;

  RETURN pg_catalog.jsonb_build_object('ok', true, 'status', 'cancelado');
END;
$fn$;

CREATE OR REPLACE FUNCTION private.aplicar_retorno_mp(
  p_pedido_id uuid,
  p_mp_order_id text,
  p_mp_payment_id text,
  p_mp_status text,
  p_mp_status_detail text,
  p_total_centavos integer,
  p_acao text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
  item jsonb;
  pid text;
  qtd integer;
  falta boolean := false;
  n integer;
BEGIN
  IF p_acao NOT IN ('pago', 'recusado', 'expirado', 'cancelado', 'registrar') THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  IF p_pedido_id IS NOT NULL THEN
    SELECT *
    INTO ped
    FROM public.pedidos
    WHERE id = p_pedido_id
    FOR UPDATE;
  END IF;

  IF NOT FOUND AND p_mp_order_id IS NOT NULL THEN
    SELECT *
    INTO ped
    FROM public.pedidos
    WHERE mp_order_id = p_mp_order_id
    FOR UPDATE;
  END IF;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  IF ped.mp_order_id IS NOT NULL
     AND p_mp_order_id IS NOT NULL
     AND ped.mp_order_id <> p_mp_order_id THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'divergente');
  END IF;

  -- Notificação repetida de um pedido já pago não mexe no estoque.
  IF ped.status = 'pago' THEN
    UPDATE public.pedidos
    SET mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
        mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
        mp_status = p_mp_status,
        mp_status_detail = p_mp_status_detail
    WHERE id = ped.id;
    RETURN pg_catalog.jsonb_build_object('ok', true, 'status', 'pago', 'ja', true);
  END IF;

  IF p_acao = 'pago'
     AND p_total_centavos IS NOT NULL
     AND p_total_centavos <> ped.total_centavos THEN
    UPDATE public.pedidos
    SET mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
        mp_status = p_mp_status,
        mp_status_detail = p_mp_status_detail
    WHERE id = ped.id;
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'valor');
  END IF;

  IF p_acao = 'registrar' THEN
    UPDATE public.pedidos
    SET mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
        mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
        mp_status = p_mp_status,
        mp_status_detail = p_mp_status_detail
    WHERE id = ped.id;
    RETURN pg_catalog.jsonb_build_object('ok', true, 'status', ped.status, 'ja', ped.status = 'pago');
  END IF;

  IF p_acao = 'pago' AND ped.status = 'pendente' THEN
    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      qtd := (item->>'qtd')::integer;
      PERFORM 1
      FROM public.estoque
      WHERE produto_id = pid
        AND disponivel >= qtd
        AND reservado >= qtd
      FOR UPDATE;
      IF NOT FOUND THEN
        falta := true;
      END IF;
    END LOOP;

    IF falta THEN
      UPDATE public.pedidos
      SET mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
          mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
          mp_status = p_mp_status,
          mp_status_detail = p_mp_status_detail
      WHERE id = ped.id;
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'sem_estoque', 'status', ped.status);
    END IF;

    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      qtd := (item->>'qtd')::integer;
      PERFORM private.marcar_pedido_estoque(ped.id);
      UPDATE public.estoque
      SET disponivel = disponivel - qtd,
          reservado = reservado - qtd
      WHERE produto_id = pid
        AND disponivel >= qtd
        AND reservado >= qtd;
      GET DIAGNOSTICS n = ROW_COUNT;
      IF n <> 1 THEN
        RAISE EXCEPTION 'estoque_inconsistente' USING ERRCODE = 'P0001';
      END IF;
    END LOOP;

    UPDATE public.pedidos
    SET status = 'pago',
        pago_em = pg_catalog.now(),
        mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
        mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
        mp_status = p_mp_status,
        mp_status_detail = p_mp_status_detail
    WHERE id = ped.id;

    RETURN pg_catalog.jsonb_build_object('ok', true, 'status', 'pago');
  END IF;

  IF p_acao = 'pago' AND ped.status IN ('expirado', 'cancelado', 'recusado') THEN
    -- A reserva já foi solta. Tenta baixar o estoque físico se ainda houver.
    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      qtd := (item->>'qtd')::integer;
      PERFORM 1
      FROM public.estoque
      WHERE produto_id = pid
        AND disponivel >= qtd
      FOR UPDATE;
      IF NOT FOUND THEN
        falta := true;
      END IF;
    END LOOP;

    IF falta THEN
      UPDATE public.pedidos
      SET mp_order_id = COALESCE(mp_order_id, p_mp_order_id),
          mp_payment_id = COALESCE(mp_payment_id, p_mp_payment_id),
          mp_status = p_mp_status,
          mp_status_detail = p_mp_status_detail
      WHERE id = ped.id;
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'sem_estoque', 'status', ped.status);
    END IF;

    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      qtd := (item->>'qtd')::integer;
      PERFORM private.marcar_pedido_estoque(ped.id);
      UPDATE public.estoque
      SET disponivel = disponivel - qtd
      WHERE produto_id = pid
        AND disponivel >= qtd;
      GET DIAGNOSTICS n = ROW_COUNT;
      IF n <> 1 THEN
        RAISE EXCEPTION 'estoque_inconsistente' USING ERRCODE = 'P0001';
      END IF;
    END LOOP;

    UPDATE public.pedidos
    SET status = 'pago',
        pago_em = pg_catalog.now(),
        mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
        mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
        mp_status = p_mp_status,
        mp_status_detail = p_mp_status_detail
    WHERE id = ped.id;

    RETURN pg_catalog.jsonb_build_object('ok', true, 'status', 'pago', 'tarde', true);
  END IF;

  IF p_acao IN ('recusado', 'expirado', 'cancelado') AND ped.status = 'pendente' THEN
    FOR item IN
      SELECT value
      FROM pg_catalog.jsonb_array_elements(ped.itens) AS t(value)
      ORDER BY value->>'produto_id'
    LOOP
      pid := item->>'produto_id';
      IF item->>'qtd' !~ '^[0-9]+$' THEN
        CONTINUE;
      END IF;
      qtd := (item->>'qtd')::integer;
      PERFORM private.marcar_pedido_estoque(ped.id);
      UPDATE public.estoque
      SET reservado = GREATEST(reservado - qtd, 0)
      WHERE produto_id = pid;
    END LOOP;

    UPDATE public.pedidos
    SET status = p_acao,
        estoque_restaurado_em = COALESCE(estoque_restaurado_em, pg_catalog.now()),
        mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
        mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
        mp_status = p_mp_status,
        mp_status_detail = p_mp_status_detail
    WHERE id = ped.id;

    RETURN pg_catalog.jsonb_build_object('ok', true, 'status', p_acao);
  END IF;

  UPDATE public.pedidos
  SET mp_order_id = COALESCE(ped.mp_order_id, p_mp_order_id),
      mp_payment_id = COALESCE(ped.mp_payment_id, p_mp_payment_id),
      mp_status = p_mp_status,
      mp_status_detail = p_mp_status_detail
  WHERE id = ped.id;

  RETURN pg_catalog.jsonb_build_object('ok', true, 'status', ped.status, 'inalterado', true);
END;
$fn$;

-- ── backfill: movimentos antigos sem pedido ────────────────────────────

-- Caso conferido à mão: reserva de 27/11/2026 15:34:37 UTC e venda de
-- 16:13:22 UTC do pedido 261127001 (acolher, despertar, permanecer).
-- Só toca movimentos de reserva ou venda, sem pedido, dessa janela, de
-- produtos que estão nos itens desse pedido. Sem o pedido no banco (por
-- exemplo, ambiente local), não faz nada.
UPDATE public.estoque_movimentos AS m
SET pedido_id = 'e7c73b3f-24c3-4c9a-91e2-10f92ba1c556'::uuid
WHERE m.pedido_id IS NULL
  AND m.tipo IN ('reserva', 'venda')
  AND m.created_at >= timestamptz '2026-11-27 15:34:00+00'
  AND m.created_at < timestamptz '2026-11-27 16:15:00+00'
  AND EXISTS (
    SELECT 1
    FROM public.pedidos AS p
    WHERE p.id = 'e7c73b3f-24c3-4c9a-91e2-10f92ba1c556'::uuid
      AND p.codigo = '261127001'
      AND EXISTS (
        SELECT 1
        FROM pg_catalog.jsonb_array_elements(p.itens) AS it(value)
        WHERE it.value->>'produto_id' = m.produto_id
      )
  );

-- Genérico, só quando não há dúvida. Reserva, venda e devolução gravam
-- created_at com now() na mesma transação que carimba o pedido, então o
-- instante é idêntico:
--   reserva    = pedidos.created_at
--   venda      = pedidos.pago_em
--   liberação e devolução = pedidos.estoque_restaurado_em
-- Além do instante, o produto precisa estar nos itens e a quantidade do
-- movimento precisa ser a do item. Movimento com mais de um pedido
-- candidato (por exemplo, expirar_reservas agregado) fica como está.
WITH candidatos AS (
  SELECT m.id AS movimento_id, p.id AS pedido_id
  FROM public.estoque_movimentos AS m
  JOIN public.pedidos AS p
    ON (m.tipo = 'reserva' AND m.created_at = p.created_at)
    OR (m.tipo = 'venda' AND m.created_at = p.pago_em)
    OR (m.tipo IN ('liberacao', 'devolucao') AND m.created_at = p.estoque_restaurado_em)
  JOIN LATERAL pg_catalog.jsonb_array_elements(p.itens) AS it(value)
    ON it.value->>'produto_id' = m.produto_id
   AND it.value->>'qtd' ~ '^[0-9]+$'
   AND (it.value->>'qtd')::integer = pg_catalog.abs(m.quantidade)
  WHERE m.pedido_id IS NULL
),
unicos AS (
  SELECT
    movimento_id,
    (pg_catalog.array_agg(DISTINCT pedido_id::text))[1]::uuid AS pedido_id
  FROM candidatos
  GROUP BY movimento_id
  HAVING pg_catalog.count(DISTINCT pedido_id) = 1
)
UPDATE public.estoque_movimentos AS m
SET pedido_id = u.pedido_id
FROM unicos AS u
WHERE m.id = u.movimento_id
  AND m.pedido_id IS NULL;
