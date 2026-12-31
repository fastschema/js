import { useFastSchema } from "fastschema/react";
import { useId, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SubmitButton } from "@/components/fsui/fsform/fsform";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { CheckboxList } from "./checkbox-list";
import {
  ALL_SCHEMAS,
  isHttpUrl,
  isUnencrypted,
  schemasWithEvents,
  WEBHOOK_EVENTS,
} from "./webhook-utils";

import type { Webhook, WebhookEvent, WebhookWithSecret } from "fastschema";

interface FormErrors {
  name?: string;
  url?: string;
  schemas?: string;
  events?: string;
  server?: string;
}

export const WebhookForm = ({
  webhook,
  onCreated,
  onUpdated,
}: {
  /** The webhook to edit, or none to create one. */
  webhook?: Webhook;
  onCreated: (webhook: WebhookWithSecret) => void;
  onUpdated: () => void;
}) => {
  const { fastschema } = useFastSchema();
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  const [name, setName] = useState(webhook?.name ?? "");
  const [url, setUrl] = useState(webhook?.url ?? "");
  const [schemas, setSchemas] = useState<string[]>(webhook?.schemas ?? []);
  const [events, setEvents] = useState<string[]>(
    webhook?.events ?? WEBHOOK_EVENTS.map(({ value }) => value),
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // A webhook can still have a schema that was deleted.
  const schemaNames = Array.from(
    new Set([
      ...schemasWithEvents(fastschema.state().appConfig?.schemas ?? []),
      ...(webhook?.schemas ?? []),
    ]),
  ).filter((schema) => schema !== ALL_SCHEMAS);
  const isAll = schemas.includes(ALL_SCHEMAS);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: FormErrors = {
      name: name.trim() ? undefined : "Enter a name",
      url: isHttpUrl(url.trim())
        ? undefined
        : "Enter a URL that begins with https://",
      schemas: schemas.length > 0 ? undefined : "Select at least one schema",
      events: events.length > 0 ? undefined : "Select at least one event",
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }

    const data = {
      name: name.trim(),
      url: url.trim(),
      schemas: isAll ? [ALL_SCHEMAS] : schemas,
      events: events as WebhookEvent[],
    };
    setIsSubmitting(true);
    try {
      if (webhook) {
        await fastschema.webhooks().update(webhook.id, data);
        toast.success(`The webhook "${data.name}" is saved`);
        onUpdated();
      } else {
        onCreated(await fastschema.webhooks().create(data));
      }
    } catch (error) {
      setErrors({
        server: error instanceof Error ? error.message : String(error),
      });
      setIsSubmitting(false);
    }
  };

  return (
    <form
      ref={form}
      noValidate
      className="flex min-w-0 flex-col gap-5"
      onSubmit={submit}
    >
      <Field data-invalid={!!errors.name}>
        <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
        <Input
          id={`${id}-name`}
          autoComplete="off"
          maxLength={100}
          placeholder="The program that receives the messages"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? `${id}-name-error` : undefined}
        />
        <FieldError id={`${id}-name-error`}>{errors.name}</FieldError>
      </Field>

      <Field data-invalid={!!errors.url}>
        <FieldLabel htmlFor={`${id}-url`}>URL</FieldLabel>
        <Input
          id={`${id}-url`}
          type="url"
          autoComplete="off"
          maxLength={2000}
          placeholder="https://example.com/webhook"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          aria-invalid={!!errors.url}
          aria-describedby={`${id}-url-error ${id}-url-warning`}
        />
        <FieldError id={`${id}-url-error`}>{errors.url}</FieldError>
        <p
          id={`${id}-url-warning`}
          role="status"
          className="text-muted-foreground text-xs empty:hidden"
        >
          {isUnencrypted(url) &&
            "This address does not use HTTPS. Everyone on the way can read the content that is sent."}
        </p>
      </Field>

      <CheckboxList
        label="Schemas"
        options={[
          { value: ALL_SCHEMAS, label: "All schemas, also new ones" },
          ...schemaNames.map((value) => ({
            value,
            label: value,
            disabled: isAll,
          })),
        ]}
        selected={isAll ? [ALL_SCHEMAS, ...schemaNames] : schemas}
        onChange={(next, changed) =>
          setSchemas(changed === ALL_SCHEMAS ? (isAll ? [] : [changed]) : next)
        }
        error={errors.schemas}
      />

      <CheckboxList
        label="Events"
        options={WEBHOOK_EVENTS}
        selected={events}
        onChange={setEvents}
        error={errors.events}
      />

      <FieldError>{errors.server}</FieldError>
      <SubmitButton
        text={webhook ? "Save" : "Create webhook"}
        loadingText="Saving..."
        isSubmitting={isSubmitting}
      />
    </form>
  );
};
