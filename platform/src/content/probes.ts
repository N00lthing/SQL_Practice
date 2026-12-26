/** Структуру не видно з SELECT, тому пробуємо вставити рядки й дивимося, що база прийме. */
export const tries = (...rows: [string, string][]) => `CREATE FUNCTION pg_temp.try(q text) RETURNS text LANGUAGE plpgsql AS $f$
BEGIN EXECUTE q; RETURN 'прийнято'; EXCEPTION WHEN OTHERS THEN RETURN 'відхилено'; END $f$;
SELECT a AS "спроба", pg_temp.try(q) AS "база" FROM (VALUES ${rows.map((r) => `(${r.map((s) => `'${s.replaceAll("'", "''")}'`).join(', ')})`).join(', ')}) t(a, q);`
/** Стовпці таблиці або view: назва, тип, чи може бути порожнім. */
export const columns = (table: string) => `SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${table}' ORDER BY ordinal_position`
