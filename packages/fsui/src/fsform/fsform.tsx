import { useForm } from "@tanstack/react-form";

import { AlertError, Loading } from "@/components/fsui/fscommon";

import { SubmitButton } from "./button";

import type {
  FormAsyncValidateOrFn,
  FormValidateOrFn,
  ReactFormExtendedApi,
} from "@tanstack/react-form";
import type { ReactNode, RefObject } from "react";
import type * as z from "zod";

export * from "./button";

export type FormSubmitter =
  | {
      text: string;
      loadingText?: string;
    }
  | ((props: { isSubmitting: boolean; canSubmit: boolean }) => ReactNode);

export type UseFormReturnOnSubmitType<T extends z.ZodObject = z.ZodObject> =
  ReactFormExtendedApi<
    z.input<T>, // TFormData
    FormValidateOrFn<z.input<T>> | undefined, // TOnMount
    FormValidateOrFn<z.input<T>> | undefined, // TOnChange
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnChangeAsync
    FormValidateOrFn<z.input<T>> | undefined, // TOnBlur
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnBlurAsync
    T, // TOnSubmit
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnSubmitAsync
    FormValidateOrFn<z.input<T>> | undefined, // TOnDynamic
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnDynamicAsync
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnServer
    unknown // TSubmitMeta
  >;

export type UseFormReturnOnChangeType<T extends z.ZodObject = z.ZodObject> =
  ReactFormExtendedApi<
    z.input<T>, // TFormData
    FormValidateOrFn<z.input<T>> | undefined, // TOnMount
    T, // TOnChange
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnChangeAsync
    FormValidateOrFn<z.input<T>> | undefined, // TOnBlur
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnBlurAsync
    FormValidateOrFn<z.input<T>> | undefined, // TOnSubmit
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnSubmitAsync
    FormValidateOrFn<z.input<T>> | undefined, // TOnDynamic
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnDynamicAsync
    FormAsyncValidateOrFn<z.input<T>> | undefined, // TOnServer
    unknown // TSubmitMeta
  >;

export type FieldApiOnChangeType<T extends z.ZodObject = z.ZodObject> =
  Parameters<
    Parameters<UseFormReturnOnChangeType<T>["Field"]>[0]["children"]
  >[0];

export type FieldApiOnSubmitType<T extends z.ZodObject = z.ZodObject> =
  Parameters<
    Parameters<UseFormReturnOnSubmitType<T>["Field"]>[0]["children"]
  >[0];

// export type UseFormReturnType<T extends z.ZodObject> = ReactFormExtendedApi<
//   z.input<T>,
//   FormValidateOrFn<z.input<T>> | undefined,
//   FormValidateOrFn<z.input<T>> | undefined,
//   FormAsyncValidateOrFn<z.input<T>> | undefined,
//   FormValidateOrFn<z.input<T>> | undefined,
//   FormAsyncValidateOrFn<z.input<T>> | undefined,
//   FormValidateOrFn<z.input<T>> | undefined,
//   FormAsyncValidateOrFn<z.input<T>> | undefined,
//   FormValidateOrFn<z.input<T>> | undefined,
//   FormAsyncValidateOrFn<z.input<T>> | undefined,
//   FormAsyncValidateOrFn<z.input<T>> | undefined,
//   unknown
// >;

export type ValidationMethod = "onChange" | "onSubmit";
export type SubmitFormPropsBase<T extends z.ZodObject> = {
  formSchema: T;
  validationMethod: ValidationMethod;
  error?: Error | null;
  isLoading?: boolean;
  className?: string;
  submitter?: FormSubmitter;
  defaultValues?: z.input<T>;
  manualSubmitter?: boolean;
  children?: ReactNode;
  ref?: RefObject<HTMLFormElement | null>;
  onSubmit: (props: { value: z.input<T> }) => Promise<void> | void;
};

export type SubmitFormPropsOnChange<T extends z.ZodObject> =
  SubmitFormPropsBase<T> & {
    validationMethod: "onChange";
    render?: (form: UseFormReturnOnChangeType<T>) => ReactNode;
  };

export type SubmitFormPropsOnSubmit<T extends z.ZodObject> =
  SubmitFormPropsBase<T> & {
    validationMethod: "onSubmit";
    render?: (form: UseFormReturnOnSubmitType<T>) => ReactNode;
  };

export type SubmitFormProps<T extends z.ZodObject> =
  | SubmitFormPropsOnChange<T>
  | SubmitFormPropsOnSubmit<T>;

export const SubmitForm = <T extends z.ZodObject>(
  props: SubmitFormProps<T>,
) => {
  const {
    formSchema,
    validationMethod = "onChange",
    defaultValues,
    children,
    manualSubmitter,
    error,
    isLoading,
    className,
    ref,
    onSubmit,
  } = props;

  let { submitter } = props;

  if (!submitter) {
    submitter = SubmitButton;
  }

  const form = useForm({
    onSubmit,
    defaultValues,
    validators: {
      // onSubmit: formSchema,
      // onChange: formSchema,
      [validationMethod]: formSchema,
    },
  }) as unknown as UseFormReturnOnSubmitType<T> &
    UseFormReturnOnChangeType<T>;

  if (error) {
    return <AlertError error={error} />;
  }

  if (isLoading) {
    return <Loading />;
  }

  return (
    <form
      ref={ref}
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        const element = e.currentTarget;
        await form.handleSubmit();
        // The button that was pressed is disabled while there are errors.
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
    >
      {props.render?.(form)}
      {!manualSubmitter && (
        <div className="mt-4 flex justify-center">
          <form.Subscribe
            selector={(state) => [state.canSubmit, state.isSubmitting]}
            children={([canSubmit, isSubmitting]) =>
              "text" in submitter ? (
                <SubmitButton
                  className="w-full"
                  disabled={canSubmit}
                  isSubmitting={isSubmitting}
                  text={submitter.text}
                  loadingText={submitter.loadingText ?? submitter.text}
                />
              ) : (
                submitter({ canSubmit, isSubmitting })
              )
            }
          />
        </div>
      )}
      {children}
    </form>
  );
};
