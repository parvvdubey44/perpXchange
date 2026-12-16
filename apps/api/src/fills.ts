import { prisma } from "db/client";
import middleware from "./auth/auth.middleware";
import { Router } from "express";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET!;

// GET /fills (where buyOrder.userId or sellOrder.userId matches)

router.get("/", middleware, async (req, res) => {
  const fills = prisma.fill.findMany({
    where: {
      OR: [
        { buyOrder: { userId: req.user.id } },
        { sellOrder: { userId: req.user.id } },
      ],
    },
    orderBy: { createdAt: "desc" },
  });

  return res.json({ message: "fills fetched successfully", fills });
});

export default router;
