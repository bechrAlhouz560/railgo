"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminLogin, adminLogout, isAdmin } from "@/lib/auth";
import { clearDisruption, setDisruption } from "@/lib/db";
import { getTrain } from "@/lib/network";
import { isValidDate } from "@/lib/time";

export async function login(formData: FormData) {
  const ok = await adminLogin(String(formData.get("password") ?? ""));
  redirect(ok ? "/admin" : "/admin/login?error=1");
}

export async function logout() {
  await adminLogout();
  redirect("/admin/login");
}

export async function applyDisruption(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const trainId = String(formData.get("trainId") ?? "");
  const date = String(formData.get("date") ?? "");
  if (!getTrain(trainId) || !isValidDate(date)) return;
  const delay = Math.min(240, Math.max(0, Math.round(Number(formData.get("delay")) || 0)));
  const cancelled = formData.get("cancelled") === "on";
  const note = String(formData.get("note") ?? "").slice(0, 120);
  if (delay === 0 && !cancelled && !note) clearDisruption(trainId, date);
  else setDisruption({ trainId, date, delay, cancelled, note });
  revalidatePath("/admin");
  revalidatePath("/traffic");
}

export async function clearOne(formData: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  clearDisruption(String(formData.get("trainId") ?? ""), String(formData.get("date") ?? ""));
  revalidatePath("/admin");
  revalidatePath("/traffic");
}
