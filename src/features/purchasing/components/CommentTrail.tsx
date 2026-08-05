"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { addPurchaseCommentAction } from "../actions/purchasing.actions";
import { idlePurchase } from "../actions/state";
import type { PurchaseOrderCommentRow } from "@/database/types/database.types";
import type { Lang } from "@/lib/i18n";

/**
 * The comment trail.
 *
 * Append-only, and deliberately not the purchase order's `note` field.
 * The buyer who wrote "supplier confirmed Friday" and the storeman who
 * later writes "two cartons crushed" are not editing one sentence, they
 * are having a conversation across a fortnight. One field means the
 * second person deletes the first.
 */
export function CommentTrail({
  lang,
  purchaseOrderId,
  comments,
  disabled,
  disabledReason,
}: {
  lang: Lang;
  purchaseOrderId: string;
  comments: PurchaseOrderCommentRow[];
  disabled?: boolean;
  disabledReason?: string;
}) {
  const th = lang === "th";
  const [state, formAction] = useActionState(addPurchaseCommentAction, idlePurchase);
  const [body, setBody] = useState("");

  /**
   * Emptying the box once the comment is posted, so the next one starts
   * blank instead of inviting an accidental duplicate.
   *
   * The textarea is controlled state rather than a ref that gets cleared.
   * A ref would be reaching into the DOM behind React during render, and
   * React is explicit that a value read that way can be stale — the very
   * situation where the box appears empty and posts the old text anyway.
   */
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) setBody("");
  }

  return (
    <div className="space-y-3">
      {comments.length === 0 ? (
        <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
          {th
            ? "ยังไม่มีความคิดเห็น — บันทึกสิ่งที่คุยกับซัพพลายเออร์ หรือปัญหาที่พบตอนรับของไว้ที่นี่"
            : "No comments yet. Record what the supplier said, or what went wrong on the dock."}
        </p>
      ) : (
        <ol className="space-y-2">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-lg px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--muted)" }}
            >
              <div className="flex flex-wrap gap-x-2 text-[10px]" style={{ color: "var(--muted-foreground)" }}>
                <span className="font-medium">{comment.author_email ?? (th ? "ไม่ระบุผู้เขียน" : "unknown author")}</span>
                <span>{comment.created_at.slice(0, 16).replace("T", " ")}</span>
              </div>
              <p className="mt-0.5 whitespace-pre-wrap" style={{ color: "var(--foreground)" }}>
                {comment.body}
              </p>
            </li>
          ))}
        </ol>
      )}

      <form action={formAction} className="space-y-2">
        <input type="hidden" name="purchase_order_id" value={purchaseOrderId} />
        <label htmlFor="po-comment" className="sr-only">
          {th ? "เขียนความคิดเห็น" : "Write a comment"}
        </label>
        <textarea
          id="po-comment"
          name="body"
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={disabled}
          placeholder={
            th
              ? "เช่น ซัพพลายเออร์ยืนยันส่งของที่ขาดวันศุกร์"
              : "e.g. supplier confirmed the balance will ship Friday"
          }
          className="w-full px-3 py-2 rounded-lg border text-sm disabled:opacity-60"
          style={{ backgroundColor: "var(--muted)", borderColor: "var(--border)", color: "var(--foreground)" }}
        />

        {state.error && (
          <p className="rounded-lg px-3 py-2 text-xs" style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}>
            {state.error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <PostButton lang={lang} disabled={disabled} />
          {disabled && disabledReason && (
            <span className="text-xs" style={{ color: "#b45309" }}>
              {disabledReason}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

function PostButton({ lang, disabled }: { lang: Lang; disabled?: boolean }) {
  const { pending } = useFormStatus();
  const th = lang === "th";
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="h-9 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: "var(--primary)" }}
    >
      {pending ? (th ? "กำลังบันทึก…" : "Posting…") : th ? "บันทึกความคิดเห็น" : "Post comment"}
    </button>
  );
}
