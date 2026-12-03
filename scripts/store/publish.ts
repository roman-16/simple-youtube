import { readFileSync } from "node:fs";
import packageJson from "../../package.json";
import { FIREFOX_ADDON } from "../../wxt.config";
import { amo } from "./amo";
import { OUTPUT, SHOTS, screenshotFile } from "./listing";

const required = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);

  return value;
};

const firefox = amo(
  {
    issuer: required("FIREFOX_API_KEY"),
    secret: required("FIREFOX_API_SECRET"),
  },
  FIREFOX_ADDON,
);

await firefox.describe({
  ...JSON.parse(readFileSync("store/firefox.json", "utf8")),
  description: readFileSync(`${OUTPUT}/description.md`, "utf8"),
  summary: packageJson.description,
});

await firefox.show(
  SHOTS.map(({ caption }, index) => ({
    caption,
    image: new Blob([readFileSync(`${OUTPUT}/${screenshotFile(index)}`)], {
      type: "image/png",
    }),
    name: screenshotFile(index),
  })),
);

console.log("Firefox listing updated");
