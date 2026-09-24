SELECT *
FROM customers

SELECT
first_name
FROM customers
WHERE first_name != TRIM(first_name)


SELECT
first_name,
LEN(first_name) len_name,
LEN(TRIM(first_name)) len_trim_name
FROM customers