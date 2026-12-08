// server/printController.ts
import express from "express";
import bodyParser from "body-parser";

const escpos = require("escpos");
escpos.USB = require("escpos-usb");

const router = express.Router();
router.use(bodyParser.json({ limit: "6mb" }));

function ensureAuth(req: any, res: any, next: any) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

// ----------------------
// POST /print/receipt
// ----------------------
router.post("/print-order", ensureAuth, async (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64" });
    }

    const imageBuffer = Buffer.from(imageBase64, "base64");

    const device = new escpos.USB(); // auto-detect first printer
    const printer = new escpos.Printer(device);

    escpos.Image.load(imageBuffer, (image: any) => {
      device.open((err: any) => {
        if (err) {
          console.error("Printer open error:", err);
          return res.status(500).json({ error: "Printer open failed" });
        }

        printer
          .align("ct")
          .raster(image, "dwdh")
          .cut()
          .close();

        res.json({ ok: true });
      });
    });

  } catch (err) {
    console.error("Print error:", err);
    res.status(500).json({ error: "Print failed" });
  }
});

export default router;
