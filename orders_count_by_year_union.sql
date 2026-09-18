SELECT
YEAR(OrderDate),
COUNT(*) NrOfOrders
FROM Sales.Orders
GROUP BY YEAR(OrderDate)

UNION

SELECT
YEAR(OrderDate),
COUNT(*) NrOfOrders
FROM Sales.OrdersArchive
GROUP BY YEAR(OrderDate)