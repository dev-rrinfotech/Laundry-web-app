import { Request, Response } from "express";
import sharp from "sharp";
import path from "path";
import fs from "fs";

const MAX_SIZE = 250 * 1024; // 250 KB

export const uploadFile = async (req: Request, res: Response) => {
  try {
    if (!req.file)
      return res.status(400).json({ error: "No file uploaded" });

    const originalPath = req.file.path;

    // Output final filename
    const outputFilename = `${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}.jpg`;
    const outputPath = path.join(
      path.resolve(__dirname, "../../uploads"),
      outputFilename
    );

    // Load the image into Sharp
    let quality = 80; // start with good quality
    let buffer = await sharp(originalPath)
      .jpeg({ quality })
      .toBuffer();

    // ITERATIVELY COMPRESS UNTIL < 250 KB
    while (buffer.length > MAX_SIZE && quality > 20) {
      quality -= 10;
      buffer = await sharp(originalPath)
        .jpeg({ quality })
        .toBuffer();
    }

    // Save optimized file
    fs.writeFileSync(outputPath, buffer);

    // Delete raw unoptimized original
    fs.unlinkSync(originalPath);

    return res.json({ url: `/uploads/${outputFilename}` });

  } catch (error) {
    console.error("upload error:", error);
    return res.status(500).json({ error: "Upload failed" });
  }
};
