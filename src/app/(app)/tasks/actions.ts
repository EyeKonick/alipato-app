"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formatDate } from "@/lib/format";
import { required, text } from "@/lib/server/form-data";
import { notify, personName, postDiscord } from "@/lib/server/notify";
import { createClient } from "@/lib/supabase/server";
import { PRIORITIES, TASK_STATUSES } from "@/lib/types";

export type FormState = { error?: string };

async function session() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: me } = await supabase.from("profiles").select("full_name, email").eq("id", user!.id).single();
  return { supabase, userId: user!.id, myName: personName(me) };
}

function refresh(id?: string) {
  revalidatePath("/tasks");
  revalidatePath("/");
  if (id) revalidatePath(`/tasks/${id}`);
}

export async function saveTask(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  const priority = required(fd, "priority");
  const status = required(fd, "status");
  const row = {
    title: required(fd, "title"),
    description: text(fd, "description"),
    assignee_id: text(fd, "assignee_id"),
    due_date: text(fd, "due_date"),
    priority: PRIORITIES.some((p) => p.value === priority) ? priority : "normal",
    client_id: text(fd, "client_id"),
    project_id: text(fd, "project_id"),
  };
  if (!row.title) return { error: "Give the task a title." };
  if (row.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(row.due_date)) return { error: "Check the due date." };

  const { supabase, userId, myName } = await session();
  let taskId = id;
  let previousAssignee: string | null = null;
  if (id) {
    const { data: before } = await supabase.from("tasks").select("assignee_id").eq("id", id).single();
    previousAssignee = before?.assignee_id ?? null;
    const { data: saved, error } = await supabase.from("tasks").update(row).eq("id", id).select("id");
    if (error) return { error: error.message };
    if (!saved?.length) return { error: "This task no longer exists, or you can't edit it." };
  } else {
    const st = TASK_STATUSES.some((s) => s.value === status) ? status : "todo";
    const { data, error } = await supabase
      .from("tasks")
      .insert({ ...row, status: st, created_by: userId, completed_at: st === "done" ? new Date().toISOString() : null })
      .select("id")
      .single();
    if (error) return { error: error.message };
    taskId = data.id;
  }

  if (row.assignee_id && row.assignee_id !== previousAssignee && row.assignee_id !== userId) {
    const { data: who } = await supabase.from("profiles").select("full_name, email").eq("id", row.assignee_id).single();
    await notify(supabase, {
      to: [row.assignee_id],
      actor: userId,
      note: {
        kind: "task_assigned",
        title: `${myName} assigned you: ${row.title}`,
        body: row.due_date ? `Due ${formatDate(row.due_date)}` : null,
        link: `/tasks/${taskId}`,
      },
    });
    await postDiscord(supabase, {
      title: `📌 ${myName} assigned “${row.title}” to ${personName(who)}`,
      description: [row.priority !== "normal" && `Priority: ${row.priority}`, row.due_date && `Due ${formatDate(row.due_date)}`].filter(Boolean).join(" · ") || null,
      link: `/tasks/${taskId}`,
    });
  }
  refresh(taskId!);
  redirect(`/tasks/${taskId}`);
}

export async function setTaskStatus(id: string, status: string) {
  if (!TASK_STATUSES.some((s) => s.value === status)) return;
  const { supabase, userId, myName } = await session();
  const { data: t } = await supabase
    .from("tasks")
    .update({ status, completed_at: status === "done" ? new Date().toISOString() : null })
    .eq("id", id)
    .select("title, created_by, assignee_id")
    .single();
  if (t && status === "done") {
    await notify(supabase, {
      to: [t.created_by, t.assignee_id].filter(Boolean) as string[],
      actor: userId,
      note: { kind: "task_done", title: `${myName} finished: ${t.title}`, link: `/tasks/${id}` },
    });
  }
  refresh(id);
}

export async function setTaskStatusForm(id: string, fd: FormData) {
  await setTaskStatus(id, String(fd.get("status")));
}

export async function addComment(taskId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const body = required(fd, "body");
  if (!body) return { error: "Write a comment first." };
  const { supabase, userId, myName } = await session();
  const { error } = await supabase.from("task_comments").insert({ task_id: taskId, author_id: userId, body });
  if (error) return { error: error.message };
  const { data: t } = await supabase.from("tasks").select("title, created_by, assignee_id").eq("id", taskId).single();
  if (t) {
    await notify(supabase, {
      to: [t.created_by, t.assignee_id].filter(Boolean) as string[],
      actor: userId,
      note: { kind: "task_comment", title: `${myName} commented on: ${t.title}`, body: body.slice(0, 140), link: `/tasks/${taskId}` },
    });
  }
  refresh(taskId);
  return {};
}

export async function deleteComment(commentId: string, taskId: string) {
  const { supabase, userId } = await session();
  await supabase.from("task_comments").delete().eq("id", commentId).eq("author_id", userId);
  refresh(taskId);
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  await supabase.from("tasks").delete().eq("id", id);
  refresh();
  redirect("/tasks");
}
