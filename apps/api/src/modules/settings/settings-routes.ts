import { Router } from "express";
import { parseInput } from "../../lib/parse-input.js";
import { uploadResultSchema } from "../media/media-schemas.js";
import { settingsUpdateSchema } from "./settings-schemas.js";
import { getSettings, setLogo, updateSettings } from "./settings-service.js";

/** Mounted under the authenticated admin router. */
export function createSettingsRouter(): Router {
    const router = Router();

    router.get("/", async (_req, res) => {
        res.json({ settings: await getSettings() });
    });

    router.patch("/", async (req, res) => {
        const changes = parseInput(settingsUpdateSchema, req.body);
        res.json({ settings: await updateSettings(changes) });
    });

    router.put("/logo", async (req, res) => {
        const upload = parseInput(uploadResultSchema, req.body);
        res.json({ settings: await setLogo(upload) });
    });

    router.delete("/logo", async (_req, res) => {
        res.json({ settings: await setLogo(null) });
    });

    return router;
}
