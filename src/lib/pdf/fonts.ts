import fs from "node:fs";
import path from "node:path";
import { Font } from "@react-pdf/renderer";

// Full-charset Inter (₱, bullets and dashes in one file per weight), converted to TTF
// from the inter-ui package because react-pdf cannot subset its WOFF2 files.
const dir = path.join(process.cwd(), "src/assets/fonts");
const file = (name: string) => path.join(dir, `Inter-${name}.ttf`);

let registered = false;
export function registerFonts() {
  if (registered) return;
  Font.register({
    family: "Inter",
    fonts: [
      { src: file("Light"), fontWeight: 300 },
      { src: file("Regular"), fontWeight: 400 },
      { src: file("Italic"), fontWeight: 400, fontStyle: "italic" },
      { src: file("SemiBold"), fontWeight: 600 },
      { src: file("Bold"), fontWeight: 700 },
      { src: file("BoldItalic"), fontWeight: 700, fontStyle: "italic" },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

// A Buffer, not a path: react-pdf treats "D:\..." paths as URLs on Windows.
let logo: Buffer | null = null;
export const logoImage = () => {
  logo ??= fs.readFileSync(path.join(process.cwd(), "public/alipato-logo.png"));
  return { data: logo, format: "png" as const };
};
