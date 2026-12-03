import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";

const API = "https://addons.mozilla.org/api/v5";

const LOCALE = "en-US";

export type Credentials = { issuer: string; secret: string };

export type Listing = {
  categories: string[];
  description: string;
  homepage: string;
  summary: string;
  support_email: string;
  support_url: string;
  tags: string[];
};

export type Screenshot = { caption: string; image: Blob; name: string };

type Preview = { id: number };

export const token = ({ issuer, secret }: Credentials, now = Date.now()) => {
  const issued = Math.floor(now / 1000);

  return new SignJWT()
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setJti(randomUUID())
    .setIssuedAt(issued)
    .setExpirationTime(issued + 60)
    .sign(new TextEncoder().encode(secret));
};

const translated = (value: string) => ({ [LOCALE]: value });

const THROTTLED = 429;

const ATTEMPTS = 16;

const pause = (seconds: number) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));

const waitFor = async (response: Response) => {
  const header = Number(response.headers.get("Retry-After"));
  if (header > 0) return header;

  const [, seconds] = /in (\d+) seconds/.exec(await response.text()) ?? [];

  return Number(seconds ?? 60);
};

export const amo = (
  credentials: Credentials,
  guid: string,
  send: typeof fetch = fetch,
  sleep: (seconds: number) => Promise<unknown> = pause,
) => {
  const addon = `${API}/addons/addon/${encodeURIComponent(guid)}/`;

  const request = async (
    method: string,
    url: string,
    body?: FormData | Record<string, unknown>,
  ) => {
    const attempt = async () =>
      send(url, {
        body: body instanceof FormData ? body : body && JSON.stringify(body),
        headers: {
          Authorization: `JWT ${await token(credentials)}`,
          ...(body && !(body instanceof FormData)
            ? { "Content-Type": "application/json" }
            : {}),
        },
        method,
      });

    let response = await attempt();
    for (
      let tries = 1;
      response.status === THROTTLED && tries < ATTEMPTS;
      tries++
    ) {
      await sleep((await waitFor(response)) + 1);
      response = await attempt();
    }
    if (!response.ok)
      throw new Error(
        `${method} ${url} failed with ${response.status}: ${await response.text()}`,
      );

    return response.status === 204 ? undefined : response.json();
  };

  return {
    describe: (listing: Listing) =>
      request("PATCH", addon, {
        categories: listing.categories,
        description: translated(listing.description),
        homepage: translated(listing.homepage),
        summary: translated(listing.summary),
        support_email: translated(listing.support_email),
        support_url: translated(listing.support_url),
        tags: listing.tags,
      }),

    show: async (screenshots: Screenshot[]) => {
      const { previews } = (await request("GET", addon)) as {
        previews: Preview[];
      };

      for (const [
        position,
        { caption, image, name },
      ] of screenshots.entries()) {
        const form = new FormData();
        form.append("image", image, name);
        form.append("position", String(position));
        const { id } = (await request(
          "POST",
          `${addon}previews/`,
          form,
        )) as Preview;
        await request("PATCH", `${addon}previews/${id}/`, {
          caption: translated(caption),
        });
      }

      for (const { id } of previews)
        await request("DELETE", `${addon}previews/${id}/`);
    },
  };
};
