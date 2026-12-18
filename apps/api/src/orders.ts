import { prisma } from "db/client";
import middleware from "./auth/auth.middleware";
import { Router } from "express";
import { Decimal } from "@prisma/client/runtime/client";
import { redis } from "../src/redis";
import { createClient } from "redis";

const client = createClient();
const router = Router();

const JWT_SECRET = process.env.JWT_SECRET!;

const orderbook = {
  averagePrice: 100,
  lastTradedPrice: 100,
};

router.post("/", middleware, async (req, res) => {
  const { action, assetId, qty, type, price, leverage } = req.body;

  const user = req.user;
  const userId = user.id;
  const numQty = Number(qty);
  const numLeverage = Number(leverage);

  if (!action || !numQty || !assetId) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  let margin, execPrice;

  const posArr = user.positions;
  if (!posArr) return res.send("error occured in fetching positions");

  // const exists = posArr.find((a) => a.assetId === assetId)

  const asset = await prisma.stock.findFirst({
    where: {
      id: assetId,
    },
  });
  if (!asset) return res.send("no such stock present");

  if (type !== "LIMIT") {
    execPrice = orderbook.lastTradedPrice;
  } else {
    if (!price)
      return res.json({ message: "you need to set a price for limit orders" });
    execPrice = price;
  }

  //console.log("type:", type, "execPrice:", execPrice);

  if (action === "buy") {
    if (type === "LIMIT") {
      if (!price) {
        return res.json({
          message: "you need to set a price for limit orders",
        });
      }
      margin = (qty * price) / leverage;
    }
    //Position update hone ke sath-sath Order table mein ek row banegi jiska status FILLED mark hoga.
    else {
      margin = (numQty * orderbook.lastTradedPrice) / leverage;
    }

    if (user.avlBalance.lessThan(margin))
      return res.json(
        "you do not have sufficient balance to make this purchase",
      );
  } else {
    //logic of selling the stock
    if (type === "LIMIT") {
      margin = (qty * price) / leverage;
      if (user.avlBalance.lessThan(margin))
        return res.json({ message: "not sufficient balance for this order" });
    } else {
      margin = (qty * orderbook.lastTradedPrice) / leverage;

      if (user.avlBalance.lessThan(margin))
        return res.json({
          message: "you dont have sufficient balance to make this order!",
        });
    }
  }

  const decQty = new Decimal(qty);
  const decPrice = new Decimal(execPrice);
  const decLeverage = new Decimal(leverage);
  const decMargin = decQty.times(decPrice).dividedBy(decLeverage);

  const [order] = await prisma.$transaction([
    prisma.order.create({
      data: {
        userId,
        assetId,
        type,
        qty: decQty,
        price: decPrice,
        margin: decMargin,
        leverage: decLeverage,
        side: action === "buy" ? "LONG" : "SHORT",
      },
    }),

    prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        avlBalance: { decrement: decMargin },
        lockBalance: { increment: decMargin },
      },
    }),
  ]);

  const orderEvent = {
    orderId: order.id,
    userId: order.userId,
    assetId: order.assetId,
    side: order.side,
    type,
    qty: numQty,
    price: execPrice,
    margin: decMargin.toString(),
    leverage: numLeverage,
    createdAt: order.createdAt.toISOString(),
  };

  const result = await redis.xadd(
    "orders:new",
    "*",
    "data",
    JSON.stringify(orderEvent),
  );

  return res.status(201).json({
    message: "order has been placed",
    order,
  });
});

router.delete("/:orderId", middleware, async (req, res) => {
  const { orderId } = req.params;
  if (!orderId || Array.isArray(orderId)) return res.send("orderId required !");
  const user = req.user;
  const id = user.id;

  let refundMargin: Decimal = new Decimal(0),
    filledQty: Decimal = new Decimal(0);

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
    },
    include: {
      buyFills: true,
      sellFills: true,
    },
  });
  if (!order) return res.send("no such order exists");

  if (order.userId !== id)
    return res.json({ message: "the order does not belong to you , the user" });

  const fills = order.side === "LONG" ? order.buyFills : order.sellFills;
  const filled = fills.forEach((e) => {
    filledQty = filledQty.plus(e.quantity);
  });

  if (order.status === "FILLED")
    return res.json("order cant be placed as it has been fulfilled");
  else if (order.status === "CANCELLED") {
    return res.json({ message: "the order has already been cancelled" });
  } else if (order.status === "OPENED") {
    refundMargin = order.qty.times(order.price).dividedBy(order.leverage);
  } else if (order.status === "PARTIALLY_FILLED") {
    const remainingQty = order.qty.minus(filledQty);
    refundMargin = remainingQty.times(order.price).dividedBy(order.leverage);
  }

  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id },
        data: {
          avlBalance: { increment: refundMargin },
          lockBalance: { decrement: refundMargin },
        },
      }),

      prisma.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      }),
    ]);

    const assetId = order.assetId;

    const dltOrder = {
      orderId,
      id,
      assetId,
    };

    const result = await redis.xadd(
      "orders:cancel",
      "*",
      "data",
      JSON.stringify(dltOrder),
    );
    return res.json({
      message: "order deleted",
    });
  } catch (err) {
    return res.json({
      message: "failed to cancel order, transaction rolled back",
    });
  }
});

router.get("/open/:marketId", middleware, async (req, res) => {
  const { marketId } = req.params;

  if (Array.isArray(marketId))
    return res.json({ message: "marketId is an array, pass a single string" });

  const order = await prisma.order.findMany({
    where: {
      userId: req.user.id,
      assetId: marketId,
      status: { in: ["OPENED", "PARTIALLY_FILLED"] },
    },
  });

  if (!order) return res.json({ message: "No such order found!" });

  return res.json({
    message: "order fetched successfully !",
    order,
  });
});

router.get("/:marketId", middleware, async (req, res) => {
  const { marketId } = req.params;

  if (Array.isArray(marketId))
    return res.json({ message: "marketId is an array, pass a single string" });

  const order = await prisma.order.findMany({
    where: {
      userId: req.user.id,
      assetId: marketId,
    },
  });

  if (!order) return res.json({ message: "No such order found!" });

  return res.json({
    message: "order fetched successfully !",
    order,
  });
});

export default router;
