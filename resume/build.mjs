// Prints resume/resume.html to public/resume.pdf with the Chrome on this computer.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const chrome =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const path = (file) => fileURLToPath(new URL(file, import.meta.url));

execFileSync(
  chrome,
  [
    "--headless=new",
    "--no-pdf-header-footer",
    `--print-to-pdf=${path("../public/resume.pdf")}`,
    new URL("resume.html", import.meta.url).href,
  ],
  { stdio: "ignore", timeout: 60_000 },
);
console.log("Wrote public/resume.pdf");
