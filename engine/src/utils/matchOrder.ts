import { BALANCES, ORDERBOOKS, ORDERS, type Balance, type OrderBook, type OrderRecord, type RestingOrder } from "../store/exchange-store";

export function matchOrder(orderId: string, orderbook: OrderBook, type: "bids" | "asks")
{
    let order = ORDERS.get(orderId) as OrderRecord;

    let side = orderbook[type=="bids"?"asks":"bids"];
    let wallet = BALANCES.get(order.userId);
    let requiredQty = order.qty;
    
    let keys = side.keys()

    let completedOrders = [];
    for (let key of keys)
    {
        if (requiredQty == 0 || key>order.price!) break;
        let array = side.get(key) as RestingOrder[];
        for (let i of array)
        {
            if (requiredQty == 0) break;
            let taken_qty = Math.min(i.qty - i.filledQty, requiredQty);

            i.filledQty += taken_qty;
            requiredQty -= taken_qty;

            if (i.filledQty == i.qty)
            {
                i.status = "filled";
                completedOrders.push({ orderId: i.orderId, price: i.price });
            }

            wallet!["USD"]!.locked -= i.price * taken_qty;
            let other_wallet = BALANCES.get(i.userId) as  Record<string, Balance>;
            other_wallet["USD"]!.available += i.price * taken_qty;
        }
    }

    for (let {orderId, price} of completedOrders)
    {
        let arr = side.get(price);
        let idx = arr?.findIndex(x => {
            x.orderId==orderId
        })
        if (!idx || idx == -1)
        {
            throw new Error("Finished order not found in orderbook")
            return;
        }

        arr?.splice(idx, 1);
        // removed from orderbook
    }

    if (requiredQty == 0)
    {
        order.status = "filled";
        return;
    }
    else
    {
        order.status = "partially_filled";
        let order_array = orderbook[type].get(order.price!);
        order.type = "limit";
        let { fills, type: orderType, price, ...rest } = order;
        if (!price) return 
        
        if (!order_array)
        {
            order_array = [{ type: "limit", price , ...rest }]
        }
        else
        {
            order_array.push({ type: "limit", price , ...rest })
        }
    }

    
}