import express from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { categories, limit } from "../shared/items.js";

const count = z.number().int().min(0).max(limit);
const details = z.strictObject({
  name: z.string().trim().min(1).max(60),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9][A-Z0-9-]{0,19}$/,
      "Use 1–20 letters, digits or hyphens, starting with a letter or digit.",
    ),
  category: z.enum(categories),
  minimum: count,
});
const adjustment = z.strictObject({
  delta: z
    .number()
    .int()
    .min(-limit)
    .max(limit)
    .refine((n) => n !== 0, "Enter a nonzero change."),
  note: z.string().trim().max(100),
});
export function opening(item) {
  return {
    ...item,
    history: [
      { delta: item.quantity, note: "Opening balance", at: new Date() },
    ],
  };
}
export async function createApp(db, demo = false) {
  const items = db.collection("items");
  await items.createIndex({ sku: 1 }, { unique: true });
  const app = express();
  app.use(express.json({ limit: "8kb" }));
  app.param("id", (req, res, next, id) => {
    if (!ObjectId.isValid(id))
      return res.status(400).json({ error: "Invalid item ID." });
    req.itemId = new ObjectId(id);
    next();
  });
  app.get("/api/items", async (req, res) => {
    res.json({ demo, items: await items.find().sort({ _id: -1 }).toArray() });
  });
  app.post("/api/items", async (req, res) => {
    const item = opening(details.extend({ quantity: count }).parse(req.body));
    await items.insertOne(item);
    res.status(201).json(item);
  });
  function respond(res, item) {
    if (!item)
      return res
        .status(404)
        .json({ error: "Item no longer exists. Refresh the page." });
    res.json(item);
  }
  app.put("/api/items/:id", async (req, res) => {
    const data = details.parse(req.body);
    respond(
      res,
      await items.findOneAndUpdate(
        { _id: req.itemId },
        { $set: data },
        { returnDocument: "after" },
      ),
    );
  });
  app.post("/api/items/:id/adjust", async (req, res) => {
    const change = adjustment.parse(req.body);
    // Check the resulting balance in the same write that records the movement.
    const item = await items.findOneAndUpdate(
      {
        _id: req.itemId,
        quantity: { $gte: -change.delta, $lte: limit - change.delta },
      },
      {
        $inc: { quantity: change.delta },
        $push: {
          history: { $each: [{ ...change, at: new Date() }], $slice: -50 },
        },
      },
      { returnDocument: "after" },
    );
    if (!item && (await items.findOne({ _id: req.itemId })))
      return res
        .status(409)
        .json({
          error:
            "Stock must stay between 0 and 999999. Check the latest balance.",
        });
    respond(res, item);
  });
  app.delete("/api/items/:id", async (req, res) => {
    respond(res, await items.findOneAndDelete({ _id: req.itemId }));
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Unknown endpoint." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err instanceof z.ZodError) {
      const issue = err.issues[0];
      return res
        .status(400)
        .json({
          error: [issue.path[0], issue.message].filter(Boolean).join(" — "),
        });
    }
    if (err.code === 11000)
      return res.status(409).json({ error: "This SKU is already in use." });
    if (err.status >= 400 && err.status < 500)
      return res.status(err.status).json({ error: "Invalid request body." });
    console.error(err.name);
    res
      .status(500)
      .json({ error: "Unable to access inventory. Try again later." });
  });
  return app;
}
