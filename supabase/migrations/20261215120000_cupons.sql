-- Cupons de desconto percentuais (produtos, nunca frete).
--
-- NÃO aplicar em produção sem revisar. Rodar o arquivo inteiro de uma vez,
-- no SQL editor do projeto foveo-loja (bbksditqlgdjftwowtje), depois das
-- migrations de checkout e do painel admin (precisa de private.marcar_pedido_estoque
-- e de public.is_admin). Não usar `supabase db push`.
--
-- O que entra:
--   * public.cupons: código único (case-insensitive), percentual 1–100,
--     max_usos opcional, max_velas opcional (N velas saem do combo),
--     usos, expira_em, um_por_cliente, ativo.
--   * pedidos.cupom_id / cupom_codigo / cupom_desconto_centavos.
--   * private.avaliar_cupom: valida e calcula o desconto sobre o valor
--     das velas (já com combo). Conta pedidos pendentes vigentes no
--     limite de usos (carrinho abandonado não consome `usos`).
--   * private.consumir_uso_cupom: incrementa `usos` com trava de corrida
--     só quando o pedido vira pago (webhook ou pedido grátis).
--   * reservar_pedido aceita cupom_codigo no payload.
--   * confirmar_pedido_gratis: total 0 (100% + retirada) sem Mercado Pago.
--   * validar_cupom: prévia na sacola (service_role).
--   * admin_criar_cupom / admin_atualizar_cupom (is_admin).

-- ── tabela ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.cupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL,
  percentual integer NOT NULL,
  max_usos integer,
  max_velas integer,
  usos integer NOT NULL DEFAULT 0,
  expira_em timestamptz,
  um_por_cliente boolean NOT NULL DEFAULT false,
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT pg_catalog.now(),
  atualizado_em timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT cupons_codigo_fmt CHECK (codigo ~ '^[A-Z0-9][A-Z0-9_-]{1,39}$'),
  CONSTRAINT cupons_percentual_check CHECK (percentual BETWEEN 1 AND 100),
  CONSTRAINT cupons_max_usos_check CHECK (max_usos IS NULL OR max_usos >= 1),
  CONSTRAINT cupons_max_velas_check CHECK (max_velas IS NULL OR max_velas BETWEEN 1 AND 99),
  CONSTRAINT cupons_usos_check CHECK (usos >= 0)
  -- usos pode passar de max_usos quando um pagamento chega depois do limite
  -- (pedido expirado pago tarde, etc.). O painel vê cupom_revisao no pedido.
);

-- Se a tabela já existia com o check antigo, remove: usos pode superar max_usos
-- após pagamento tardio (revisão no painel).
ALTER TABLE public.cupons DROP CONSTRAINT IF EXISTS cupons_usos_vs_max;

CREATE UNIQUE INDEX IF NOT EXISTS cupons_codigo_lower_key
  ON public.cupons (lower(codigo));

CREATE INDEX IF NOT EXISTS cupons_ativos_idx
  ON public.cupons (ativo, criado_em DESC);

COMMENT ON TABLE public.cupons IS
  'Cupons percentuais sobre o valor das velas (depois do combo). Frete nunca entra no desconto. usos sobe só em pedido pago.';

COMMENT ON COLUMN public.cupons.codigo IS
  'Código em maiúsculas. A unicidade é case-insensitive.';

COMMENT ON COLUMN public.cupons.percentual IS
  '1 a 100. Com max_velas nulo, aplica sobre o combo inteiro. Frete nunca entra.';

COMMENT ON COLUMN public.cupons.max_usos IS
  'Teto global de usos confirmados. Nulo = sem teto.';

COMMENT ON COLUMN public.cupons.max_velas IS
  'Até N velas saem do combo: cada uma fica unitário × (100−%). O restante usa calcular_preco_centavos só nessa quantidade. Nulo = % sobre o combo inteiro.';

COMMENT ON COLUMN public.cupons.usos IS
  'Usos confirmados (pedido pago). Carrinho abandonado não conta.';

