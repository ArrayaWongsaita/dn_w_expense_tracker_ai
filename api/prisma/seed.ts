import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/persistence/generated/prisma/client.js';
import { buildSeedTransactions } from './seed-data.js';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = '12345678';

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed a production database');
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const passwordHash = await argon2.hash(DEMO_PASSWORD);
    const transactions = buildSeedTransactions(new Date());

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { email: DEMO_EMAIL },
        create: { email: DEMO_EMAIL, passwordHash },
        update: { passwordHash },
        select: { id: true },
      });

      // Only the demo user's rows are replaced; other accounts stay as they are.
      await tx.transaction.deleteMany({ where: { userId: user.id } });
      await tx.transaction.createMany({
        data: transactions.map((transaction) => ({
          ...transaction,
          userId: user.id,
        })),
      });
    });

    console.log(`Seeded ${transactions.length} transactions for ${DEMO_EMAIL}`);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
