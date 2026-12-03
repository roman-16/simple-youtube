import { createHmac, randomUUID } from "node:crypto";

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

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString("base64url");

export const token = ({ issuer, secret }: Credentials, now = Date.now()) => {
  const issued = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(
    JSON.stringify({
      exp: issued + 60,
      iat: issued,
      iss: issuer,
      jti: randomUUID(),
    }),
  );
  const signature = base64url(
    createHmac("sha256", secret).update(`${header}.${payload}`).digest(),
  );

  return `${header}.${payload}.${signature}`;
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
    const attempt = () =>
      send(url, {
        body: body instanceof FormData ? body : body && JSON.stringify(body),
        headers: {
          Authorization: `JWT ${token(credentials)}`,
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
