import { sendResponse, type EngineRequest, type EngineResponse } from "..";
import { BALANCES, ORDERBOOKS, ORDERS, type Balance, type OrderBook, type OrderRecord } from "../store/exchange-store";
import { create_order_schema } from "../types/order_payload";
import { matchOrder } from "../utils/matchOrder";

export async function createOrderhandler(message: EngineRequest): Promise<EngineResponse | Error>
{
    let result = create_order_schema.safeParse(message.payload);

    if (!result.success)
    {
        return new Error("Invalid Schema");
    }
    
    let payload = result.data;
    
    if (!ORDERBOOKS.has(payload.symbol))
    {
        return new Error("Asset not found");
    }

    if (payload.type == "limit")
    {
        if (payload.price==null  || payload.price==undefined)
        {
            return new Error("Price required for limit order");
        }

        let obj:OrderRecord = {
            orderId: crypto.randomUUID(),
            ...payload,
            filledQty: 0,
            status: "partially_filled",
            createdAt: Date.now(),
            fills: []
        }
        ORDERS.set(obj.orderId, obj);
        let wallet = BALANCES.get(payload.userId);
        if (!wallet || !wallet[payload.symbol])
        {
            let payload_wallet:Balance = {
                available: 10000, // 100 Dollars
                locked:0
            }
            wallet = {
                [payload.symbol]: payload_wallet as Balance
            } as Record<string, Balance>;
            BALANCES.set(payload.userId, wallet)
        }
        
        let type = (payload.side=="buy"? "bids":"asks") as "bids"|"asks";
        let asset_orderbook = ORDERBOOKS.get(payload.symbol) as OrderBook;
        if (wallet["USD"]!.available <= payload.price! * payload.qty)
        {
            return new Error("Insufficient balance");
        }
        wallet["USD"]!.available -= payload.price! * payload.qty;
        wallet["USD"]!.locked += payload.price! * payload.qty;
        matchOrder(obj.orderId, asset_orderbook, type);

        return {
            correlationId: message.correlationId,
            ok: true,
            data: ORDERS.get(obj.orderId)
        }
    }
    else if (payload.type == "market")
    {
        
    }

    
}