import Redis from "ioredis";
import os from "node:os";
import { randomUUID } from "node:crypto";

const redis = new Redis({ host: "localhost", port: 6379 });
const consumerName = `${os.hostname()}-${randomUUID()}`;

async function workerFunction() {
  try {
    await redis.xgroup("CREATE", "orders:new", "engine", "0", "MKSTREAM");
  } catch (e: any) {
    if (!String(e.message).includes("BUSYGROUP")) throw e;
  }

  while (true) {
    const result: any = await redis.xreadgroup(
      "GROUP", "engine", consumerName,
      "COUNT", "10",
      "BLOCK", "5000",
      "STREAMS", "orders:new", ">"
    );
    if (!result) continue;

    for (const [, messages] of result) {
      for (const [id, fields] of messages) {
        const data = fields[1];
        if (!data) {
          console.error("Missing order data:", id);
          continue;
        }

        try {
          const order = JSON.parse(data);
          order.qty = Number(order.qty);
          order.price = Number(order.price);
          order.margin = Number(order.margin);
          order.leverage = Number(order.leverage);

          console.log("received order:", order);
          await redis.xack("orders:new", "engine", id);
        } catch (err) {
          console.error("Order processing failed:", id, err);
        }
      }
    }
  }
}

workerFunction();