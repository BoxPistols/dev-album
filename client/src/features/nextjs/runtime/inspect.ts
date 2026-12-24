const nameOf = (value: object): string => {
  const { constructor } = (Object.getPrototypeOf(value) ?? {}) as { constructor?: { name?: string } };
  return constructor?.name ?? "";
};

const wrap = (open: string, items: readonly string[], close: string) =>
  items.length === 0 ? `${open}${close}` : `${open} ${items.join(", ")} ${close}`;

const quote = (text: string) => (/['\n]/.test(text) ? JSON.stringify(text) : `'${text}'`);

const keyText = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : quote(key));

function visit(value: unknown, parents: readonly object[]): string {
  if (typeof value === "string") return quote(value);
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return value.name ? `[Function: ${value.name}]` : "[Function (anonymous)]";
  if (typeof value !== "object" || value === null) return String(value);
  if (value instanceof Error) return String(value);
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  if (parents.includes(value)) return "[Circular]";
  const name = nameOf(value);
  // Node.jsも、3段より深い所は中身を省く
  if (parents.length > 2) return `[${name || "Object"}]`;
  const inner = (item: unknown) => visit(item, [...parents, value]);
  const fields = (entries: Iterable<[string, unknown]>) =>
    [...entries].map(([key, item]) => `${keyText(key)}: ${inner(item)}`);
  if (Array.isArray(value)) return wrap("[", value.map(inner), "]");
  if (value instanceof Map)
    return wrap(`Map(${value.size}) {`, [...value].map(([key, item]) => `${inner(key)} => ${inner(item)}`), "}");
  if (value instanceof Set) return wrap(`Set(${value.size}) {`, [...value].map(inner), "}");
  // FormData・Headers・URLSearchParams
  if ("entries" in value && typeof value.entries === "function")
    return wrap(`${name} {`, fields(value.entries() as Iterable<[string, unknown]>), "}");
  return wrap(name && name !== "Object" ? `${name} {` : "{", fields(Object.entries(value)), "}");
}

/** console.logに渡された値を、Node.jsの出し方に近い1行にする。調べるための記録で、処理を止めないように、例外は投げない */
export function inspect(value: unknown): string {
  try {
    return visit(value, []);
  } catch {
    return Object.prototype.toString.call(value);
  }
}
