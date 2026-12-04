const fs = require("fs/promises");
const path = require("path");
const { UPLOAD_DIR } = require("../config/uploads");

// Saves an uploaded file (multer memory storage) to the uploads folder on disk
// and returns the path stored in the database, e.g. "uploads/1771348576836-p0rqxv.jpg".
async function saveUploadedFile(file) {
  try {
    const fileExtension = (file.originalname.split(".").pop() || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const name = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${
      fileExtension ? `.${fileExtension}` : ""
    }`;

    await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);

    return `uploads/${name}`;
  } catch (error) {
    console.error("File upload error:", error);
    throw new Error("File upload failed");
  }
}

// uploadFileToS3 kept as an alias so the existing controllers keep working unchanged
module.exports = { saveUploadedFile, uploadFileToS3: saveUploadedFile };
