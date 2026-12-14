import dotenv from "dotenv";
dotenv.config({
  path: "../../.env",
});

import jwt from "jsonwebtoken";
import "prisma/config";
import "dotenv/config";
import { comparePass, hashPass } from "./auth.service";

const JWT_SECRET = process.env.JWT_SECRET!;
import { prisma } from "db/client";

export const signup = async (req: any, res: any) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.json({ message: "username and password are required" });
  const hashedPass = await hashPass(password);

  const already = await prisma.user.findFirst({
    where: {
      username,
    },
  });
  if (already)
    return res.json({
      message: "username already exists!",
    });

  const user = await prisma.user.create({
    data: {
      username: username,
      password: hashedPass,
      avlBalance: 0,
      lockBalance: 0,
    },
  });

  return res.json({
    message: "user was created",
    user: {
      id: user.id,
      username: user.username,
    },
  });
};

export const signin = async (req: any, res: any) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.json({ message: "username and password are required" });

  const user = await prisma.user.findFirst({
    where: {
      username,
    },
  });
  if (!user) {
    return res.status(401).send("invalid username or password!");
  }

  const compare = await comparePass(password, user.password);
  if (!compare)
    return res.status(401).json({
      message: "invalid username or password",
    });

  const token = jwt.sign(
    {
      userId: user.id,
    },
    JWT_SECRET,
    {
      expiresIn: "7d",
    },
  );

  res.json({
    message: "logged in succesfully",
    token,
  });
};
