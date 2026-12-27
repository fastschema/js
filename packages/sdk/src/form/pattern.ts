/**
 * Matches the patterns of the server (RE2) in the browser. RegExp tries one way
 * after the other, so a pattern such as ^(a+)+$ can stop the page for minutes. This
 * follows all ways at the same time, like the server, and RegExp only decides
 * whether a single character fits.
 */
type Node =
  | { type: "char"; regex: RegExp }
  | { type: "assert"; symbol: string }
  | { type: "all" | "any"; items: Node[] }
  | { type: "repeat"; item: Node; min: number; max: number };

type Step =
  | { type: "char"; regex: RegExp }
  | { type: "assert"; symbol: string }
  | { type: "go"; to: number[] };

/** More work than this is left to the server. */
const MAX_STEPS = 20_000;
const MAX_WORK = 500_000;

const unsupported = () => new Error("only the server knows this pattern");

/** The characters of \s. RegExp has more of them, for example the no-break space. */
const SPACE = String.raw`\t\n\f\r `;

const char = (source: string): Node => ({
  type: "char",
  regex: new RegExp(`^(?:${source})$`, "u"),
});

class Parser {
  private index = 0;

  constructor(private readonly pattern: string) {}

  parse(): Node {
    const node = this.alternatives();
    if (this.index < this.pattern.length) throw unsupported();
    return node;
  }

  private take(regex: RegExp): string | undefined {
    const sticky = new RegExp(regex.source, "uy");
    sticky.lastIndex = this.index;
    const text = sticky.exec(this.pattern)?.[0];
    this.index += text?.length ?? 0;
    return text;
  }

  private alternatives(): Node {
    const items = [this.sequence()];
    while (this.take(/\|/)) items.push(this.sequence());
    return { type: "any", items };
  }

  private sequence(): Node {
    const items: Node[] = [];
    while (
      this.index < this.pattern.length &&
      !/[|)]/.test(this.pattern[this.index])
    ) {
      items.push(this.repeated(this.atom()));
    }
    return { type: "all", items };
  }

  private repeated(item: Node): Node {
    const quantifier = this.take(/[*+?]|\{\d+(?:,\d*)?\}/);
    if (!quantifier) return item;
    // Whether a repeat is lazy changes what is found, not if something is found.
    this.take(/\?/);

    if (!quantifier.startsWith("{")) {
      const min = quantifier === "+" ? 1 : 0;
      const max = quantifier === "?" ? 1 : Infinity;
      return { type: "repeat", item, min, max };
    }
    const [min, max = min] = quantifier
      .slice(1, -1)
      .split(",")
      .map((count) => (count ? Number(count) : Infinity));
    return { type: "repeat", item, min, max };
  }

  private atom(): Node {
    if (this.take(/\((?:\?:|\?<\w+>|(?!\?))/)) {
      const node = this.alternatives();
      if (!this.take(/\)/)) throw unsupported();
      return node;
    }

    const symbol = this.take(/\^|\$|\\[bB]/);
    if (symbol) return { type: "assert", symbol };
    if (this.take(/\./)) return char(String.raw`[^\n]`);

    const set = this.take(/\[(?:\\.|[^\\\]])*\]/);
    if (set) {
      // The server reads these in another way.
      if (/^\[\^?\]|\[:|\\S/.test(set)) throw unsupported();
      return char(
        set.replace(/\\(.)/g, (text, c) => (c === "s" ? SPACE : text)),
      );
    }

    const escape = this.take(/\\(?:[pP]\{\w+\}|x[\da-fA-F]{2}|[^pPx])/);
    if (escape === String.raw`\s`) return char(`[${SPACE}]`);
    if (escape === String.raw`\S`) return char(`[^${SPACE}]`);
    const text = escape ?? this.take(/[^\\()[\]{}*+?|]/);
    if (!text) throw unsupported();
    return char(text);
  }
}

const compile = (pattern: string): Step[] => {
  const steps: Step[] = [];
  const add = (step: Step) => {
    if (steps.length >= MAX_STEPS) throw unsupported();
    return steps.push(step) - 1;
  };
  const jump = () => {
    const step = { type: "go" as const, to: [] as number[] };
    add(step);
    return step;
  };

  const write = (node: Node) => {
    switch (node.type) {
      case "char":
      case "assert": {
        add(node);
        break;
      }
      case "all": {
        for (const item of node.items) write(item);
        break;
      }
      case "any": {
        const start = jump();
        const ends = node.items.map((item) => {
          start.to.push(steps.length);
          write(item);
          return jump();
        });
        for (const end of ends) end.to.push(steps.length);
        break;
      }
      case "repeat": {
        for (let count = 0; count < node.min; count++) write(node.item);
        if (node.max === Infinity) {
          const start = steps.length;
          const loop = jump();
          loop.to.push(steps.length);
          write(node.item);
          jump().to.push(start);
          loop.to.push(steps.length);
          break;
        }
        const skips = [];
        for (let count = node.min; count < node.max; count++) {
          const skip = jump();
          skip.to.push(steps.length);
          skips.push(skip);
          write(node.item);
        }
        for (const skip of skips) skip.to.push(steps.length);
      }
    }
  };

  write(new Parser(pattern).parse());
  return steps;
};

const isWord = (character: string | undefined) =>
  character !== undefined && /^\w$/.test(character);

const holds = (symbol: string, characters: string[], position: number) => {
  switch (symbol) {
    case "^": {
      return position === 0;
    }
    case "$": {
      return position === characters.length;
    }
    default: {
      const isBoundary =
        isWord(characters[position - 1]) !== isWord(characters[position]);
      return isBoundary === (symbol === String.raw`\b`);
    }
  }
};

const search = (steps: Step[], text: string): boolean | undefined => {
  const characters = Array.from(text);
  let work = 0;
  let waiting: number[] = [];

  for (let position = 0; position <= characters.length; position++) {
    // The match may start at each position.
    const open = [...waiting, 0];
    const seen = new Set<number>();
    waiting = [];
    for (let index = open.pop(); index !== undefined; index = open.pop()) {
      if (++work > MAX_WORK) return undefined;
      if (seen.has(index)) continue;
      seen.add(index);

      const step = steps[index];
      if (!step) return true;
      if (step.type === "go") {
        open.push(...step.to);
      } else if (step.type === "assert") {
        if (holds(step.symbol, characters, position)) open.push(index + 1);
      } else if (
        position < characters.length &&
        step.regex.test(characters[position])
      ) {
        waiting.push(index + 1);
      }
    }
  }

  return false;
};

const compiled = new Map<string, Step[] | undefined>();

/**
 * Whether the text has a match of the pattern, or undefined if only the server can
 * tell, for example because JavaScript does not know the syntax.
 */
export const matchesPattern = (
  pattern: string,
  text: string,
): boolean | undefined => {
  if (!compiled.has(pattern)) {
    let steps: Step[] | undefined;
    try {
      new RegExp(pattern, "u");
      steps = compile(pattern);
    } catch {
      // Left to the server.
    }
    compiled.set(pattern, steps);
  }

  const steps = compiled.get(pattern);
  return steps && search(steps, text);
};
