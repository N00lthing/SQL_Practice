SELECT
OrderID,
OrderDate,
LAG(OrderDate) OVER ()
FROM Sales.Orders
