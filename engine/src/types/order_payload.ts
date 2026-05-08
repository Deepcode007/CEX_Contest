import zod from "zod";

export const create_order_schema = zod
    .object({
        userId: zod.string(),
        type: zod.enum(["limit", "market"]),
        side: zod.enum(["buy", "sell"]),
        symbol: zod.string(),
        price: zod.number().nullable(),
        qty: zod.number(),
    })
    .superRefine((data, ctx) => {
        if (data.type == "limit" && !data.price) {
            ctx.addIssue({
                code: zod.ZodIssueCode.custom,
                message: "Limit order needs Price",
                path: ["price"],
            });
        }
    });
