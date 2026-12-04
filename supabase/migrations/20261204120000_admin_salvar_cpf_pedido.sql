-- CPF do pedido pelo painel
--
-- NÃO aplicar em produção sem revisar. Rodar no SQL editor do projeto
-- foveo-loja, depois de 20261129200000_para_embalar_e_movimentos_com_pedido.sql.
-- Não use `supabase db push`.
--
-- O que muda:
--   * public.admin_salvar_cpf_pedido(uuid, text): grava pedidos.cliente_cpf
--     só com os 11 dígitos, depois de conferir os dígitos verificadores.
--     Aceita o CPF com ou sem máscara. Exige is_admin(). A etiqueta do
--     Melhor Envio recusa pedido sem CPF, e o checkout ainda não coleta.
--
-- O que não muda:
--   * pedidos continua sem UPDATE direto para authenticated.
--   * a constraint pedidos_cliente_cpf_fmt (só dígitos, 11) segue igual.

CREATE OR REPLACE FUNCTION public.admin_salvar_cpf_pedido(
  p_pedido_id uuid,
  p_cpf text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $fn$
DECLARE
  cpf text;
  soma integer;
  d1 integer;
  d2 integer;
  i integer;
BEGIN
  IF (SELECT public.is_admin()) IS NOT TRUE THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  END IF;

  cpf := pg_catalog.regexp_replace(COALESCE(p_cpf, ''), '[^0-9]', '', 'g');
  IF cpf !~ '^[0-9]{11}$' OR cpf ~ '^(.)\1{10}$' THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cpf_invalido');
  END IF;

  soma := 0;
  FOR i IN 1..9 LOOP
    soma := soma + pg_catalog.substr(cpf, i, 1)::integer * (11 - i);
  END LOOP;
  d1 := (soma * 10) % 11;
  IF d1 = 10 THEN d1 := 0; END IF;

  soma := 0;
  FOR i IN 1..10 LOOP
    soma := soma + pg_catalog.substr(cpf, i, 1)::integer * (12 - i);
  END LOOP;
  d2 := (soma * 10) % 11;
  IF d2 = 10 THEN d2 := 0; END IF;

  IF d1 <> pg_catalog.substr(cpf, 10, 1)::integer OR d2 <> pg_catalog.substr(cpf, 11, 1)::integer THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'cpf_invalido');
  END IF;

  UPDATE public.pedidos
  SET cliente_cpf = cpf
  WHERE id = p_pedido_id;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ok', false, 'erro', 'nao_encontrado');
  END IF;

  RETURN pg_catalog.jsonb_build_object('ok', true);
END;
$fn$;

COMMENT ON FUNCTION public.admin_salvar_cpf_pedido(uuid, text) IS
  'Grava o CPF do pedido, só dígitos e com dígitos verificadores conferidos. Exige is_admin().';

REVOKE ALL ON FUNCTION public.admin_salvar_cpf_pedido(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_salvar_cpf_pedido(uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
