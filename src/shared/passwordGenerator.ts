import { randomInt } from "node:crypto";

const CHAR_SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  special: "!@#$%^&*()_+-=[]{}|;:,.<>?"
};

export type CharacterSetKey = keyof typeof CHAR_SETS;

export function buildPool(keys: CharacterSetKey[]): string {
  return keys.map(k => CHAR_SETS[k]).join("");
}

export function generatePassword(length: number, pool: string): string {
  if (length <= 0) {
    throw new Error("Password length must be greater than 0.");
  }
  if (pool.length === 0) {
    throw new Error("At least one character set must be selected.");
  }

  let password = "";
  for (let i = 0; i < length; i++) {
    password += pool[randomInt(pool.length)];
  }
  return password;
}