COMMENT ON COLUMN public.cupons.um_por_cliente IS
  'Se true, o mesmo e-mail ou CPF só usa uma vez (pedido pago ou em andamento).';

ALTER TABLE public.cupons ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.cupons FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public.cupons TO authenticated;
GRANT ALL ON TABLE public.cupons TO service_role;

DROP POLICY IF EXISTS cupons_admin_leitura ON public.cupons;
CREATE POLICY cupons_admin_leitura
  ON public.cupons
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin()));

-- ── colunas no pedido ──────────────────────────────────────────────────

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS cupom_id uuid,
  ADD COLUMN IF NOT EXISTS cupom_codigo text,
  ADD COLUMN IF NOT EXISTS cupom_desconto_centavos integer NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pedidos_cupom_id_fkey'
  ) THEN
    ALTER TABLE public.pedidos
      ADD CONSTRAINT pedidos_cupom_id_fkey
      FOREIGN KEY (cupom_id) REFERENCES public.cupons(id);
  END IF;
END $$;

ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_cupom_desconto_centavos_check;
ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_cupom_desconto_centavos_check
  CHECK (cupom_desconto_centavos >= 0);

ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_cupom_codigo_fmt;
ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_cupom_codigo_fmt
  CHECK (
    cupom_codigo IS NULL
    OR cupom_codigo ~ '^[A-Z0-9][A-Z0-9_-]{1,39}$'
  );

CREATE INDEX IF NOT EXISTS pedidos_cupom_id_idx
  ON public.pedidos (cupom_id)
  WHERE cupom_id IS NOT NULL;

COMMENT ON COLUMN public.pedidos.cupom_codigo IS
  'Código aplicado no checkout, espelho do cupom no momento da reserva.';

COMMENT ON COLUMN public.pedidos.cupom_desconto_centavos IS
  'Desconto do cupom só sobre as velas. Separado de desconto_centavos (combo).';

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS cupom_revisao boolean NOT NULL DEFAULT false;

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS notas_internas text;

COMMENT ON COLUMN public.pedidos.cupom_revisao IS
  'True quando o pagamento consumiu o cupom acima do limite, com cupom inativo, ou outro caso que pede revisão no painel. O pedido mesmo assim fica pago.';

