const fs = require("fs");
const path = require("path");

// Folder on the server's disk that holds uploaded images and videos.
// The database stores each file as "uploads/<name>", served at <backend URL>/uploads/<name>.
// Set UPLOAD_DIR to a folder outside the app (e.g. /home/<user>/uploads) so redeploys don't wipe it.
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads"));

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

module.exports = { UPLOAD_DIR };
