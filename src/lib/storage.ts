import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const directory = resolve(process.env.PRIVATE_STORAGE_DIR ?? "private");
export const digest = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
function location(key: string) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("Invalid storage key");
  return resolve(directory, key);
}
export const storage = {
  async put(data: Buffer) {
    const key = digest(data);
    await mkdir(directory, { recursive: true });
    try {
      await writeFile(location(key), data, { flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    return key;
  },
  get(key: string) {
    return readFile(location(key));
  },
};
