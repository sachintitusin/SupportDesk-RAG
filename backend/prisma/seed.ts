import "dotenv/config";
import { config } from "../src/config.js";
import { ensureAdministratorSeed } from "../src/auth/authService.js";
import { prisma } from "../src/prisma.js";

async function main(): Promise<void> {
  await ensureAdministratorSeed(config.adminEmail, config.adminPassword);
  console.log(`Administrator ready: ${config.adminEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
