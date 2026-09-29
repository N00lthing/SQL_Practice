SELECT
OrderID,
OrderDate,
ShipDate,--DATE
CreationTime --TimeStapm
FROM Sales.Orders

SELECT
OrderID,
DATEPART(DAY, CreationTime) day,
DATEPART(WEEK, CreationTime) week,
DATENAME(WEEKDAY, CreationTime) Day_of_the_week,
DATENAME(MONTH, CreationTime) month, --With NAME of the Month( AND it`s STRING)
DATEPART(quarter, CreationTime) quarter, -- It`s INT
DATEPART(YEAR, CreationTime) year,
YEAR('2025-08-20') HardCoded,
GETDATE() Today, --Moment of execution of the Query
EOMONTH(CreationTime)
FROM Sales.Orders

SELECT
CreationTime
FROM Sales.Orders

