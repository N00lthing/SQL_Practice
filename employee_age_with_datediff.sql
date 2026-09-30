SELECT *
FROM Sales.Employees

SELECT
FirstName,
EmployeeID,
BirthDate,
DATEDIFF(year, BirthDate, GETDATE()) Age
FROM Sales.Employees