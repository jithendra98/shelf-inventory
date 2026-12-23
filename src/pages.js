import { sampleItems } from "../shared/samples.js";
import { count, details, adjustment, opening } from "../shared/schema.js";
import { limit } from "../shared/items.js";

const key = "shelf-inventory:demo:v1";
function identify(item) {
  return { ...item, _id: crypto.randomUUID() };
}
function validate(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw Error([issue.path[0], issue.message].filter(Boolean).join(" — "));
  }
  return result.data;
}

export function browserRequest(path, method, body) {
  const stored = localStorage.getItem(key);
  const items = stored ? JSON.parse(stored) : sampleItems().map(identify);
  if (method === "GET") {
    if (!stored) localStorage.setItem(key, JSON.stringify(items));
    return { items, demo: true };
  }
  const [, id, action] = path.split("/");
  let item = items.find((row) => row._id === id);
  if (id && !item) throw Error("Item no longer exists. Refresh the page.");
  if (method === "DELETE") items.splice(items.indexOf(item), 1);
  else if (action === "adjust") {
    const change = validate(adjustment, body);
    const next = item.quantity + change.delta;
    if (next < 0 || next > limit)
      throw Error("Stock must stay between 0 and 999999.");
    item.quantity = next;
    item.history = [...item.history, { ...change, at: new Date() }].slice(-50);
  } else {
    const data = validate(
      id ? details : details.extend({ quantity: count }),
      body,
    );
    if (items.some((row) => row._id !== id && row.sku === data.sku))
      throw Error("This SKU is already in use.");
    if (item) Object.assign(item, data);
    else {
      item = identify(opening(data));
      items.unshift(item);
    }
  }
  localStorage.setItem(key, JSON.stringify(items));
  return item;
}
