import { resetOwnerPassword } from "../modules/auth/owner-service.js";
import { promptOwnerCredentials, runCli } from "./owner-cli.js";

// Usage: pnpm --filter @deski/api owner:reset-password   (production: node dist/scripts/reset-owner-password.js)
runCli(async () => {
    const credentials = await promptOwnerCredentials("New password (min 12 characters)");
    const { revokedSessions } = await resetOwnerPassword(credentials);
    return `Password updated for ${credentials.email}. Signed out of ${revokedSessions} session(s).`;
});
