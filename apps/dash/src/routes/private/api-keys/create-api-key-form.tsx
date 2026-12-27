import { useFastSchema } from "fastschema/react";
import { useId, useRef, useState, type FormEvent } from "react";

import { Loading } from "@/components/fsui/fscommon";
import { SubmitButton } from "@/components/fsui/fsform/fsform";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  defaultExpiryDays,
  endOfDay,
  expiryPresets,
  inDays,
  toDateInput,
} from "./api-key-expiry";
import { useAssignableRoles } from "./use-assignable-roles";

import type { ApiKeyCreated } from "fastschema";

const CUSTOM_DATE = "date";

interface FormErrors {
  name?: string;
  roles?: string;
  date?: string;
  server?: string;
}

export const CreateApiKeyForm = ({
  maxLifetime,
  onCreated,
}: {
  maxLifetime: number;
  onCreated: (key: ApiKeyCreated) => void;
}) => {
  const { fastschema } = useFastSchema();
  const { roles, error: rolesError } = useAssignableRoles();
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  const [name, setName] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [lifetime, setLifetime] = useState(
    String(defaultExpiryDays(maxLifetime)),
  );
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleRole = (roleId: string, checked: boolean) =>
    setRoleIds((prev) =>
      checked ? [...prev, roleId] : prev.filter((other) => other !== roleId),
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const expiresAt =
      lifetime === CUSTOM_DATE ? endOfDay(date) : inDays(Number(lifetime));
    const found: FormErrors = {
      name: name.trim() ? undefined : "Enter a name",
      roles: roleIds.length > 0 ? undefined : "Select at least one role",
      date:
        expiresAt && expiresAt > new Date()
          ? undefined
          : "Enter a date in the future",
    };
    setErrors(found);
    if (!expiresAt || Object.values(found).some(Boolean)) {
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      onCreated(
        await fastschema.apiKeys().create({
          name: name.trim(),
          role_ids: roleIds,
          expires_at: expiresAt,
        }),
      );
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
          placeholder="The program that uses the key"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? `${id}-name-error` : undefined}
        />
        <FieldError id={`${id}-name-error`}>{errors.name}</FieldError>
      </Field>

      <Field
        data-invalid={!!errors.roles}
        aria-labelledby={`${id}-roles`}
      >
        <FieldLabel
          id={`${id}-roles`}
          asChild
        >
          <span>Roles</span>
        </FieldLabel>
        <p className="text-muted-foreground text-xs">
          The key can do what these roles allow. Root roles are not available.
        </p>
        {rolesError ? (
          <FieldError>The roles could not be loaded</FieldError>
        ) : roles?.length === 0 ? (
          <p className="text-sm">
            There are no roles for keys. Create one first.
          </p>
        ) : roles ? (
          <div className="max-h-48 overflow-y-auto rounded-md border p-1">
            {roles.map((role) => (
              <label
                key={role.id}
                className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm"
              >
                <Checkbox
                  checked={roleIds.includes(String(role.id))}
                  onCheckedChange={(checked) =>
                    toggleRole(String(role.id), checked === true)
                  }
                  aria-invalid={!!errors.roles}
                />
                <span className="min-w-0 truncate">{role.name}</span>
              </label>
            ))}
          </div>
        ) : (
          <Loading />
        )}
        <FieldError>{errors.roles}</FieldError>
      </Field>

      <Field data-invalid={!!errors.date}>
        <FieldLabel htmlFor={`${id}-lifetime`}>Expires</FieldLabel>
        <div className="flex gap-2">
          <Select
            value={lifetime}
            onValueChange={setLifetime}
          >
            <SelectTrigger
              id={`${id}-lifetime`}
              className="flex-1"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {expiryPresets(maxLifetime).map((days) => (
                <SelectItem
                  key={days}
                  value={String(days)}
                >
                  {days === 1 ? "In 1 day" : `In ${days} days`}
                </SelectItem>
              ))}
              <SelectItem value={CUSTOM_DATE}>On a date</SelectItem>
            </SelectContent>
          </Select>
          {lifetime === CUSTOM_DATE && (
            <Input
              type="date"
              aria-label="Expiry date"
              className="flex-1"
              min={toDateInput(new Date())}
              max={toDateInput(inDays(maxLifetime))}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              aria-invalid={!!errors.date}
            />
          )}
        </div>
        <FieldError>{errors.date}</FieldError>
      </Field>

      <FieldError>{errors.server}</FieldError>
      <SubmitButton
        text="Create key"
        loadingText="Creating..."
        isSubmitting={isSubmitting}
        disabled={!roles?.length}
      />
    </form>
  );
};
