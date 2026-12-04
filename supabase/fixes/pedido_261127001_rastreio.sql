-- Corrige o rastreio do pedido 261127001 (Loggi, gravado sem hífen).
-- NÃO RODAR antes de aplicar 20261204200000_rastreio_aceita_hifen.sql.

UPDATE public.pedidos
SET rastreio = 'LGI-ME262H5H7S2BR'
WHERE codigo = '261127001'
  AND rastreio = 'LGIME262H5H7S2BR';
-- esperado: UPDATE 1