-- ── helpers ────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION private.normalizar_cupom_codigo(p_codigo text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $fn$
  SELECT NULLIF(
    upper(pg_catalog.btrim(COALESCE(p_codigo, ''))),
    ''
  );
$fn$;

REVOKE ALL ON FUNCTION private.normalizar_cupom_codigo(text) FROM PUBLIC;

-- Status que já “gastaram” o cupom para a regra um_por_cliente.
CREATE OR REPLACE FUNCTION private.cupom_status_consumiu(p_status text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog
AS $fn$
  SELECT p_status = ANY (ARRAY[
    'pago'::text,
    'etiqueta_gerada'::text,
    'enviado'::text,
    'entregue'::text,
    'pronto_retirada'::text,
    'retirado'::text,
    'reembolsado'::text
  ]);
$fn$;

REVOKE ALL ON FUNCTION private.cupom_status_consumiu(text) FROM PUBLIC;

-- Avalia o cupom. p_produtos_centavos = combo da sacola inteira.
-- p_qtd = quantidade de velas. Com max_velas, N velas saem do combo
-- (cada uma a unitário×(100−%)); o resto usa calcular_preco_centavos.
-- p_travar = true trava a linha (reservar_pedido).
DROP FUNCTION IF EXISTS private.avaliar_cupom(text, integer, text, text, boolean, uuid);

CREATE OR REPLACE FUNCTION private.avaliar_cupom(
  p_codigo text,
  p_produtos_centavos integer,
  p_qtd integer,
  p_email text,
  p_cpf text,
  p_travar boolean DEFAULT false,
  p_ignorar_pedido_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  -- Nome distinto da coluna cupons.codigo (evita "column reference codigo is ambiguous").
  codigo_norm text;
  cup public.cupons%ROWTYPE;
  email text;
  cpf text;
  ocupados integer;
  desconto integer;
  unitario integer;
  n integer;
  restantes integer;
  unitario_desc integer;
  produtos integer;
BEGIN
  codigo_norm := private.normalizar_cupom_codigo(p_codigo);
  IF codigo_norm IS NULL OR codigo_norm !~ '^[A-Z0-9][A-Z0-9_-]{1,39}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_invalido');
  END IF;

  IF p_produtos_centavos IS NULL OR p_produtos_centavos < 0 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;
  IF p_qtd IS NULL OR p_qtd < 1 OR p_qtd > 99 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  email := lower(pg_catalog.btrim(COALESCE(p_email, '')));
  cpf := NULLIF(pg_catalog.btrim(COALESCE(p_cpf, '')), '');
  IF cpf IS NOT NULL AND cpf !~ '^[0-9]{11}$' THEN
    cpf := NULL;
  END IF;

  IF p_travar THEN
    SELECT *
    INTO cup
    FROM public.cupons AS c
    WHERE lower(c.codigo) = lower(codigo_norm)
    FOR UPDATE;
  ELSE
    SELECT *
    INTO cup
    FROM public.cupons AS c
    WHERE lower(c.codigo) = lower(codigo_norm);
  END IF;

  IF NOT FOUND OR cup.ativo IS NOT TRUE THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_invalido');
  END IF;

  IF cup.expira_em IS NOT NULL AND cup.expira_em <= pg_catalog.now() THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_expirado');
  END IF;

  SELECT COUNT(*)::integer
  INTO ocupados
  FROM public.pedidos AS ped
  WHERE ped.cupom_id = cup.id
    AND (p_ignorar_pedido_id IS NULL OR ped.id <> p_ignorar_pedido_id)
    AND (
      private.cupom_status_consumiu(ped.status)
      OR (
        ped.status = 'pendente'
        AND ped.reserva_expira_em IS NOT NULL
        AND ped.reserva_expira_em > pg_catalog.now()
      )
    );

  IF cup.max_usos IS NOT NULL AND ocupados >= cup.max_usos THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_esgotado');
  END IF;

  IF cup.um_por_cliente THEN
    IF email = '' AND cpf IS NULL THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_cliente');
    END IF;
    IF EXISTS (
      SELECT 1
      FROM public.pedidos AS ped
      WHERE ped.cupom_id = cup.id
        AND (p_ignorar_pedido_id IS NULL OR ped.id <> p_ignorar_pedido_id)
        AND (
          private.cupom_status_consumiu(ped.status)
          OR (
            ped.status = 'pendente'
            AND ped.reserva_expira_em IS NOT NULL
            AND ped.reserva_expira_em > pg_catalog.now()
          )
        )
        AND (
          (email <> '' AND ped.cliente_email = email)
          OR (cpf IS NOT NULL AND ped.cliente_cpf IS NOT NULL AND ped.cliente_cpf = cpf)
        )
    ) THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_ja_usado');
    END IF;
  END IF;

  SELECT COALESCE(MAX(p.preco_unitario_centavos), 6000)
  INTO unitario
  FROM public.produtos AS p
  WHERE p.ativo;

  IF cup.max_velas IS NOT NULL THEN
    -- N velas saem do combo; cada uma paga o preço cheio com o % do cupom.
    -- O restante usa a tabela de combo só nessa quantidade.
    -- Divisão inteira: trunca a favor da loja (ex.: 33% de R$ 60 = R$ 19,80 → 1980 centavos de desconto no unitário).
    n := LEAST(cup.max_velas, p_qtd);
    restantes := p_qtd - n;
    unitario_desc := (unitario * (100 - cup.percentual)) / 100;
    IF unitario_desc < 0 THEN
      unitario_desc := 0;
    END IF;
    produtos := n * unitario_desc + public.calcular_preco_centavos(restantes);
    IF produtos < 0 THEN
      produtos := 0;
    END IF;
    IF produtos > p_produtos_centavos THEN
      produtos := p_produtos_centavos;
    END IF;
    desconto := p_produtos_centavos - produtos;
  ELSE
    -- Truncamento inteiro a favor da loja (mesmo padrão do combo percentual).
    desconto := (p_produtos_centavos * cup.percentual) / 100;
    IF desconto < 0 THEN
      desconto := 0;
    END IF;
    IF desconto > p_produtos_centavos THEN
      desconto := p_produtos_centavos;
    END IF;
    produtos := p_produtos_centavos - desconto;
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'cupom_id', cup.id,
    'codigo', cup.codigo,
    'percentual', cup.percentual,
    'max_velas', cup.max_velas,
    'desconto_centavos', desconto,
    'produtos_centavos', produtos
  );
END;
$fn$;

REVOKE ALL ON FUNCTION private.avaliar_cupom(text, integer, integer, text, text, boolean, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.avaliar_cupom(text, integer, integer, text, text, boolean, uuid) TO service_role;

-- Sempre incrementa usos no pagamento (mesmo inativo ou acima do limite).
-- Nunca bloqueia o pedido pago. Devolve revisao=true quando o painel deve olhar.
CREATE OR REPLACE FUNCTION private.consumir_uso_cupom(p_cupom_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  cup public.cupons%ROWTYPE;
  usos_depois integer;
  revisao boolean := false;
  motivo text := NULL;
BEGIN
  IF p_cupom_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', true, 'sem_cupom', true);
  END IF;

  SELECT *
  INTO cup
  FROM public.cupons AS c
  WHERE c.id = p_cupom_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'revisao', true,
      'motivo', 'cupom_ausente'
    );
  END IF;

  IF cup.ativo IS NOT TRUE THEN
    revisao := true;
    motivo := 'cupom_inativo';
  END IF;

  IF cup.max_usos IS NOT NULL AND cup.usos >= cup.max_usos THEN
    revisao := true;
    motivo := COALESCE(motivo, 'cupom_acima_limite');
  END IF;

  UPDATE public.cupons AS c
  SET usos = c.usos + 1,
      atualizado_em = pg_catalog.now()
  WHERE c.id = p_cupom_id
  RETURNING c.usos INTO usos_depois;

  IF cup.max_usos IS NOT NULL AND usos_depois > cup.max_usos THEN
    revisao := true;
    motivo := COALESCE(motivo, 'cupom_acima_limite');
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'revisao', revisao,
    'motivo', motivo,
    'usos', usos_depois,
    'max_usos', cup.max_usos,
    'ativo', cup.ativo
  );
END;
$fn$;

CREATE OR REPLACE FUNCTION private.marcar_cupom_revisao(p_pedido_id uuid, p_motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  texto text;
  notas text;
BEGIN
  IF p_pedido_id IS NULL THEN
    RETURN;
  END IF;

  texto := CASE p_motivo
    WHEN 'cupom_inativo' THEN 'Cupom estava inativo quando o pagamento confirmou. Revisar usos.'
    WHEN 'cupom_acima_limite' THEN 'Pagamento confirmado com cupom acima do limite de usos. Revisar.'
    WHEN 'cupom_ausente' THEN 'Pagamento confirmado, mas o cupom não foi encontrado. Revisar.'
    ELSE 'Pagamento confirmado com cupom pedindo revisão (' || COALESCE(p_motivo, '?') || ').'
  END;

  SELECT ped.notas_internas
  INTO notas
  FROM public.pedidos AS ped
  WHERE ped.id = p_pedido_id;

  IF notas IS NOT NULL AND position(texto in notas) > 0 THEN
    UPDATE public.pedidos
    SET cupom_revisao = true
    WHERE id = p_pedido_id;
    RETURN;
  END IF;

  UPDATE public.pedidos
  SET cupom_revisao = true,
      notas_internas = CASE
        WHEN notas IS NULL OR pg_catalog.btrim(notas) = '' THEN texto
        ELSE notas || E'\n' || texto
      END
  WHERE id = p_pedido_id;
END;
$fn$;

REVOKE ALL ON FUNCTION private.marcar_cupom_revisao(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.marcar_cupom_revisao(uuid, text) TO service_role;

REVOKE ALL ON FUNCTION private.consumir_uso_cupom(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.consumir_uso_cupom(uuid) TO service_role;

-- ── reservar_pedido com cupom ──────────────────────────────────────────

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
  cpf text;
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
  cupom_codigo text;
  cupom_eval jsonb;
  cupom_id uuid;
  cupom_desc integer := 0;
  produtos integer;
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
  cpf := NULLIF(pg_catalog.btrim(COALESCE(payload->>'cliente_cpf', '')), '');
  IF cpf IS NOT NULL AND cpf !~ '^[0-9]{11}$' THEN
    cpf := NULL;
  END IF;
  entrega := payload->>'entrega_tipo';
  frete := payload->'frete';
  endereco := NULLIF(payload->'endereco', 'null'::jsonb);
  bruto := payload->'itens';
  cupom_codigo := private.normalizar_cupom_codigo(payload->>'cupom_codigo');

  -- Cupom exige CPF válido (envio ou retirada), para um-por-cliente e auditoria.
  IF cupom_codigo IS NOT NULL AND cpf IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cpf');
  END IF;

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
       AND existente.cupom_codigo IS NOT DISTINCT FROM cupom_codigo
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
        'cupom_codigo', existente.cupom_codigo,
        'cupom_desconto_centavos', existente.cupom_desconto_centavos,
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
  cupom_id := NULL;
  cupom_desc := 0;
  produtos := combo;

  IF cupom_codigo IS NOT NULL THEN
    cupom_eval := private.avaliar_cupom(cupom_codigo, combo, qtd_total, email, cpf, true, NULL);
    IF cupom_eval->>'ok' <> 'true' THEN
      RETURN pg_catalog.jsonb_build_object(
        'ok', false,
        'erro', COALESCE(cupom_eval->>'erro', 'cupom_invalido')
      );
    END IF;
    cupom_id := (cupom_eval->>'cupom_id')::uuid;
    cupom_codigo := cupom_eval->>'codigo';
    cupom_desc := (cupom_eval->>'desconto_centavos')::integer;
    produtos := (cupom_eval->>'produtos_centavos')::integer;
  END IF;

  total := produtos + frete_centavos;

  BEGIN
    INSERT INTO public.pedidos (
    status,
    cliente_nome,
    cliente_email,
    cliente_telefone,
    cliente_cpf,
    endereco,
    entrega_tipo,
    itens,
    subtotal_centavos,
    desconto_centavos,
    frete_centavos,
    total_centavos,
    frete,
    idempotency_key,
    reserva_expira_em,
    cupom_id,
    cupom_codigo,
    cupom_desconto_centavos
  ) VALUES (
    'pendente',
    nome,
    email,
    telefone,
    cpf,
    endereco_norm,
    entrega,
    itens_gravar,
    subtotal,
    desconto,
    frete_centavos,
    total,
    frete_norm,
    chave,
    pg_catalog.now() + interval '30 minutes',
    cupom_id,
    cupom_codigo,
    cupom_desc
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
       OR existente.cupom_codigo IS DISTINCT FROM cupom_codigo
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
      'cupom_codigo', existente.cupom_codigo,
      'cupom_desconto_centavos', existente.cupom_desconto_centavos,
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
    'cupom_codigo', cupom_codigo,
    'cupom_desconto_centavos', cupom_desc,
    'mp_order_id', NULL,
    'mp_checkout_url', NULL,
    'itens', itens_gravar
  );
END;
$fn$;

REVOKE ALL ON FUNCTION private.reservar_pedido(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.reservar_pedido(jsonb) TO service_role;

-- ── consumir cupom no pagamento ────────────────────────────────────────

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
  cupom_ok jsonb;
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

    IF ped.cupom_id IS NOT NULL THEN
      cupom_ok := private.consumir_uso_cupom(ped.cupom_id);
      IF cupom_ok->>'revisao' = 'true' THEN
        PERFORM private.marcar_cupom_revisao(ped.id, cupom_ok->>'motivo');
      END IF;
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

    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'status', 'pago',
      'cupom_revisao', COALESCE((cupom_ok->>'revisao')::boolean, false)
    );
  END IF;

  IF p_acao = 'pago' AND ped.status IN ('expirado', 'cancelado', 'recusado') THEN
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

    IF ped.cupom_id IS NOT NULL THEN
      cupom_ok := private.consumir_uso_cupom(ped.cupom_id);
      IF cupom_ok->>'revisao' = 'true' THEN
        PERFORM private.marcar_cupom_revisao(ped.id, cupom_ok->>'motivo');
      END IF;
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

    RETURN pg_catalog.jsonb_build_object(
      'ok', true,
      'status', 'pago',
      'tarde', true,
      'cupom_revisao', COALESCE((cupom_ok->>'revisao')::boolean, false)
    );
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

REVOKE ALL ON FUNCTION private.aplicar_retorno_mp(uuid, text, text, text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.aplicar_retorno_mp(uuid, text, text, text, text, integer, text) TO service_role;

-- ── pedido grátis (100% + retirada) ────────────────────────────────────

CREATE OR REPLACE FUNCTION private.confirmar_pedido_gratis(p_pedido_id uuid)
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
  cupom_ok jsonb;
BEGIN
  IF p_pedido_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  SELECT *
  INTO ped
  FROM public.pedidos
  WHERE id = p_pedido_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  IF ped.status = 'pago' AND ped.total_centavos = 0 AND ped.mp_order_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', true, 'status', 'pago', 'ja', true);
  END IF;

  IF ped.status <> 'pendente' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido', 'status', ped.status);
  END IF;

  IF ped.total_centavos <> 0 OR ped.mp_order_id IS NOT NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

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
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'sem_estoque', 'status', ped.status);
  END IF;

  IF ped.cupom_id IS NOT NULL THEN
    cupom_ok := private.consumir_uso_cupom(ped.cupom_id);
    IF cupom_ok->>'revisao' = 'true' THEN
      PERFORM private.marcar_cupom_revisao(ped.id, cupom_ok->>'motivo');
    END IF;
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
      forma_pagamento = COALESCE(forma_pagamento, 'Cupom'),
      mp_status = COALESCE(mp_status, 'gratis'),
      mp_status_detail = COALESCE(mp_status_detail, 'total_zero')
  WHERE id = ped.id;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'status', 'pago',
    'ja', false,
    'cupom_revisao', COALESCE((cupom_ok->>'revisao')::boolean, false)
  );
END;
$fn$;

REVOKE ALL ON FUNCTION private.confirmar_pedido_gratis(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.confirmar_pedido_gratis(uuid) TO service_role;

-- ── prévia na sacola ───────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION private.validar_cupom(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  bruto jsonb;
  itens_norm jsonb;
  linha jsonb;
  pid text;
  qtd integer;
  qtd_total integer := 0;
  subtotal integer := 0;
  combo integer;
  prod_preco integer;
  prod_ativo boolean;
  email text;
  cpf text;
  codigo_norm text;
  avaliacao jsonb;
BEGIN
  IF payload IS NULL OR pg_catalog.jsonb_typeof(payload) <> 'object' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  codigo_norm := private.normalizar_cupom_codigo(payload->>'codigo');
  IF codigo_norm IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cupom_invalido');
  END IF;

  email := lower(pg_catalog.btrim(COALESCE(payload->>'cliente_email', '')));
  cpf := NULLIF(pg_catalog.btrim(COALESCE(payload->>'cliente_cpf', '')), '');
  IF cpf IS NOT NULL AND cpf !~ '^[0-9]{11}$' THEN
    cpf := NULL;
  END IF;

  bruto := payload->'itens';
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
    SELECT elem->>'produto_id' AS produto_id, SUM((elem->>'qtd')::integer)::integer AS qtd
    FROM pg_catalog.jsonb_array_elements(bruto) AS elem
    WHERE elem->>'produto_id' ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      AND elem->>'qtd' ~ '^[0-9]+$'
      AND (elem->>'qtd')::integer BETWEEN 1 AND 99
    GROUP BY elem->>'produto_id'
  ) AS s;

  IF itens_norm IS NULL OR pg_catalog.jsonb_array_length(itens_norm) < 1 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  FOR linha IN
    SELECT value FROM pg_catalog.jsonb_array_elements(itens_norm) AS t(value)
  LOOP
    pid := linha->>'produto_id';
    qtd := (linha->>'qtd')::integer;
    qtd_total := qtd_total + qtd;
    SELECT p.preco_unitario_centavos, p.ativo
    INTO prod_preco, prod_ativo
    FROM public.produtos AS p
    WHERE p.id = pid;
    IF NOT FOUND OR prod_ativo IS NOT TRUE THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
    END IF;
    subtotal := subtotal + qtd * prod_preco;
  END LOOP;

  IF qtd_total < 1 OR qtd_total > 99 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  combo := public.calcular_preco_centavos(qtd_total);
  avaliacao := private.avaliar_cupom(codigo_norm, combo, qtd_total, email, cpf, false, NULL);
  IF avaliacao->>'ok' <> 'true' THEN
    RETURN avaliacao;
  END IF;

  RETURN avaliacao || pg_catalog.jsonb_build_object(
    'subtotal_centavos', subtotal,
    'combo_centavos', combo,
    'desconto_combo_centavos', GREATEST(subtotal - combo, 0)
  );
END;
$fn$;

REVOKE ALL ON FUNCTION private.validar_cupom(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.validar_cupom(jsonb) TO service_role;

-- ── admin CRUD ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_criar_cupom(
  p_codigo text,
  p_percentual integer,
  p_max_usos integer DEFAULT NULL,
  p_max_velas integer DEFAULT NULL,
  p_expira_em timestamptz DEFAULT NULL,
  p_um_por_cliente boolean DEFAULT false,
  p_ativo boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  codigo_norm text;
  novo uuid;
BEGIN
  IF NOT (SELECT public.is_admin()) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;

  codigo_norm := private.normalizar_cupom_codigo(p_codigo);
  IF codigo_norm IS NULL OR codigo_norm !~ '^[A-Z0-9][A-Z0-9_-]{1,39}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'codigo');
  END IF;
  IF p_percentual IS NULL OR p_percentual < 1 OR p_percentual > 100 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'percentual');
  END IF;
  IF p_max_usos IS NOT NULL AND p_max_usos < 1 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'max_usos');
  END IF;
  IF p_max_velas IS NOT NULL AND (p_max_velas < 1 OR p_max_velas > 99) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'max_velas');
  END IF;

  BEGIN
    INSERT INTO public.cupons (
      codigo, percentual, max_usos, max_velas, expira_em, um_por_cliente, ativo
    ) VALUES (
      codigo_norm,
      p_percentual,
      p_max_usos,
      p_max_velas,
      p_expira_em,
      COALESCE(p_um_por_cliente, false),
      COALESCE(p_ativo, true)
    )
    RETURNING id INTO novo;
  EXCEPTION
    WHEN unique_violation THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'codigo_duplicado');
  END;

  RETURN pg_catalog.jsonb_build_object('ok', true, 'id', novo);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.admin_atualizar_cupom(
  p_id uuid,
  p_codigo text DEFAULT NULL,
  p_percentual integer DEFAULT NULL,
  p_max_usos integer DEFAULT NULL,
  p_limpar_max_usos boolean DEFAULT false,
  p_max_velas integer DEFAULT NULL,
  p_limpar_max_velas boolean DEFAULT false,
  p_expira_em timestamptz DEFAULT NULL,
  p_limpar_expira_em boolean DEFAULT false,
  p_um_por_cliente boolean DEFAULT NULL,
  p_ativo boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  cup public.cupons%ROWTYPE;
  codigo_norm text;
  max_usos_novo integer;
  max_velas_novo integer;
  expira_novo timestamptz;
BEGIN
  IF NOT (SELECT public.is_admin()) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;
  IF p_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  SELECT * INTO cup FROM public.cupons AS c WHERE c.id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  codigo_norm := cup.codigo;
  IF p_codigo IS NOT NULL THEN
    codigo_norm := private.normalizar_cupom_codigo(p_codigo);
    IF codigo_norm IS NULL OR codigo_norm !~ '^[A-Z0-9][A-Z0-9_-]{1,39}$' THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'codigo');
    END IF;
  END IF;

  IF p_percentual IS NOT NULL AND (p_percentual < 1 OR p_percentual > 100) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'percentual');
  END IF;

  IF p_limpar_max_usos THEN
    max_usos_novo := NULL;
  ELSIF p_max_usos IS NOT NULL THEN
    IF p_max_usos < 1 OR p_max_usos < cup.usos THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'max_usos');
    END IF;
    max_usos_novo := p_max_usos;
  ELSE
    max_usos_novo := cup.max_usos;
  END IF;

  IF p_limpar_max_velas THEN
    max_velas_novo := NULL;
  ELSIF p_max_velas IS NOT NULL THEN
    IF p_max_velas < 1 OR p_max_velas > 99 THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'max_velas');
    END IF;
    max_velas_novo := p_max_velas;
  ELSE
    max_velas_novo := cup.max_velas;
  END IF;

  IF p_limpar_expira_em THEN
    expira_novo := NULL;
  ELSIF p_expira_em IS NOT NULL THEN
    expira_novo := p_expira_em;
  ELSE
    expira_novo := cup.expira_em;
  END IF;

  BEGIN
    UPDATE public.cupons AS c
    SET codigo = codigo_norm,
        percentual = COALESCE(p_percentual, c.percentual),
        max_usos = max_usos_novo,
        max_velas = max_velas_novo,
        expira_em = expira_novo,
        um_por_cliente = COALESCE(p_um_por_cliente, c.um_por_cliente),
        ativo = COALESCE(p_ativo, c.ativo),
        atualizado_em = pg_catalog.now()
    WHERE c.id = cup.id;
  EXCEPTION
    WHEN unique_violation THEN
      RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'codigo_duplicado');
  END;

  RETURN pg_catalog.jsonb_build_object('ok', true, 'id', cup.id);
