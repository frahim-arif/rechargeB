
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

require("dotenv").config();

const uri = process.env.MONGO_URI;

if (!uri || !uri.startsWith("mongodb")) {
  console.error("ERROR: Atlas MONGO_URI not found in .env");
  process.exit(1);
}

const authority = uri.match(/^mongodb(?:\+srv)?:\/\/(?:[^@]+@)?([^/]+)/);
const afterHost = uri.replace(/^mongodb(?:\+srv)?:\/\/[^/]+/, "");
const database = afterHost.split("?")[0].replace(/^\//, "");

console.log("Atlas host:", authority ? authority[1] : "Unknown");
console.log("Database:", database || "Not specified");

if (!uri.includes("mongodb.net") || database !== "recharge") {
  console.error("STOP: Expected the old Atlas recharge database. Check .env.");
  process.exit(1);
}

const tool = "C:\\Users\\frahim\\Downloads\\mongodb-database-tools-windows-x86_64-100.20.1\\mongodb-database-tools-windows-x86_64-100.20.1\\bin\\mongodump.exe";

const folder = "D:\\Recharge M\\backup";
const output = path.join(folder, "recharge-atlas-backup.archive.gz");

fs.mkdirSync(folder, { recursive: true });

console.log("\nStarting Atlas backup...");

const result = spawnSync(
  tool,
  [
    "--uri=" + uri,
    "--db=recharge",
    "--archive=" + output,
    "--gzip"
  ],
  { stdio: "inherit", windowsHide: true }
);

if (result.error) {
  console.error("Backup tool error:", result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  console.error("Backup failed. Exit code:", result.status);
  process.exit(result.status || 1);
}

console.log("\nBACKUP COMPLETED");
console.log("Backup file:", output);
console.log("File size:", fs.statSync(output).size, "bytes");
