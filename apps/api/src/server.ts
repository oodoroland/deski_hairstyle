import express from "express"
import { prisma } from "./lib/prisma.js";

const app = express()
const PORT = Number(process.env.PORT) || 4000;

app.use(express.json())

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", service: "deski-api" })
})

async function startServer() {
    try {
        await prisma.$connect();
        console.log("Database connected successfully");

        const server = app.listen(PORT, () => {
            console.log(`API running on port ${PORT}`)
        })

        const shutdown = async (signal: string) => {
            console.log(`${signal} received. Shutting down...`);

            server.close(async () => {
                await prisma.$disconnect();
                console.log("Database disconnected successfully");
                process.exit(0);
            })
        } 

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));



    } catch (error) {
        console.error("Failed to start API:", error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

startServer()