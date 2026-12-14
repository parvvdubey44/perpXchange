import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!
});

const prisma = new PrismaClient({ adapter });

async function main() {
    const stocks = [
        { title: "Bitcoin", symbol: "BTC"},
        { title: "Ethereum", symbol: "ETH"},
        { title: "Solana", symbol: "Sol"}
    ]

    for (const stock of stocks) {
        await prisma.stock.upsert({
            where: { symbol: stock.symbol },
            update: {},
            create: stock
        })
    }

    console.log("Seeded stocks ", (stocks.map((s) => s.symbol)).join(", "));
    
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());