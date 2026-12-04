-- Rastreio guarda o código como o Melhor Envio manda, com hífen
-- (ex.: LGI-ME262H5H7S2BR). Antes o hífen era removido ou rejeitado.
--
--   * pedidos_rastreio_fmt passa a aceitar [A-Za-z0-9-]{4,40}.
--   * admin_registrar_etiqueta e aplicar_evento_melhor_envio validavam o
--     código com a regra antiga (o webhook zerava o código com hífen em
--     silêncio); ficam iguais, só com a regra nova.
--
-- NÃO aplicada automaticamente. Depois de aplicar, rodar
-- supabase/fixes/pedido_261127001_rastreio.sql.

ALTER TABLE public.pedidos
  DROP CONSTRAINT IF EXISTS pedidos_rastreio_fmt;

ALTER TABLE public.pedidos
  ADD CONSTRAINT pedidos_rastreio_fmt
    CHECK (rastreio IS NULL OR rastreio ~ '^[A-Za-z0-9-]{4,40}$');

COMMENT ON COLUMN public.pedidos.rastreio IS
  'Código de rastreio como o Melhor Envio envia: letras, números e hífen.';

CREATE OR REPLACE FUNCTION public.admin_registrar_etiqueta(
  p_pedido_id uuid,
  p_me_order_id text,
  p_protocolo text,
  p_rastreio text,
  p_me_status text,
  p_preco_centavos integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
  novo_id text;
  novo_rastreio text;
  novo_status text;
  v_protocolo text;
  v_me_status text;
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

  novo_id := COALESCE(NULLIF(pg_catalog.btrim(COALESCE(p_me_order_id, '')), ''), ped.me_order_id);
  novo_rastreio := COALESCE(NULLIF(pg_catalog.btrim(COALESCE(p_rastreio, '')), ''), ped.rastreio);
  v_protocolo := NULLIF(pg_catalog.btrim(COALESCE(p_protocolo, '')), '');
  v_me_status := NULLIF(pg_catalog.left(pg_catalog.btrim(COALESCE(p_me_status, '')), 40), '');

  IF novo_id IS NOT NULL AND novo_id !~ '^[A-Za-z0-9-]{8,64}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'etiqueta_invalida');
  END IF;
  IF novo_rastreio IS NOT NULL AND novo_rastreio !~ '^[A-Za-z0-9-]{4,40}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'rastreio_invalido');
  END IF;
  IF p_preco_centavos IS NOT NULL AND p_preco_centavos < 0 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'preco_invalido');
  END IF;
  IF ped.me_order_id IS NOT NULL AND novo_id IS DISTINCT FROM ped.me_order_id THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'etiqueta_diferente');
  END IF;

  novo_status := ped.status;
  IF ped.status = 'pago' AND novo_id IS NOT NULL AND novo_rastreio IS NOT NULL THEN
    novo_status := 'etiqueta_gerada';
  END IF;

  UPDATE public.pedidos
  SET
    me_order_id = novo_id,
    me_protocolo = COALESCE(v_protocolo, me_protocolo),
    rastreio = novo_rastreio,
    me_status = COALESCE(v_me_status, me_status),
    me_preco_centavos = COALESCE(p_preco_centavos, me_preco_centavos),
    etiqueta_em = CASE
      WHEN novo_status = 'etiqueta_gerada' AND etiqueta_em IS NULL THEN pg_catalog.now()
      ELSE etiqueta_em
    END,
    status = novo_status
  WHERE id = ped.id;

  IF novo_status IS DISTINCT FROM ped.status THEN
    INSERT INTO public.pedido_status_historico (pedido_id, status, origem)
    VALUES (ped.id, novo_status, 'melhor_envio');
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'status', novo_status,
    'rastreio', novo_rastreio,
    'me_order_id', novo_id
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'etiqueta_duplicada');
END;
$fn$;

