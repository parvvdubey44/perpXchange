import { prisma } from "db/client";
import middleware from "./auth/auth.middleware";
import { Router } from "express";
import { Decimal } from "@prisma/client/runtime/client";

const router = Router();

router.get("/position/open/:marketId", middleware, async (req, res) => {
  const { marketId } = req.params;

  if (!marketId || Array.isArray(marketId))
    return res.json({ message: "marketId is an array, pass a single string" });

  const posi = await prisma.position.findFirst({
    where: {
      userId: req.user.id,
      assetId: marketId,
      status: "OPEN",
    },
  });

  if (!posi) return res.json({ message: "No such posi found!" });

  return res.json({
    message: "posi fetched successfully !",
    posi,
  });
});

router.get("/position/closed/:marketId", middleware, async (req, res) => {
  const { marketId } = req.params;

  if (!marketId || Array.isArray(marketId))
    return res.json({ message: "marketId is an array, pass a single string" });

  const positions = await prisma.position.findMany({
    where: {
      userId: req.user.id,
      assetId: marketId,
      status: "CLOSED",
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (positions.length === 0)
    return res.json({ message: "No such position found!" });

  return res.json({
    message: "posi fetched successfully !",
    positions,
  });
});

export default router;
