-- Alinha a ordem do catálogo com a vitrine da Coleção 2026:
-- Acolher (1), Permanecer (2), Despertar (3).
UPDATE public.produtos
SET ordem = CASE id
  WHEN 'acolher' THEN 1
  WHEN 'permanecer' THEN 2
  WHEN 'despertar' THEN 3
  ELSE ordem
END
WHERE id IN ('acolher', 'permanecer', 'despertar');
