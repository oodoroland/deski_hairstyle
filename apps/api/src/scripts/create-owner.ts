import { createOwner } from "../modules/auth/owner-service.js";
import { promptOwnerCredentials, runCli } from "./owner-cli.js";

// Usage: pnpm --filter @deski/api owner:create   (production: node dist/scripts/create-owner.js)
runCli(async () => {
    const credentials = await promptOwnerCredentials("Password (min 12 characters)");
    const owner = await createOwner(credentials);
    return `Owner created: ${owner.email}`;
});
