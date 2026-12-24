import * as z from "zod";

export const setupFormSchema = z.object({
  token: z.string().min(1, { message: "Setup token is required" }),
  username: z.string().min(1, { message: "Username is required" }),
  email: z.email({ message: "Invalid email address" }),
  password: z
    .string()
    .min(1, { message: "Password is required" })
    .pipe(z.string().min(3, { message: "Password is too short" })),
});

export type SetupFormValues = z.infer<typeof setupFormSchema>;
