import { PrismaClient } from "@prisma/client";
const state = globalThis as typeof globalThis & { modulePassDb?: PrismaClient };
export const db = state.modulePassDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") state.modulePassDb = db;
