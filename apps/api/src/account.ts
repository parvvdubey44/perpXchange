import { Router } from "express";
import middleware from "./auth/auth.middleware";
import jwt from "jsonwebtoken";
import { Prisma } from "db/client";
import { prisma } from "db/client";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET!;

router.get("/onramp", middleware, async (req, res) => {
  const { amount } = req.body;

  const token = req.headers.authorization?.split(" ")[1]!;
  const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
  const id = payload.userId;

  const user = await prisma.user.findFirst({
    where: {
      id,
    },
  });

  if (!user) return res.json("something went wrong");

  user.avlBalance += amount;

  return res.json({
    message: "balance added succesfully",
    newBalance: user.avlBalance,
  });
});

router.get("/equity/available", middleware, async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1]!;
  const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
  const id = payload.userId;

  const user = await prisma.user.findFirst({
    where: {
      id,
    },
    include: {
      orders: true,
    },
  });

  if (!user) return res.json("something went wrong");

  let locked = new Prisma.Decimal(0);

  user.orders.forEach((e) => {
    locked = locked.plus(e.qty.times(e.price));
  });
});

export default router;
