import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Plain lookup, not env(): generate/postinstall must work before .env exists.
    // CLI commands that need the URL will report a clear error if it is absent.
    url: process.env.DATABASE_URL ?? "",
  },
});
