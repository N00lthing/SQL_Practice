SELECT *
FROM customers

UPDATE customers
SET score = ABS(CHECKSUM(NEWID())) % 100 + 1; -- Генерація рандомних значень