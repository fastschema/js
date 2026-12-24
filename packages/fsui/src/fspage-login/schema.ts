import * as z from "zod";

export const loginFormSchema = z.object({
  login: z.string().min(1, {
    message: "Email or username is required",
  }),
  password: z
    .string()
    .min(1, { message: "Password is required" })
    .pipe(z.string().min(3, { message: "Password is too short" })),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const otpRequestSchema = z.object({
  email: z.string().min(1, { message: "Email is required" }).email({
    message: "Valid email address is required",
  }),
});

export type OtpRequestValues = z.infer<typeof otpRequestSchema>;

export const otpVerifySchema = z.object({
  otp: z
    .string()
    .min(1, { message: "OTP code is required" })
    .pipe(
      z.string().min(6, { message: "OTP code must be at least 6 characters" }),
    ),
});

export type OtpVerifyValues = z.infer<typeof otpVerifySchema>;
