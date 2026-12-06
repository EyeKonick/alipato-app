"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export type LoginState = { error?: string };

// Supabase signs in by email, so each username maps to an address on our own
// domain. No mail is ever sent to it: accounts are created in the Supabase
// dashboard with "Auto Confirm User" ticked.
const USERNAME_DOMAIN = "alipatosolutions.com";

function toLoginEmail(username: string) {
  const u = username.trim().toLowerCase();
  return u.includes("@") ? u : `${u}@${USERNAME_DOMAIN}`;
}

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!supabaseConfigured) return { error: "Supabase is not configured yet (.env.local)." };
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");
  if (!username || !password) return { error: "Enter your username and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: toLoginEmail(username), password });
  if (error) return { error: "Wrong username or password." };
  redirect(safeNext(next));
}

// Only paths on this app. Browsers read "\" as "/", so "/\evil.com" would leave the site.
// The check runs again on the cleaned-up path: "/.//evil.com" becomes "//evil.com" once
// the URL parser removes the dot, and "//evil.com" is another site.
function safeNext(next: string) {
  const isLocal = (p: string) => p.startsWith("/") && !p.startsWith("//") && !/[\\\u0000-\u001f]/.test(p);
  if (!isLocal(next)) return "/";
  try {
    const url = new URL(next, "http://app.local");
    const path = url.pathname + url.search + url.hash;
    return url.origin === "http://app.local" && isLocal(path) ? path : "/";
  } catch {
    return "/";
  }
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
