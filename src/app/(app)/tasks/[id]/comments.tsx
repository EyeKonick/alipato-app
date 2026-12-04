"use client";
import { useActionState, useEffect, useRef } from "react";
import { FormError, SubmitButton, Textarea } from "@/components/form";
import { addComment, type FormState } from "../actions";

export function CommentForm({ taskId }: { taskId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addComment.bind(null, taskId), {});
  const ref = useRef<HTMLFormElement>(null);
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && !state.error) ref.current?.reset();
    wasPending.current = pending;
  }, [pending, state.error]);
  return (
    <form ref={ref} action={action} className="space-y-2">
      <FormError error={state.error} />
      <label className="sr-only" htmlFor="comment-body">Comment</label>
      <Textarea
        id="comment-body"
        name="body"
        rows={3}
        placeholder="Write an update or question… (Ctrl+Enter to send)"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
        }}
      />
      <SubmitButton pendingText="Posting…">Post comment</SubmitButton>
    </form>
  );
}
