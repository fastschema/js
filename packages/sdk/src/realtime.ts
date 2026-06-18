/* eslint-disable no-console */
import type { FastSchema } from "./fs";
import type { Filter, SchemaDefinition } from "./types";

export const WS_CLOSE_NORMAL = 1000;

export type EventType = "create" | "update" | "delete" | "close" | "*";
export type EventCallback<T> = (
  data: T | null,
  event: EventType,
  error?: Error,
) => void;
export type EventCallbackArray<T> = (
  data: T[] | null,
  event: EventType,
  error?: Error,
) => void;
export type EventCallbackWildcard<T> = (
  data: T | T[] | null,
  event: EventType,
  error?: Error,
) => void;

type AllEventCallback<T> =
  | EventCallback<T>
  | EventCallbackArray<T>
  | EventCallbackWildcard<T>;

export interface EventBase {
  id?: number;
  once?: boolean;
  select?: string;
  filter?: Filter;
}

export interface EventConfigCreate extends EventBase {
  event: "create";
}

export interface EventConfigUpdate extends EventBase {
  event: "update" | "delete";
}

export interface EventConfigWildcard extends EventBase {
  event: EventType;
}

export interface EventConfigUpdateItem extends EventBase {
  event: "update" | "delete";
  id: number;
}

export interface EventConfigWildcardItem extends EventBase {
  event: EventType;
  id: number;
}

export type EventConfig =
  | EventConfigCreate
  | EventConfigUpdate
  | EventConfigWildcard
  | EventConfigUpdateItem
  | EventConfigWildcardItem;

export interface EventData<T = unknown> {
  ws: WebSocket;
  callback: AllEventCallback<T>;
}

let WS: new (url: string, protocols?: string | string[]) => WebSocket;

if (typeof window === "undefined") {
  import("ws")
    .then((wsModule) => {
      WS = wsModule.default as unknown as typeof WebSocket;
    })
    .catch((error) => {
      console.error("Error importing ws:", error);
    });
}

if (typeof window !== "undefined") {
  WS = WebSocket;
}

export class Realtime {
  private _events: EventData<unknown>[] = [];
  constructor(
    protected _fs: FastSchema,
    protected _definition: SchemaDefinition,
  ) {}

  on<T = unknown>(
    event:
      | "create"
      | EventConfigCreate
      | EventConfigUpdateItem
      | EventConfigWildcard
      | EventConfigWildcardItem,
    cb: EventCallback<T>,
  ): Promise<this>;
  on<T = unknown>(
    event: "update" | "delete" | EventConfigUpdate,
    cb: EventCallbackArray<T>,
  ): Promise<this>;
  on<T = unknown>(event: "*", cb: EventCallbackWildcard<T>): Promise<this>;
  on<T = unknown>(
    event: "create" | "update" | "delete",
    id: number,
    cb: EventCallback<T>,
  ): Promise<this>;

  async on<T = unknown>(
    eventOrConfig: EventType | EventConfig,
    idOrCallback: number | EventCallbackWildcard<T>,
    cb?: EventCallbackWildcard<T>,
  ): Promise<this> {
    let config: EventConfig;

    if (typeof eventOrConfig === "object") {
      config = eventOrConfig;
    } else {
      config = { event: eventOrConfig };
    }

    if (typeof idOrCallback === "number") {
      config.id = idOrCallback;
      if (cb === undefined) {
        throw new Error("Callback is required");
      }
    }

    if (typeof idOrCallback === "function") {
      cb = idOrCallback;
    }

    const qs = new URLSearchParams();
    qs.append("schema", this._definition.name);
    qs.append("event", config.event);
    if (config.id) {
      qs.append("id", config.id.toString());
    }

    if (config?.select) {
      qs.append("select", config.select);
    }

    if (config?.filter) {
      qs.append("filter", JSON.stringify(config.filter));
    }

    const httpProtocol = this._fs.request().baseApiUrl().split("://")[0];
    const wsProtocol = httpProtocol === "https" ? "wss" : "ws";
    const wsDomain = this._fs.request().baseApiUrl().split("://")[1];
    const authToken = await this._fs.request().getAuthToken?.();
    const subProtocol = authToken ? ["Authorization", `${authToken}`] : [];
    const ws = new WS(
      `${wsProtocol}://${wsDomain}/realtime/content?${qs.toString()}`,
      subProtocol,
    );

    const eventData: EventData<T> = {
      ...config,
      ws,
      callback: cb as EventCallbackWildcard<T>,
    };

    this._events.push(eventData as EventData<unknown>);

    ws.onerror = (event) => {
      const className = event.constructor.name;
      if (className === "ErrorEvent") {
        console.error("WS Error:", (event as ErrorEvent).error);
      }
    };

    ws.onclose = (event) => {
      if (event.code !== WS_CLOSE_NORMAL || event.reason !== "") {
        eventData.callback(
          null,
          "close",
          new Error(
            `WS Closed with code = '${event.code}' and reason = '${event.reason}'`,
          ),
        );
      }
      this.off(eventData.callback);
    };

    ws.onmessage = (event) => {
      try {
        const data: {
          event: EventType;
          data: (T[] & T) | (T & T[]) | null;
        } = JSON.parse(event.data);
        eventData.callback(data.data, data.event);
      } catch (error) {
        eventData.callback(null, "close", error as Error);
      }

      if (config.once) {
        this.off(eventData.callback);
      }
    };

    return this;
  }

  // `cb` is only ever compared by reference against the stored callbacks (whose
  // payload generic is erased to `unknown` in `_events`). The wildcard's payload
  // is contravariant, so a bare `unknown`/typed generic rejects handlers that
  // were registered via `on<T>`; `any` keeps it bivariant to accept any of them.
  // Tightening this without a breaking signature change is tracked for 2.0.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  off(cb: EventCallbackWildcard<any>): void {
    const eventData = this._events.find((event) => event.callback === cb);
    this._events = this._events.filter((event) => event.callback !== cb);
    eventData?.ws.close(WS_CLOSE_NORMAL);
  }
}

/* eslint-enable no-console */
