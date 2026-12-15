import jwt from "jsonwebtoken";
import express from "express";
import { prisma } from "db/client";
import type {
  Order,
  Position,
} from "../../../../packages/db/generated/prisma/client";
import type { Decimal } from "@prisma/client/runtime/client";

const JWT_SECRET = process.env.JWT_SECRET!;

export interface User {
  id: string;
  username: string;
  password: string;
  avlBalance: Decimal;
  lockBalance: Decimal;
  positions: Position[];
  orders: Order[];
}

const middleware: express.RequestHandler = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      message: "token missing",
    });

    return;
  }

  try {
    const parsedToken = authHeader.split(" ")[1]!;
    const decoded = jwt.verify(parsedToken, JWT_SECRET) as { userId: string };

    const user = await prisma.user.findFirst({
      where: {
        id: decoded.userId,
      },
      include: {
        positions: true,
        orders: true,
      },
    });

    if (!user)
      return res.json({
        message: "user no longer exists!",
      });

    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({
      message: "invalid token",
    });
  }
};

export default middleware;
