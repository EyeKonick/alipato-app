"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { required, text } from "@/lib/server/form-data";
import { actor, notify, personName, postDiscord } from "@/lib/server/notify";
import { PROJECT_STATUSES } from "@/lib/types";

export type FormState = { error?: string };

const url = (v: string | null) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v);

export async function saveProject(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const status = required(fd, "status");
  const row = {
    client_id: required(fd, "client_id"),
    name: required(fd, "name"),
    kind: fd.get("kind") === "demo" ? "demo" : "production",
    status: PROJECT_STATUSES.some((s) => s.value === status) ? status : "planning",
    demo_url: url(text(fd, "demo_url")),
    live_url: url(text(fd, "live_url")),
    domain: text(fd, "domain"),
    host: text(fd, "host"),
    repo_url: url(text(fd, "repo_url")),
    start_date: text(fd, "start_date"),
    launch_date: text(fd, "launch_date"),
    notes: text(fd, "notes"),
  };
  if (!row.client_id) return { error: "Choose a client." };
  if (!row.name) return { error: "Project name is required." };
  const members = fd.getAll("members").map(String).filter(Boolean);

  const supabase = await createClient();
  let projectId = id;
  if (id) {
    const { data: saved, error } = await supabase.from("projects").update(row).eq("id", id).select("id");
    if (error) return { error: error.message };
    if (!saved?.length) return { error: "This project no longer exists, or you can't edit it." };
  } else {
    const { data, error } = await supabase.from("projects").insert(row).select("id").single();
    if (error) return { error: error.message };
    projectId = data.id;
  }
  const { data: before } = await supabase.from("project_members").select("member_id").eq("project_id", projectId!);
  const added = members.filter((m) => !(before ?? []).some((b) => b.member_id === m));
  await supabase.from("project_members").delete().eq("project_id", projectId!);
  if (members.length) {
    await supabase.from("project_members").insert(members.map((m) => ({ project_id: projectId!, member_id: m })));
  }
  if (added.length) await announceAssignment(supabase, projectId!, row.name, row.client_id, added);
  revalidatePath("/projects");
  revalidatePath(`/clients/${row.client_id}`);
  redirect(`/projects/${projectId}`);
}

/** New project members get a bell notification, and the team channel hears who took it on. */
async function announceAssignment(
  supabase: Awaited<ReturnType<typeof createClient>>, projectId: string, name: string, clientId: string, added: string[],
) {
  const [me, { data: client }, { data: people }] = await Promise.all([
    actor(supabase),
    supabase.from("clients").select("company_name").eq("id", clientId).maybeSingle(),
    supabase.from("profiles").select("full_name, email").in("id", added),
  ]);
  const company = client?.company_name ?? "a client";
  const names = (people ?? []).map(personName).join(", ");
  await notify(supabase, {
    to: added,
    actor: me.id,
    note: { kind: "project_assigned", title: `${me.name} added you to ${name} (${company})`, link: `/projects/${projectId}` },
  });
  await postDiscord(supabase, { title: `🧩 ${names} assigned to ${name}`, description: `${company} · by ${me.name}`, link: `/projects/${projectId}` });
}

export async function deleteProject(id: string, clientId: string) {
  const supabase = await createClient();
  await supabase.from("projects").delete().eq("id", id);
  revalidatePath("/projects");
  redirect(`/clients/${clientId}`);
}
