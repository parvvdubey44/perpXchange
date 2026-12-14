import { PrismaClient, Prisma } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
     connectionString : process.env.DATABASE_URL
});

export { Prisma };

export const prisma = new PrismaClient({
    adapter,
});