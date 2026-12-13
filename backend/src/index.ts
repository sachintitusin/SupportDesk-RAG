import { createApp } from "./app.js";
import { config } from "./config.js";
import { ensureAdministratorSeed } from "./auth/authService.js";
import { ensureLlmClient } from "./llm/bootstrap.js";

async function main(): Promise<void> {
  ensureLlmClient();
  await ensureAdministratorSeed(config.adminEmail, config.adminPassword);

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`SupportDesk API listening on port ${config.port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
