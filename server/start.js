import { MongoClient } from "mongodb";
import { createApp, opening } from "./app.js";
import { categories } from "../shared/items.js";
const demo = process.argv.includes("--demo");
const temp = demo
  ? await (await import("./temporary.js")).temporaryDatabase()
  : null;
const client = new MongoClient(
  temp?.getUri("shelf") ||
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/shelf",
  { serverSelectionTimeoutMS: 5000 },
);
try {
  await client.connect();
  const db = client.db();
  const app = await createApp(db, demo);
  if (demo) {
    const samples = [
      ["Wireless Mouse", "EL-001", 0, 24, 10],
      ["A5 Grid Notebook", "ST-002", 1, 6, 10],
      ["Desk Lamp", "FU-003", 2, 0, 4],
      ["USB-C Hub", "EL-004", 0, 16, 5],
      ["Coffee Beans", "KT-005", 3, 3, 5],
      ["Packing Tape", "SU-006", 4, 32, 10],
      ["Office Chair", "FU-007", 2, 8, 3],
      ["Ballpoint Pens", "ST-008", 1, 45, 20],
      ["HDMI Cable", "EL-009", 0, 0, 5],
      ["Paper Cups", "KT-010", 3, 90, 30],
      ["Monitor Stand", "FU-011", 2, 4, 4],
      ["Shipping Labels", "SU-012", 4, 72, 20],
    ];
    await db
      .collection("items")
      .insertMany(
        samples
          .reverse()
          .map(([name, sku, index, quantity, minimum]) =>
            opening({
              name,
              sku,
              category: categories[index],
              quantity,
              minimum,
            }),
          ),
      );
  }
  const port = Number(process.env.PORT || 4100);
  const server = app.listen(port, "127.0.0.1", (err) => {
    if (err) {
      console.error("Cannot listen on port", port);
      shutdown();
      process.exitCode = 1;
      return;
    }
    console.log("Shelf running at http://127.0.0.1:" + port);
  });
  async function shutdown() {
    server.close();
    await client.close();
    await temp?.stop();
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch (error) {
  console.error("Startup failed. Check MongoDB and MONGODB_URI.", error.name);
  await client.close();
  await temp?.stop();
  process.exitCode = 1;
}
