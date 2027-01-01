// Temporary in-memory database for local testing: node scripts/local-db.mjs
import { MongoMemoryServer } from "mongodb-memory-server";

const server = await MongoMemoryServer.create({ instance: { port: 27099, dbName: "biennale" } });
console.log(`MONGODB_URI=${server.getUri("biennale")}`);
