SELECT
'123-32145-513',
REPLACE('123-32145-513', '-', '') AS clean_phone

SELECT
'reports.txt',
REPLACE('reports.txt', 'txt', 'csv') AS new_file_name

SELECT
first_name,
LEN(first_name) AS 'Name Lenght'
FROM customers

SELECT
SUBSTRING(TRIM(first_name), 3,LEN(first_name))
FROM customers