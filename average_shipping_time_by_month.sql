SELECT *
FROM Sales.Orders

SELECT
MONTH(OrderDate) AS OrderMonth,
AVG(DATEDIFF(day, OrderDate, ShipDate)) AvgSh_Time_In_Days
FROM Sales.Orders
GROUP BY MONTH(OrderDate)