CREATE OR REPLACE FUNCTION public.aplicar_evento_melhor_envio(
  p_me_order_id text,
  p_evento text,
  p_rastreio text,
  p_me_status text,
  p_protocolo text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  ped public.pedidos%ROWTYPE;
  evento text;
  v_rastreio text;
  alvo text;
  v_email text;
  v_me_status text;
  v_protocolo text;
  v_prova boolean;
  v_me_gravar text;
BEGIN
  IF p_me_order_id IS NULL OR p_me_order_id !~ '^[A-Za-z0-9-]{8,64}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'invalido');
  END IF;

  evento := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_evento, '')));
  v_me_status := NULLIF(pg_catalog.left(pg_catalog.btrim(COALESCE(p_me_status, '')), 40), '');
  v_protocolo := NULLIF(pg_catalog.left(pg_catalog.btrim(COALESCE(p_protocolo, '')), 40), '');
  v_rastreio := NULLIF(pg_catalog.btrim(COALESCE(p_rastreio, '')), '');
  IF v_rastreio IS NOT NULL AND v_rastreio !~ '^[A-Za-z0-9-]{4,40}$' THEN
    v_rastreio := NULL;
  END IF;

  SELECT *
  INTO ped
  FROM public.pedidos
  WHERE me_order_id = p_me_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', true, 'ausente', true);
  END IF;

  IF v_rastreio IS NULL THEN
    v_rastreio := ped.rastreio;
  END IF;

  alvo := ped.status;
  v_email := NULL;

  IF ped.status NOT IN (
    'cancelado',
    'reembolsado',
    'expirado',
    'recusado',
    'pendente',
    'pronto_retirada',
    'retirado'
  ) THEN
    IF evento = 'order.posted' AND ped.status IN ('pago', 'etiqueta_gerada') THEN
      alvo := 'enviado';
      v_email := 'enviado';
    ELSIF evento = 'order.delivered' AND ped.status IN ('pago', 'etiqueta_gerada', 'enviado') THEN
      alvo := 'entregue';
      v_email := 'entregue';
    ELSIF evento IN ('order.generated', 'order.released')
      AND ped.status = 'pago'
      AND v_rastreio IS NOT NULL
    THEN
      alvo := 'etiqueta_gerada';
    END IF;
  END IF;

  v_prova := evento IN ('order.posted', 'order.delivered', 'order.generated', 'order.released')
    OR pg_catalog.lower(COALESCE(v_me_status, '')) IN (
      'released', 'generated', 'posted', 'delivered', 'received', 'undelivered'
    );

  IF v_prova THEN
    v_me_gravar := COALESCE(
      v_me_status,
      CASE evento
        WHEN 'order.posted' THEN 'posted'
        WHEN 'order.delivered' THEN 'delivered'
        WHEN 'order.generated' THEN 'generated'
        WHEN 'order.released' THEN 'released'
        ELSE NULL
      END,
      ped.me_status
    );
  ELSIF ped.me_status IN ('comprando', 'pendente', 'precisa_conferir') THEN
    v_me_gravar := ped.me_status;
  ELSE
    v_me_gravar := COALESCE(v_me_status, ped.me_status);
  END IF;

  UPDATE public.pedidos
  SET
    rastreio = v_rastreio,
    me_status = v_me_gravar,
    me_protocolo = COALESCE(v_protocolo, me_protocolo),
    etiqueta_em = CASE
      WHEN alvo = 'etiqueta_gerada' AND etiqueta_em IS NULL THEN pg_catalog.now()
      ELSE etiqueta_em
    END,
    status = alvo
  WHERE id = ped.id;

  IF alvo IS DISTINCT FROM ped.status THEN
    INSERT INTO public.pedido_status_historico (pedido_id, status, origem)
    VALUES (ped.id, alvo, 'melhor_envio');
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'pedido_id', ped.id,
    'status', alvo,
    'mudou', alvo IS DISTINCT FROM ped.status,
    'email', v_email
  );
END;
$fn$;

COMMENT ON FUNCTION public.aplicar_evento_melhor_envio(text, text, text, text, text) IS
  'Aplica postagem e entrega. Não substitui comprando, pendente nem precisa_conferir sem prova de pagamento. Aceita rastreio com hífen.';
