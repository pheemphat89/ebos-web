"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createCampaignAction, updateCampaignAction, type CampaignFormState } from "../actions/campaign.actions";

interface CampaignFormProps {
  campaign?: {
    id: string;
    name: string;
    channel: string;
    start_date: string;
    end_date: string | null;
    budget: number;
    spend: number;
    attributed_revenue: number;
  };
}

const initialState: CampaignFormState = { error: null };

export function CampaignForm({ campaign }: CampaignFormProps) {
  const action = campaign ? updateCampaignAction.bind(null, campaign.id) : createCampaignAction;
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-4">
      <Field label="Campaign name *" htmlFor="name">
        <Input id="name" name="name" defaultValue={campaign?.name} placeholder="e.g. Songkran Sale" required />
      </Field>

      <Field label="Channel *" htmlFor="channel">
        <Input id="channel" name="channel" defaultValue={campaign?.channel} placeholder="e.g. Facebook Ads, Google, TikTok" required />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Start date *" htmlFor="start_date">
          <Input id="start_date" name="start_date" type="date" defaultValue={campaign?.start_date} required />
        </Field>
        <Field label="End date" htmlFor="end_date">
          <Input id="end_date" name="end_date" type="date" defaultValue={campaign?.end_date ?? ""} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Budget (฿)" htmlFor="budget">
          <Input id="budget" name="budget" type="number" step="0.01" min="0" defaultValue={campaign?.budget ?? ""} placeholder="0.00" />
        </Field>
        <Field label="Spend (฿)" htmlFor="spend">
          <Input id="spend" name="spend" type="number" step="0.01" min="0" defaultValue={campaign?.spend ?? ""} placeholder="0.00" />
        </Field>
        <Field label="Attributed revenue (฿)" htmlFor="attributed_revenue">
          <Input
            id="attributed_revenue"
            name="attributed_revenue"
            type="number"
            step="0.01"
            min="0"
            defaultValue={campaign?.attributed_revenue ?? ""}
            placeholder="0.00"
          />
        </Field>
      </div>

      {state.error && (
        <p className="rounded-[var(--radius-sm)] bg-[var(--color-danger-subtle)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {state.error}
        </p>
      )}

      <SubmitButton isEdit={Boolean(campaign)} />
    </form>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-semibold text-[var(--color-ink)]">
        {label}
      </label>
      {children}
    </div>
  );
}

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="brand" disabled={pending} className="self-start">
      {pending ? "Saving…" : isEdit ? "Save changes" : "Create campaign"}
    </Button>
  );
}