END;
$fn$;

REVOKE ALL ON FUNCTION public.admin_criar_cupom(text, integer, integer, integer, timestamptz, boolean, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_atualizar_cupom(uuid, text, integer, integer, boolean, integer, boolean, timestamptz, boolean, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_criar_cupom(text, integer, integer, integer, timestamptz, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_atualizar_cupom(uuid, text, integer, integer, boolean, integer, boolean, timestamptz, boolean, boolean, boolean) TO authenticated;

-- ── wrappers públicos (service_role via PostgREST) ─────────────────────

CREATE OR REPLACE FUNCTION public.validar_cupom(payload jsonb)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog
AS $fn$
  SELECT private.validar_cupom(payload);
$fn$;

CREATE OR REPLACE FUNCTION public.confirmar_pedido_gratis(p_pedido_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog
AS $fn$
  SELECT private.confirmar_pedido_gratis(p_pedido_id);
$fn$;

REVOKE ALL ON FUNCTION public.validar_cupom(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirmar_pedido_gratis(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validar_cupom(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.confirmar_pedido_gratis(uuid) TO service_role;

-- wrappers já existentes continuam apontando para as funções private atualizadas
CREATE OR REPLACE FUNCTION public.reservar_pedido(payload jsonb)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog
AS $fn$
  SELECT private.reservar_pedido(payload);
$fn$;

CREATE OR REPLACE FUNCTION public.aplicar_retorno_mp(
  p_pedido_id uuid,
  p_mp_order_id text,
  p_mp_payment_id text,
  p_mp_status text,
  p_mp_status_detail text,
  p_total_centavos integer,
  p_acao text
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog
AS $fn$
  SELECT private.aplicar_retorno_mp(
    p_pedido_id,
    p_mp_order_id,
    p_mp_payment_id,
    p_mp_status,
    p_mp_status_detail,
    p_total_centavos,
    p_acao
  );
$fn$;

REVOKE ALL ON FUNCTION public.reservar_pedido(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.aplicar_retorno_mp(uuid, text, text, text, text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reservar_pedido(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.aplicar_retorno_mp(uuid, text, text, text, text, integer, text) TO service_role;

NOTIFY pgrst, 'reload schema';
