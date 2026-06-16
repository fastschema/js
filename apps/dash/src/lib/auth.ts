export const isAuthError = (error: Error) => {
  const message = (error.message ?? "").toLocaleLowerCase();
  return message.includes("401") || message.includes("unauthorized");
};
