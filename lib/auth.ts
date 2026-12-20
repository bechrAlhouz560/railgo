import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const secret = () => process.env.ADMIN_PASSWORD ?? "admin";
const token = () => createHmac("sha256", secret()).update("railgo-admin").digest("hex");

export async function isAdmin() {
  const v = (await cookies()).get("rg_admin")?.value ?? "";
  const t = token();
  return v.length === t.length && timingSafeEqual(Buffer.from(v), Buffer.from(t));
}

export async function adminLogin(password: string) {
  const a = Buffer.from(password);
  const b = Buffer.from(secret());
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  (await cookies()).set("rg_admin", token(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
  return true;
}

export async function adminLogout() {
  (await cookies()).delete("rg_admin");
}
