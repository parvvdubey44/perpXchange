import { Router } from "express";
import { prisma } from "../../../packages/db/src/index";

const router = Router();

router.get("/", async (req, res) => {
  const assets = await prisma.stock.findMany({
    select: { id: true, symbol: true, title: true },
  });

  res.status(201).json(assets);
});

export default router;
