import { Info } from "lucide-react";

import { FieldCodeInput } from "@/components/fsui/fscommon/field-code-input";

import { useRoleEditForm } from "../context";

export const RoleGlobalRuleField = () => {
  const form = useRoleEditForm();

  return (
    <section className="space-y-4">
      <form.Field
        name="rule"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid;
          return (
            <div className="space-y-2">
              <FieldCodeInput
                isInvalid={isInvalid}
                name="global_rule.js"
                label={
                  <div>
                    <h3 className="text-lg font-semibold tracking-tight">
                      Global Logic
                    </h3>
                    <p className="text-muted-foreground text-sm font-normal">
                      Apply logic that affects all permissions within this role.
                    </p>
                  </div>
                }
                value={(field.state.value as string) ?? ""}
                errors={field.state.meta.errors}
                onChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
              />
              <div className="text-muted-foreground flex items-center gap-1 px-1 text-xs">
                <Info className="size-3.5" />
                Supports{" "}
                <p>
                  <a
                    href="https://github.com/expr-lang/expr"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    expr
                  </a>{" "}
                  syntax for contextual validation.
                </p>
              </div>
            </div>
          );
        }}
      />
    </section>
  );
};
