import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { launch } from "../chrome";
import {
  excerpt,
  OUTPUT,
  SHOTS,
  screenshotFile,
  toAmo,
  toPlainText,
} from "./listing";
import { capturePopup, compose, frame, STORE } from "./pictures";

const EXTENSION = resolve(".output/chrome-mv3");

const describe = () => {
  const description = excerpt(readFileSync("README.md", "utf8"));

  writeFileSync(`${OUTPUT}/description.md`, `${toAmo(description)}\n`);
  writeFileSync(`${OUTPUT}/description.txt`, `${toPlainText(description)}\n`);
};

const photograph = async () => {
  const chrome = await launch();

  try {
    const id = await chrome.extension(EXTENSION);

    for (const [index, shot] of SHOTS.entries()) {
      const popup = await capturePopup(chrome, id, shot, "dark");
      writeFileSync(
        `${OUTPUT}/${screenshotFile(index)}`,
        await compose(chrome, frame(shot.caption, popup), STORE, "dark"),
      );
    }
  } finally {
    chrome.close();
  }
};

rmSync(OUTPUT, { force: true, recursive: true });
mkdirSync(OUTPUT, { recursive: true });
describe();
await photograph();
console.log(`Store listing written to ${OUTPUT}`);
