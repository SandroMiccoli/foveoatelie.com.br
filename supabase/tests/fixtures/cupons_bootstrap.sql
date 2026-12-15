-- Schema mínimo para exercitar a migration de cupons em Postgres local.
-- Não espelha a loja inteira: só o que validar_cupom / reservar_pedido /
-- aplicar_retorno_mp / confirmar_pedido_gratis precisam.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
END $$;

CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$ SELECT true $$;

CREATE OR REPLACE FUNCTION public.calcular_preco_centavos(p_qtd integer)
RETURNS integer
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $$
DECLARE
  trios integer;
  resto integer;
BEGIN
  IF p_qtd IS NULL OR p_qtd < 1 THEN
    RETURN 0;
  END IF;
  trios := p_qtd / 3;
  resto := p_qtd % 3;
  RETURN trios * 15000 + CASE resto WHEN 0 THEN 0 WHEN 1 THEN 6000 ELSE 11000 END;
END;
$$;

CREATE OR REPLACE FUNCTION private.marcar_pedido_estoque(p_pedido_id uuid)
RETURNS void
LANGUAGE sql
AS $$ SELECT NULL; $$;

CREATE OR REPLACE FUNCTION private.expirar_reservas()
RETURNS integer
LANGUAGE sql
AS $$ SELECT 0; $$;

CREATE TABLE IF NOT EXISTS public.produtos (
  id text PRIMARY KEY,
  nome text NOT NULL,
  preco_unitario_centavos integer NOT NULL DEFAULT 6000,
  ativo boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.estoque (
  produto_id text PRIMARY KEY REFERENCES public.produtos(id),
  disponivel integer NOT NULL DEFAULT 0,
  reservado integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'pendente',
  cliente_nome text,
  cliente_email text,
  cliente_telefone text,
  cliente_cpf text,
  endereco jsonb,
  entrega_tipo text,
  itens jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_centavos integer NOT NULL DEFAULT 0,
  desconto_centavos integer NOT NULL DEFAULT 0,
  frete_centavos integer NOT NULL DEFAULT 0,
  total_centavos integer NOT NULL DEFAULT 0,
  frete jsonb,
  idempotency_key text,
  reserva_expira_em timestamptz,
  pago_em timestamptz,
  mp_order_id text,
  mp_payment_id text,
  mp_status text,
  mp_status_detail text,
  mp_checkout_url text,
  forma_pagamento text,
  estoque_restaurado_em timestamptz,
  notas_internas text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS pedidos_idempotency_key_key
  ON public.pedidos (idempotency_key)
  WHERE idempotency_key IS NOT NULL;
