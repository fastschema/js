import type { Backup, BackupProblem } from "fastschema";

/** The server refuses a shorter passphrase. */
export const MIN_PASSPHRASE = 12;

const UNITS = ["bytes", "KiB", "MiB", "GiB", "TiB"];

/** "1.5 MiB" */
export const formatSize = (bytes: number): string => {
  let unit = 0;
  while (bytes >= 1024 && unit < UNITS.length - 1) {
    bytes /= 1024;
    unit++;
  }
  return `${bytes.toFixed(unit && bytes < 10 ? 1 : 0)} ${UNITS[unit]}`;
};

/** What a complete backup does not have, as the parts of a sentence. */
export const missingParts = ({ not_included }: Backup): string[] => {
  const parts = ["the content of uploaded files"];
  if (!not_included) return parts;
  const { left_out, tables, columns } = not_included;
  const add = (text: string, names: string[]) => {
    if (names.length > 0) parts.push(`${text} ${names.join(", ")}`);
  };
  add(
    "the rows of",
    left_out.map(({ table }) => table),
  );
  add("tables without a schema:", tables);
  add("columns without a field:", columns);
  return parts;
};

/** "items.code has a number that is too large (2 rows)" */
export const describeProblem = ({
  table,
  column,
  reason,
  rows,
}: BackupProblem): string =>
  `${table}.${column} ${reason} (${rows.toLocaleString("en-US")} ${rows === 1 ? "row" : "rows"})`;

/** The passphrase counts characters, not the two halves of an emoji. */
export const checkPassphrase = (passphrase: string, repeated: string) => ({
  passphrase:
    Array.from(passphrase).length < MIN_PASSPHRASE
      ? `Enter at least ${MIN_PASSPHRASE} characters`
      : undefined,
  repeated:
    passphrase === repeated ? undefined : "The passphrases are not the same",
});
