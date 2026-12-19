-- Taxa de antecipação do Mercado Pago (financed_advance_fee), separada da taxa padrão.
--
-- Rodar o arquivo inteiro de uma vez, no SQL editor do projeto foveo-loja
-- (bbksditqlgdjftwowtje), depois de 20261217200000_mp_taxas_financeiro.sql.
-- Não usar `supabase db push`.
--
-- O que entra:
--   * coluna public.pedidos.mp_taxa_antecipacao_centavos
--   * public.salvar_financeiro_mp passa a gravar a antecipação (parâmetro novo
--     no fim, com default nulo; idempotente; nulo não apaga o valor já salvo)
--
-- Depois desta migration, redeploy de webhook-mercado-pago e consultar-pedido.
-- Pedidos já pagos: rodar de novo supabase/scripts/backfill-taxas-mp.ts para
-- preencher a antecipação (o script agora grava o campo).

ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS mp_taxa_antecipacao_centavos integer;

ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_mp_taxa_antecipacao_centavos_check;

ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_mp_taxa_antecipacao_centavos_check
    CHECK (mp_taxa_antecipacao_centavos IS NULL OR mp_taxa_antecipacao_centavos >= 0);

COMMENT ON COLUMN public.pedidos.mp_taxa_antecipacao_centavos IS
  'Parte da taxa do Mercado Pago relativa à antecipação (financed_advance_fee), em centavos. Nulo = ainda não registrada; 0 = sem antecipação.';

DROP FUNCTION IF EXISTS public.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text);
DROP FUNCTION IF EXISTS private.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text);

CREATE OR REPLACE FUNCTION private.salvar_financeiro_mp(
  p_pedido_id uuid,
  p_mp_taxa_centavos integer DEFAULT NULL,
  p_mp_liquido_centavos integer DEFAULT NULL,
  p_mp_liberacao_em timestamptz DEFAULT NULL,
  p_forma_pagamento text DEFAULT NULL,
  p_mp_payment_id text DEFAULT NULL,
  p_mp_taxa_antecipacao_centavos integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
  forma text;
  payment_id text;
BEGIN
  IF p_pedido_id IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'pedido_invalido');
  END IF;

  IF p_mp_taxa_centavos IS NOT NULL AND p_mp_taxa_centavos < 0 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'taxa_invalida');
  END IF;

  IF p_mp_liquido_centavos IS NOT NULL AND p_mp_liquido_centavos < 0 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'liquido_invalido');
  END IF;

  IF p_mp_taxa_antecipacao_centavos IS NOT NULL AND p_mp_taxa_antecipacao_centavos < 0 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'antecipacao_invalida');
  END IF;

  forma := NULLIF(pg_catalog.btrim(COALESCE(p_forma_pagamento, '')), '');
  IF forma IS NOT NULL AND char_length(forma) > 80 THEN
    forma := pg_catalog.left(forma, 80);
  END IF;

  payment_id := NULLIF(pg_catalog.btrim(COALESCE(p_mp_payment_id, '')), '');
  IF payment_id IS NOT NULL AND char_length(payment_id) > 80 THEN
    payment_id := pg_catalog.left(payment_id, 80);
  END IF;

  IF p_mp_taxa_centavos IS NULL
     AND p_mp_liquido_centavos IS NULL
     AND p_mp_liberacao_em IS NULL
     AND forma IS NULL
     AND payment_id IS NULL
     AND p_mp_taxa_antecipacao_centavos IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'sem_dados');
  END IF;

  SELECT *
  INTO ped
  FROM public.pedidos
  WHERE id = p_pedido_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  UPDATE public.pedidos
  SET mp_taxa_centavos = COALESCE(p_mp_taxa_centavos, mp_taxa_centavos),
      mp_liquido_centavos = COALESCE(p_mp_liquido_centavos, mp_liquido_centavos),
      mp_liberacao_em = COALESCE(p_mp_liberacao_em, mp_liberacao_em),
      forma_pagamento = COALESCE(forma, forma_pagamento),
      mp_payment_id = COALESCE(payment_id, mp_payment_id),
      mp_taxa_antecipacao_centavos = COALESCE(
        p_mp_taxa_antecipacao_centavos,
        mp_taxa_antecipacao_centavos
      )
  WHERE id = ped.id;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'mp_taxa_centavos', COALESCE(p_mp_taxa_centavos, ped.mp_taxa_centavos),
    'mp_liquido_centavos', COALESCE(p_mp_liquido_centavos, ped.mp_liquido_centavos),
    'mp_taxa_antecipacao_centavos', COALESCE(
      p_mp_taxa_antecipacao_centavos,
      ped.mp_taxa_antecipacao_centavos
    )
  );
END;
$fn$;

COMMENT ON FUNCTION private.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text, integer) IS
  'Grava taxa, antecipação, líquido, liberação e forma do Mercado Pago no pedido. Idempotente. Só service_role.';

REVOKE ALL ON FUNCTION private.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.salvar_financeiro_mp(
  p_pedido_id uuid,
  p_mp_taxa_centavos integer DEFAULT NULL,
  p_mp_liquido_centavos integer DEFAULT NULL,
  p_mp_liberacao_em timestamptz DEFAULT NULL,
  p_forma_pagamento text DEFAULT NULL,
  p_mp_payment_id text DEFAULT NULL,
  p_mp_taxa_antecipacao_centavos integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = pg_catalog
AS $fn$
  SELECT private.salvar_financeiro_mp(
    p_pedido_id,
    p_mp_taxa_centavos,
    p_mp_liquido_centavos,
    p_mp_liberacao_em,
    p_forma_pagamento,
    p_mp_payment_id,
    p_mp_taxa_antecipacao_centavos
  );
$fn$;

COMMENT ON FUNCTION public.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text, integer) IS
  'Wrapper de private.salvar_financeiro_mp com antecipação. Só service_role.';

REVOKE ALL ON FUNCTION public.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.salvar_financeiro_mp(uuid, integer, integer, timestamptz, text, text, integer)
  TO service_role;

NOTIFY pgrst, 'reload schema';
