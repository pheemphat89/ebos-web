"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteCampaignAction } from "../actions/campaign.actions";

export function DeleteCampaignButton({ campaignId, campaignName }: { campaignId: string; campaignName: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      className="border-[var(--color-danger)] text-[var(--color-danger)] hover:bg-[var(--color-danger-subtle)]"
      onClick={() => {
        if (window.confirm(`Delete "${campaignName}"?`)) {
          startTransition(() => deleteCampaignAction(campaignId));
        }
      }}
    >
      {pending ? "Deleting…" : "Delete"}
    </Button>
  );
}
