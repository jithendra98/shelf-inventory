import React, { useRef, useEffect, useState } from "react";
import { X } from "lucide-react";
import { categories, limit } from "../shared/items";
import { request } from "./api";
export default function Editor({ mode, item, close, saved }) {
  const dialog = useRef();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sign, setSign] = useState(1);
  const [amount, setAmount] = useState("1");
  const add = mode === "Add item",
    adjust = mode === "Adjust stock",
    remove = mode === "Delete item";
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const path = add ? "" : "/" + item._id;
    try {
      if (remove) await request(path, "DELETE");
      else if (adjust)
        await request(path + "/adjust", "POST", {
          delta: sign * Number(amount),
          note: data.note,
        });
      else {
        data.minimum = Number(data.minimum);
        if (add) data.quantity = Number(data.quantity);
        await request(path, add ? "POST" : "PUT", data);
      }
      saved(add);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="spread">
          <h2 id="title">{mode}</h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {remove ? (
          <p>
            Delete <b>{item.name}</b> and its stock history? This cannot be
            undone.
          </p>
        ) : adjust ? (
          <>
            <strong>
              {item.name} · {item.quantity} on hand
            </strong>
            <div className="pair">
              {["Stock in", "Stock out"].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={sign === (i ? -1 : 1)}
                  onClick={() => setSign(i ? -1 : 1)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label>
              Units
              <input
                type="number"
                required
                min="1"
                max={sign === 1 ? limit - item.quantity : item.quantity}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <span>New balance · {item.quantity + sign * Number(amount)}</span>
            <label>
              Note (optional)
              <input
                name="note"
                maxLength="100"
                placeholder="Reason for adjustment"
              />
            </label>
          </>
        ) : (
          <>
            <label>
              Item name
              <input
                name="name"
                required
                maxLength="60"
                defaultValue={item?.name}
              />
            </label>
            <label>
              SKU
              <input
                name="sku"
                required
                maxLength="20"
                defaultValue={item?.sku}
                placeholder="e.g. EL-001"
              />
            </label>
            <label>
              Category
              <select name="category" defaultValue={item?.category}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <div className="pair">
              {add && (
                <label>
                  Opening stock
                  <input
                    type="number"
                    name="quantity"
                    min="0"
                    max={limit}
                    required
                    defaultValue="0"
                  />
                </label>
              )}
              <label>
                Low stock threshold
                <input
                  type="number"
                  name="minimum"
                  min="0"
                  max={limit}
                  required
                  defaultValue={item?.minimum ?? 5}
                />
              </label>
            </div>
          </>
        )}
        {error && <strong role="alert">{error}</strong>}
        <button className={remove ? "danger" : "primary"} disabled={busy}>
          {busy ? "Saving…" : remove || add ? mode : "Save changes"}
        </button>
      </form>
    </dialog>
  );
}
