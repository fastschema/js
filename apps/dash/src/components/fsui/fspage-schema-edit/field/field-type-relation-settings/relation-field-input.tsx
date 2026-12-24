import { Info } from "lucide-react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import type { UseFormReturnOnChangeType } from "@/components/fsui/fsform/fsform";
import type { fieldDefinitionSchema } from "fastschema";

export const RelationFieldInput = ({
  form,
}: {
  form: UseFormReturnOnChangeType<typeof fieldDefinitionSchema>;
}) => {
  return (
    <form.Field
      name="relation.field"
      children={(f) => {
        const isInvalid = f.state.meta.isTouched && !f.state.meta.isValid;
        return (
          <Field data-invalid={isInvalid}>
            <FieldLabel htmlFor={f.name}>
              Relation field
              <Tooltip>
                <TooltipTrigger>
                  <Info className="size-4" />
                </TooltipTrigger>
                <TooltipContent>
                  <div className="space-y-2 text-sm">
                    <p className="font-medium">
                      The back reference field name in the target schema.
                    </p>
                    <p className="text-sm">
                      Creates a bidirectional relationship, allowing links from
                      the target schema back to this schema.
                    </p>
                    <div className="space-y-1 text-sm">
                      <p className="font-medium">Examples:</p>
                      <ul className="list-inside list-disc space-y-1 pl-2">
                        <li>
                          <code className="bg-primary rounded px-1 py-0.5 text-xs">
                            post.post_meta
                          </code>{" "}
                          (o2o) → target field:{" "}
                          <code className="bg-primary rounded px-1 py-0.5 text-xs">
                            post_meta.post
                          </code>{" "}
                          (enter <strong>post</strong>)
                        </li>
                        <li>
                          <code className="bg-primary rounded px-1 py-0.5 text-xs">
                            post.comments
                          </code>{" "}
                          (o2m) → target field:{" "}
                          <code className="bg-primary rounded px-1 py-0.5 text-xs">
                            comment.post
                          </code>{" "}
                          (enter <strong>post</strong>)
                        </li>
                        <li>
                          <code className="bg-primary rounded px-1 py-0.5 text-xs">
                            post.categories
                          </code>{" "}
                          (m2m) → target field:{" "}
                          <code className="bg-primary rounded px-1 py-0.5 text-xs">
                            category.posts
                          </code>{" "}
                          (enter <strong>posts</strong>)
                        </li>
                      </ul>
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </FieldLabel>
            <Input
              id={f.name}
              name={f.name}
              value={f.state.value ?? ""}
              onBlur={f.handleBlur}
              onChange={(e) => f.handleChange(e.target.value)}
              aria-invalid={isInvalid}
              placeholder="posts, profile, comments..."
              autoComplete="auto"
            />
            <FieldDescription>
              The name of this relation in the related schema. The server adds
              the field there.
            </FieldDescription>
            {isInvalid && <FieldError errors={f.state.meta.errors} />}
          </Field>
        );
      }}
    />
  );
};
