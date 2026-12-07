-- Saída de estoque sem venda (presente, amostra, perda, uso do ateliê).
--
-- NÃO aplicar em produção sem revisar. Rodar o arquivo inteiro de uma vez,
-- no SQL editor do projeto foveo-loja (bbksditqlgdjftwowtje), depois de
-- 20261205120000_admin_venda_manual.sql. Não usar `supabase db push`.
--
-- O que muda:
--   * estoque_movimentos.tipo passa a aceitar 'saida'.
--   * motivo (presente, amostra, perda, uso_proprio) e destinatario
--     (para quem, até 80 caracteres). observação continua até 400.
--   * o gatilho grava saida com motivo e destinatário, e não liga pedido.
--   * public.admin_registrar_saida: baixa só o disponível, recusa saldo
--     negativo, não mexe no reservado. Exige is_admin(). Não cria pedido
--     e não entra em faturamento.
--   * estoque baixo (abaixo de 3) também avisa numa saída, porque a
--     prateleira de fato esvaziou. O aviso não é venda.
--
-- O que não muda:
--   * venda, devolução, reserva, liberação, produção e ajuste.
--   * anon sem GRANT. authenticated não ganha INSERT/UPDATE/DELETE.

-- ── colunas ────────────────────────────────────────────────────────────

ALTER TABLE public.estoque_movimentos
  ADD COLUMN IF NOT EXISTS motivo text;

ALTER TABLE public.estoque_movimentos
  ADD COLUMN IF NOT EXISTS destinatario text;

COMMENT ON COLUMN public.estoque_movimentos.motivo IS
  'Só em saída sem venda: presente, amostra, perda ou uso_proprio.';

COMMENT ON COLUMN public.estoque_movimentos.destinatario IS
  'Para quem saiu a vela, quando faz sentido. Texto curto, sem CPF e sem pedido.';

COMMENT ON COLUMN public.estoque_movimentos.quantidade IS
  'Delta com sinal. Em produção, venda, devolução, ajuste e saída é o disponível. Em reserva e liberação é o reservado. Saída é negativa e não é venda.';

COMMENT ON TABLE public.estoque_movimentos IS
  'Movimentos de estoque. producao, ajuste e saida vêm do painel. saida baixa o disponível sem pedido e sem faturamento. venda, devolucao, reserva e liberacao vêm do gatilho.';

ALTER TABLE public.estoque_movimentos
  DROP CONSTRAINT IF EXISTS estoque_movimentos_tipo_check;

ALTER TABLE public.estoque_movimentos
  ADD CONSTRAINT estoque_movimentos_tipo_check
  CHECK (tipo = ANY (ARRAY[
    'producao'::text,
    'ajuste'::text,
    'venda'::text,
    'devolucao'::text,
    'reserva'::text,
    'liberacao'::text,
    'saida'::text
  ]));

ALTER TABLE public.estoque_movimentos
  DROP CONSTRAINT IF EXISTS estoque_movimentos_motivo_check;

ALTER TABLE public.estoque_movimentos
  ADD CONSTRAINT estoque_movimentos_motivo_check
  CHECK (COALESCE(
    (tipo = 'saida' AND motivo = ANY (ARRAY[
      'presente'::text,
      'amostra'::text,
      'perda'::text,
      'uso_proprio'::text
    ]))
    OR (tipo <> 'saida' AND motivo IS NULL),
    false
  ));

ALTER TABLE public.estoque_movimentos
  DROP CONSTRAINT IF EXISTS estoque_movimentos_destinatario_check;

ALTER TABLE public.estoque_movimentos
  ADD CONSTRAINT estoque_movimentos_destinatario_check
  CHECK (
    destinatario IS NULL
    OR (
      tipo = 'saida'
      AND char_length(destinatario) BETWEEN 1 AND 80
    )
  );

CREATE INDEX IF NOT EXISTS estoque_movimentos_created_idx
  ON public.estoque_movimentos (created_at DESC);

-- ── gatilho: saída não vira ajuste nem venda ───────────────────────────

CREATE OR REPLACE FUNCTION private.registrar_movimento_estoque()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  delta_d integer;
  delta_r integer;
  tipo text;
  qtd integer;
  obs text;
  ped text;
  ped_uuid uuid;
  v_motivo text;
  v_para text;
