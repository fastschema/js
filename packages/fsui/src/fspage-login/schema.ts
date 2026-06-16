import * as z from "zod";

export const loginFormSchema = z.object({
  login: z.string().min(1, {
    message: "Email or username is required",
  }),
  password: z
    .string()
    .min(1, { message: "Password is required" })
    .min(3, { message: "Password is too short" }),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
