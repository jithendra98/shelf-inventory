import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
import { sampleItems } from "../shared/samples.js";
const demo = process.argv.includes("--demo");
const hosted = demo && process.argv.includes("--public");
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
    await db.collection("items").insertMany(sampleItems().reverse());
  }
  const port = Number(process.env.PORT || 4100);
  const server = app.listen(port, hosted ? "0.0.0.0" : "127.0.0.1", (err) => {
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
