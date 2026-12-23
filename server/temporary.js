import { MongoMemoryServer } from "mongodb-memory-server-core";
export function temporaryDatabase() {
  return MongoMemoryServer.create({
    binary: { version: "7.0.24" },
    instance: { ip: "127.0.0.1", args: ["--wiredTigerCacheSizeGB", "0.25"] },
  });
}
