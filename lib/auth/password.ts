import { compare, hash } from "bcryptjs";

export const BCRYPT_COST = 12; // brief §5

export const hashPassword = (password: string) => hash(password, BCRYPT_COST);

// A real cost-12 hash of a random string. Comparing against it when the user
// doesn't exist keeps response timing the same, so timing can't reveal which
// emails have accounts.
const DUMMY_HASH = "$2b$12$tG8yXiKmcxE3s35ZjVBW.e5vJBWSHpvGNTHom.Indp0QTwPDV9n2a";

export async function verifyPassword(password: string, passwordHash: string | null | undefined): Promise<boolean> {
  if (!passwordHash) {
    await compare(password, DUMMY_HASH);
    return false;
  }
  return compare(password, passwordHash);
}