BEGIN
  delta_d := NEW.disponivel - OLD.disponivel;
  delta_r := NEW.reservado - OLD.reservado;
  IF delta_d = 0 AND delta_r = 0 THEN
    RETURN NEW;
  END IF;

  tipo := NULLIF(pg_catalog.current_setting('foveo.estoque_tipo', true), '');
  obs := NULLIF(
    pg_catalog.btrim(COALESCE(pg_catalog.current_setting('foveo.estoque_obs', true), '')),
    ''
  );
  ped := NULLIF(pg_catalog.btrim(COALESCE(pg_catalog.current_setting('foveo.estoque_pedido', true), '')), '');
  v_motivo := NULLIF(
    pg_catalog.btrim(COALESCE(pg_catalog.current_setting('foveo.estoque_motivo', true), '')),
    ''
  );
  v_para := NULLIF(
    pg_catalog.btrim(COALESCE(pg_catalog.current_setting('foveo.estoque_para', true), '')),
    ''
  );

  IF tipo IS NULL THEN
    IF delta_d < 0 THEN
      tipo := 'venda';
      qtd := delta_d;
    ELSIF delta_d > 0 THEN
      tipo := 'devolucao';
      qtd := delta_d;
    ELSIF delta_r > 0 THEN
      tipo := 'reserva';
      qtd := delta_r;
    ELSE
      tipo := 'liberacao';
      qtd := delta_r;
    END IF;
  ELSIF tipo NOT IN ('producao', 'ajuste', 'venda', 'devolucao', 'reserva', 'liberacao', 'saida') THEN
    IF delta_d <> 0 THEN
      qtd := delta_d;
    ELSE
      qtd := delta_r;
    END IF;
    tipo := 'ajuste';
  ELSIF delta_d <> 0 THEN
    qtd := delta_d;
  ELSE
    qtd := delta_r;
  END IF;

  -- Motivo e destinatário só existem na saída. Saída não carrega pedido.
  IF tipo IS DISTINCT FROM 'saida' THEN
    v_motivo := NULL;
    v_para := NULL;
  ELSE
    ped := NULL;
  END IF;

  IF obs IS NULL AND tipo IN ('reserva', 'liberacao') THEN
    obs := 'Reservado ficou em ' || NEW.reservado::text;
  END IF;

  ped_uuid := NULL;
  IF ped IS NOT NULL AND ped ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    ped_uuid := ped::uuid;
  END IF;

  BEGIN
    INSERT INTO public.estoque_movimentos (
      produto_id,
      tipo,
      quantidade,
      saldo_disponivel,
      saldo_reservado,
      observacao,
      pedido_id,
      motivo,
      destinatario
    ) VALUES (
      NEW.produto_id,
      tipo,
      qtd,
      NEW.disponivel,
      NEW.reservado,
      obs,
      ped_uuid,
      v_motivo,
      v_para
    );
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'estoque_movimento ignorado para %: %', NEW.produto_id, SQLERRM;
  END;

  BEGIN
    PERFORM private.avaliar_estoque_baixo(NEW.produto_id, OLD.disponivel, NEW.disponivel, tipo);
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'aviso de estoque ignorado para %: %', NEW.produto_id, SQLERRM;
  END;

  RETURN NEW;
END;
$fn$;

COMMENT ON FUNCTION private.registrar_movimento_estoque() IS
  'Depois de um UPDATE em estoque, grava o histórico (incluindo saída sem venda) e, se o disponível cruzou para baixo de 3, o aviso. Falha aqui não desfaz a baixa.';

REVOKE ALL ON FUNCTION private.registrar_movimento_estoque() FROM PUBLIC, anon, authenticated;

-- ── aviso de estoque baixo também na saída ─────────────────────────────

