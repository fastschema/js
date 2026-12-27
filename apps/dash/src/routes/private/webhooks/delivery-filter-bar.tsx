import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { Webhook } from "fastschema";

const ANY = "__any__";
const STATUSES = ["pending", "success", "failed"];

const FilterSelect = ({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string | null;
  options: { value: string; label: string }[];
  onChange: (value: string | null) => void;
}) => (
  <div className="grid gap-1">
    <Label
      htmlFor={id}
      className="text-muted-foreground text-xs font-normal"
    >
      {label}
    </Label>
    <Select
      value={value ?? ANY}
      onValueChange={(next) => onChange(next === ANY ? null : next)}
    >
      <SelectTrigger
        id={id}
        size="sm"
        className="w-44"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>Any</SelectItem>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export const DeliveryFilterBar = ({
  webhooks,
  webhook,
  status,
  onChange,
}: {
  webhooks: Webhook[];
  webhook: string | null;
  status: string | null;
  onChange: (filters: {
    webhook?: string | null;
    status?: string | null;
  }) => void;
}) => (
  <div className="flex flex-wrap gap-2">
    <FilterSelect
      id="delivery-webhook"
      label="Webhook"
      value={webhook}
      options={webhooks.map(({ id, name }) => ({ value: id, label: name }))}
      onChange={(next) => onChange({ webhook: next })}
    />
    <FilterSelect
      id="delivery-status"
      label="State"
      value={status}
      options={STATUSES.map((value) => ({ value, label: value }))}
      onChange={(next) => onChange({ status: next })}
    />
  </div>
);
