import { Router } from "express";
import { z } from "zod";
import { parseInput } from "../../lib/parse-input.js";
import { UPLOAD_PURPOSES, uploadSignature, type UploadPurpose } from "./media-service.js";

const signatureRequestSchema = z.strictObject({
    purpose: z.enum(Object.keys(UPLOAD_PURPOSES) as [UploadPurpose, ...UploadPurpose[]]),
});

/** Mounted under the authenticated admin router. */
export function createMediaRouter(): Router {
    const router = Router();

    router.post("/upload-signature", async (req, res) => {
        const { purpose } = parseInput(signatureRequestSchema, req.body);
        res.json(await uploadSignature(purpose));
    });

    return router;
}