CREATE OR REPLACE FUNCTION private.avaliar_estoque_baixo(
  p_produto_id text,
  p_antes integer,
  p_depois integer,
  p_tipo text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  v_nome text;
  v_msg text;
BEGIN
  IF p_produto_id IS NULL OR p_antes IS NULL OR p_depois IS NULL THEN
    RETURN;
  END IF;
  IF p_antes = p_depois THEN
    RETURN;
  END IF;

  IF p_depois >= 3 THEN
    DELETE FROM private.avisos_dedupe
    WHERE tipo = 'estoque_baixo'
      AND chave = p_produto_id;
    RETURN;
  END IF;

  IF p_antes < 3 THEN
    RETURN;
  END IF;
  IF p_tipo NOT IN ('venda', 'ajuste', 'producao', 'saida') THEN
    RETURN;
  END IF;

  SELECT pg_catalog.left(pg_catalog.btrim(COALESCE(nome, '')), 80)
  INTO v_nome
  FROM public.produtos
  WHERE id = p_produto_id;

  IF v_nome IS NULL OR v_nome = '' THEN
    v_nome := pg_catalog.left(p_produto_id, 80);
  END IF;

  v_msg := v_nome || ' está com ' || p_depois::text || ' ' ||
    CASE WHEN p_depois = 1 THEN 'vela' ELSE 'velas' END ||
    ' no estoque.';

  PERFORM private.registrar_aviso(
    'estoque_baixo',
    p_produto_id,
    v_msg,
    pg_catalog.jsonb_build_object('produto', v_nome, 'disponivel', p_depois)
  );
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'aviso de estoque ignorado para %: %', p_produto_id, SQLERRM;
END;
$fn$;

COMMENT ON FUNCTION private.avaliar_estoque_baixo(text, integer, integer, text) IS
  'Alerta quando o disponível cruza para baixo de 3 em venda, produção, ajuste ou saída sem venda. Voltar a 3 libera a próxima vez. Saída não é venda.';

REVOKE ALL ON FUNCTION private.avaliar_estoque_baixo(text, integer, integer, text) FROM PUBLIC, anon, authenticated, service_role;

-- ── admin: registrar saída sem venda ───────────────────────────────────
-- Cada chamada é uma saída nova. Repetir baixa de novo: não há chave de
-- idempotência, ao contrário da venda manual. Se nada mudasse (quantidade
-- inválida ou saldo insuficiente), não grava movimento e não altera a linha.
-- O disponível nunca fica negativo. O reservado não é lido para a conta
-- nem escrito.

CREATE OR REPLACE FUNCTION public.admin_registrar_saida(
  p_produto_id text,
  p_quantidade integer,
  p_motivo text,
  p_destinatario text DEFAULT NULL,
  p_observacao text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  pid text;
  motivo text;
  para text;
  obs text;
  linha public.estoque%ROWTYPE;
BEGIN
  IF NOT (SELECT public.is_admin()) THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;

  pid := pg_catalog.btrim(COALESCE(p_produto_id, ''));
  IF pid = '' OR char_length(pid) > 64 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'produto_invalido');
  END IF;

  IF p_quantidade IS NULL OR p_quantidade < 1 OR p_quantidade > 100000 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'quantidade_invalida');
  END IF;

  motivo := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_motivo, '')));
  IF motivo NOT IN ('presente', 'amostra', 'perda', 'uso_proprio') THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'motivo_invalido');
  END IF;

  para := NULLIF(pg_catalog.btrim(COALESCE(p_destinatario, '')), '');
  IF para IS NOT NULL AND char_length(para) > 80 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'destinatario_longo');
  END IF;

  obs := NULLIF(pg_catalog.btrim(COALESCE(p_observacao, '')), '');
  IF obs IS NOT NULL AND char_length(obs) > 400 THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'motivo_longo');
  END IF;

  SELECT *
  INTO linha
  FROM public.estoque
  WHERE produto_id = pid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'produto_ausente');
  END IF;

  IF linha.disponivel < p_quantidade THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'erro', 'ficaria_negativo',
      'disponivel', linha.disponivel,
      'reservado', linha.reservado
    );
  END IF;

  PERFORM pg_catalog.set_config('foveo.estoque_tipo', 'saida', true);
  PERFORM pg_catalog.set_config('foveo.estoque_obs', COALESCE(obs, ''), true);
  PERFORM pg_catalog.set_config('foveo.estoque_pedido', '', true);
  PERFORM pg_catalog.set_config('foveo.estoque_motivo', motivo, true);
  PERFORM pg_catalog.set_config('foveo.estoque_para', COALESCE(para, ''), true);

  UPDATE public.estoque
  SET disponivel = disponivel - p_quantidade,
      updated_at = pg_catalog.now()
  WHERE produto_id = pid
    AND disponivel >= p_quantidade
  RETURNING disponivel, reservado
  INTO linha.disponivel, linha.reservado;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'ok', false,
      'erro', 'ficaria_negativo'
    );
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'ok', true,
    'produto_id', pid,
    'disponivel', linha.disponivel,
    'reservado', linha.reservado,
    'quantidade', -p_quantidade,
    'motivo', motivo
  );
END;
$fn$;

COMMENT ON FUNCTION public.admin_registrar_saida(text, integer, text, text, text) IS
  'Baixa o disponível sem criar pedido nem faturamento. Exige is_admin(). Recusa saldo negativo. Não mexe no reservado. O histórico fica como saida.';

REVOKE ALL ON FUNCTION public.admin_registrar_saida(text, integer, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_registrar_saida(text, integer, text, text, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
