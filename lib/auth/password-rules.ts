import { z } from "zod";

export const PASSWORD_MIN = 8;

/** The first ones anybody tries: refused. */
const COMMON = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "87654321",
  "00000000",
  "11111111",
  "password",
  "azertyui",
  "azerty123",
  "qwertyui",
  "motdepasse",
  "jobradar",
  "jobradar123",
]);

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN, { error: `Au moins ${PASSWORD_MIN} caractères.` })
  .max(72, { error: "72 caractères au plus." })
  .refine((v) => !COMMON.has(v.toLowerCase()) && new Set(v).size > 2, {
    error: "Ce mot de passe est trop facile à deviner. Choisis-en un autre.",
  });
