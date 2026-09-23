USE SalesDB
SELECT *
FROM Sales.Customers

SELECT
FirstName,
LastName
FROM Sales.Customers
WHERE FirstName != TRIM(FirstName) OR LastName != TRIM(LastName)