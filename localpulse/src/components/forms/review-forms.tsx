"use client";

import { useState } from "react";
import { ActionForm, Field, SubmitButton, useFormState } from "@/components/action-form";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { addReview, importCsv, generateDraft, saveResponse, generateFreeformDraft } from "@/actions/reviews";
import { CopyButton } from "@/components/copy-button";

type Msgs = Record<string, string>;

export function AddReviewForm({ msgs, l, locations }: { msgs: Msgs; locations: { id: string; name: string }[]; l: { author: string; rating: string; date: string; text: string; location: string; submit: string; optional: string; saving: string } }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ActionForm action={addReview} msgs={msgs} resetOnSuccess className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="rating" label={l.rating}>
          <Select defaultValue="5" required>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
          </Select>
        </Field>
        <Field name="reviewDate" label={l.date}><Input type="date" max={today} defaultValue={today} required /></Field>
        <Field name="authorName" label={`${l.author} (${l.optional})`}><Input maxLength={120} /></Field>
      </div>
      {locations.length > 1 && (
        <Field name="locationId" label={l.location}>
          <Select defaultValue="">
            <option value="">—</option>
            {locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
          </Select>
        </Field>
      )}
      <Field name="content" label={`${l.text} (${l.optional})`}><Textarea maxLength={5000} rows={4} /></Field>
      <SubmitButton pendingText={l.saving}>{l.submit}</SubmitButton>
    </ActionForm>
  );
}

function CsvResult({ template }: { template: string }) {
  const { state } = useFormState();
  if (!state?.ok || !state.data) return null;
  return <p className="text-sm text-muted">{template.replace("{imported}", String(state.data.imported)).replace("{skipped}", String(state.data.skipped))}</p>;
}

export function CsvImportForm({ msgs, l }: { msgs: Msgs; l: { help: string; placeholder: string; submit: string; result: string; saving: string } }) {
  return (
    <ActionForm action={importCsv} msgs={msgs} resetOnSuccess className="space-y-3">
      <p className="text-sm text-muted">{l.help}</p>
      <input type="file" name="file" accept=".csv,text/csv" className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-sm" />
      <Textarea name="csv" rows={4} placeholder={l.placeholder} className="font-mono text-xs" aria-label="CSV" />
      <SubmitButton variant="outline" pendingText={l.saving}>{l.submit}</SubmitButton>
      <CsvResult template={l.result} />
    </ActionForm>
  );
}

type AiLabels = {
  tone: string; tones: Record<string, string>; language: string; languages: Record<string, string>;
  instructions: string; instructionsHint: string; generate: string; generating: string; usage: string; warnings: Record<string, string>;
};

function AiControls({ l, defaultLanguage }: { l: AiLabels; defaultLanguage: string }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field name="tone" label={l.tone}>
          <Select defaultValue="professional">
            {Object.entries(l.tones).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field name="language" label={l.language}>
          <Select defaultValue={defaultLanguage}>
            {Object.entries(l.languages).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
      </div>
      <Field name="instructions" label={l.instructions} hint={l.instructionsHint}><Input maxLength={500} /></Field>
    </>
  );
}

function AiFeedback({ l }: { l: AiLabels }) {
  const { state } = useFormState();
  if (!state?.ok || !state.data) return null;
  const warnings = (state.data.warnings as string[] | undefined) ?? [];
  return (
    <div className="space-y-2">
      {warnings.map((w) => <Alert key={w} tone="warn">{l.warnings[w] ?? w}</Alert>)}
      <p className="text-xs text-muted">{l.usage.replace("{used}", String(state.data.used)).replace("{limit}", String(state.data.limit))}</p>
    </div>
  );
}

export function GenerateDraftForm({ msgs, reviewId, l, defaultLanguage }: { msgs: Msgs; reviewId: string; l: AiLabels; defaultLanguage: string }) {
  return (
    <ActionForm action={generateDraft} msgs={msgs} className="space-y-3">
      <input type="hidden" name="reviewId" value={reviewId} />
      <AiControls l={l} defaultLanguage={defaultLanguage} />
      <SubmitButton pendingText={l.generating}>{l.generate}</SubmitButton>
      <AiFeedback l={l} />
    </ActionForm>
  );
}

export function ResponseEditor({ msgs, reviewId, responseId, initial, l }: { msgs: Msgs; reviewId: string; responseId?: string; initial?: string; l: { draft: string; save: string; saving: string } }) {
  return (
    <ActionForm action={saveResponse} msgs={msgs} resetOnSuccess={!responseId} className="space-y-3">
      <input type="hidden" name="reviewId" value={reviewId} />
      {responseId && <input type="hidden" name="responseId" value={responseId} />}
      <Field name="content" label={l.draft}><Textarea defaultValue={initial} maxLength={4000} rows={5} required /></Field>
      <SubmitButton variant="outline" size="sm" pendingText={l.saving}>{l.save}</SubmitButton>
    </ActionForm>
  );
}

export function FreeformAssistant({ msgs, l, defaultLanguage, labels }: { msgs: Msgs; l: AiLabels; defaultLanguage: string; labels: { review: string; rating: string; result: string; copy: string; copied: string } }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="space-y-5">
      <ActionForm action={generateFreeformDraft} msgs={msgs} className="space-y-3" showSuccess={false} onSuccess={(s) => setText(String(s.data?.text ?? ""))}>
        <Field name="rating" label={labels.rating}>
          <Select defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</Select>
        </Field>
        <Field name="reviewText" label={labels.review}><Textarea maxLength={5000} rows={4} required /></Field>
        <AiControls l={l} defaultLanguage={defaultLanguage} />
        <SubmitButton pendingText={l.generating}>{l.generate}</SubmitButton>
        <AiFeedback l={l} />
      </ActionForm>
      {text && (
        <div className="rounded-md border border-line bg-surface p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{labels.result}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{text}</p>
          <div className="mt-3"><CopyButton text={text} label={labels.copy} copiedLabel={labels.copied} /></div>
        </div>
      )}
    </div>
  );
}
