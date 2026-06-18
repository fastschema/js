/* eslint-disable no-console */

type LogType = "info" | "error" | "warn" | "debug";

export const format = (
  logType: LogType,
  message?: unknown,
  ...optionalParams: unknown[]
) => {
  let msg: string;
  const timestamp = new Date().toISOString();
  optionalParams = optionalParams || [];

  if (message instanceof Error) {
    msg = message.stack ? `${message.message}\n${message.stack}` : message.message;
  } else if (typeof message === "object" && message !== null) {
    msg = JSON.stringify(message);
  } else {
    msg = message === undefined || message === null ? "" : String(message);
    optionalParams = [...optionalParams];
  }

  return {
    message: `${timestamp} [${logType.toUpperCase()}] ${msg}`,
    params: optionalParams,
  };
};

const log = (
  logType: LogType,
  message?: unknown,
  ...optionalParams: unknown[]
) => {
  const logFormat = format(logType, message, ...optionalParams);

  console[logType](logFormat.message, ...logFormat.params);
};

export const logger = {
  format,
  info: (message?: unknown, ...optionalParams: unknown[]) => {
    log("info", message, ...optionalParams);
  },
  error: (message?: unknown, ...optionalParams: unknown[]) => {
    log("error", message, ...optionalParams);
  },
  warn: (message?: unknown, ...optionalParams: unknown[]) => {
    log("warn", message, ...optionalParams);
  },
  debug: (message?: unknown, ...optionalParams: unknown[]) => {
    log("debug", message, ...optionalParams);
  },
};

/* eslint-enable no-console */
