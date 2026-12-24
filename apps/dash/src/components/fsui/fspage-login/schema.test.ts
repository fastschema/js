import { expect, test } from "vitest";

import { loginFormSchema, otpVerifySchema } from "./schema";

test("an empty field has one message, not two", () => {
  const login = loginFormSchema.safeParse({ login: "", password: "" });
  expect(login.error?.issues.map((issue) => issue.message)).toEqual([
    "Email or username is required",
    "Password is required",
  ]);
  const otp = otpVerifySchema.safeParse({ otp: "" });
  expect(otp.error?.issues.map((issue) => issue.message)).toEqual([
    "OTP code is required",
  ]);
});
