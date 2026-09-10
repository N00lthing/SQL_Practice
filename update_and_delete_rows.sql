UPDATE customers
SET score = 0
WHERE score is NULL

SELECT *
FROM customers

DELETE FROM customers
WHERE id > 5