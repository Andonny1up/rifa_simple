import crypto from "crypto";
import { promisify } from "util";
import type { IPasswordHasher } from "@/application/ports/IPasswordHasher";

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

export class ScryptPasswordHasher implements IPasswordHasher {
  async hash(plainPassword: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = (await scryptAsync(plainPassword, salt, KEY_LENGTH)) as Buffer;
    return `${salt}:${derivedKey.toString("hex")}`;
  }

  async verify(plainPassword: string, storedHash: string): Promise<boolean> {
    const [salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) return false;
    const keyBuffer = Buffer.from(keyHex, "hex");
    const derivedKey = (await scryptAsync(plainPassword, salt, KEY_LENGTH)) as Buffer;
    if (keyBuffer.length !== derivedKey.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  }
}
