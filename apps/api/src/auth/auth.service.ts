import bcrypt from "bcrypt";

export async function hashPass(password: string): Promise<string> {
  const hPass = await bcrypt.hash(password, 10);
  return hPass;
}

export async function comparePass(
  password: string,
  hashPass: string,
): Promise<boolean> {
  return bcrypt.compare(password, hashPass);
}
