/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-console */

export const format = (
  logType: "info" | "error" | "warn" | "debug",
  message?: any,
  ...optionalParams: any[]
) => {
  let msg: any = message;
  const timestamp = new Date().toISOString();
  optionalParams = optionalParams || [];

  if (typeof message === "object") {
    msg = JSON.stringify(message);
  } else if (message instanceof Error) {
    msg = message.message;
    if (message.stack) {
      msg += `\n${message.stack}`;
    }
  } else {
    msg = message ?? "";
    optionalParams = [...optionalParams];
  }

  return {
    message: `${timestamp} [${logType.toUpperCase()}] ${msg}`,
    params: optionalParams,
  };
};

const log = (
  logType: "info" | "error" | "warn" | "debug",
  message?: any,
  ...optionalParams: any[]
) => {
  const logFormat = format(logType, message, ...optionalParams);

  console[logType](logFormat.message, ...logFormat.params);
};

export const logger = {
  format,
  info: (message?: any, ...optionalParams: any[]) => {
    log("info", message, ...optionalParams);
  },
  error: (message?: any, ...optionalParams: any[]) => {
    log("error", message, ...optionalParams);
  },
  warn: (message?: any, ...optionalParams: any[]) => {
    log("warn", message, ...optionalParams);
  },
  debug: (message?: any, ...optionalParams: any[]) => {
    log("debug", message, ...optionalParams);
  },
};

/* eslint-enable @typescript-eslint/no-explicit-any */
/* eslint-enable no-console */
