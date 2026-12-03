import { decodeProtectedHeader, jwtVerify } from "jose";
import { describe, expect, it, vi } from "vitest";
import { amo, type Listing, token } from "../../../scripts/store/amo";

const CREDENTIALS = { issuer: "user:1:2", secret: "secret" };

const ADDON =
  "https://addons.mozilla.org/api/v5/addons/addon/roman%40lerchster.dev/";

const LISTING: Listing = {
  categories: ["photos-music-videos"],
  description: "**Features**",
  homepage: "https://github.com/roman-16/simple-youtube",
  summary: "Declutter YouTube.",
  support_email: "roman@lerchster.dev",
  support_url: "https://github.com/roman-16/simple-youtube",
  tags: ["youtube"],
};

const processed = (id: number) => ({ id, image_size: [1280, 800] });

const unprocessed = (id: number) => ({ id, image_size: [] });

const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

const client = (...responses: Response[]) => {
  const send = vi.fn<typeof fetch>();
  for (const response of responses) send.mockResolvedValueOnce(response);
  const sleep = vi.fn(async (_seconds: number) => {});

  return {
    firefox: amo(CREDENTIALS, "roman@lerchster.dev", send, sleep),
    send,
    sleep,
  };
};

const calls = (send: ReturnType<typeof vi.fn<typeof fetch>>) =>
  send.mock.calls.map(([url, init]) => `${init?.method} ${url}`);

describe("token", () => {
  it("signs a short-lived JWT the way AMO checks it", async () => {
    const signed = await token(CREDENTIALS, 1_700_000_000_000);

    expect(decodeProtectedHeader(signed)).toEqual({ alg: "HS256", typ: "JWT" });
    const { payload } = await jwtVerify(
      signed,
      new TextEncoder().encode("secret"),
      { currentDate: new Date(1_700_000_010_000) },
    );
    expect(payload).toMatchObject({
      exp: 1_700_000_060,
      iat: 1_700_000_000,
      iss: "user:1:2",
    });
    expect(payload.jti).toEqual(expect.any(String));
  });

  it("never repeats itself", async () => {
    expect(await token(CREDENTIALS)).not.toBe(await token(CREDENTIALS));
  });
});

describe("amo", () => {
  it("writes the listing text in English", async () => {
    const { firefox, send } = client(reply(200, {}));

    await firefox.describe(LISTING);

    const [url, init] = send.mock.calls[0] ?? [];
    expect(url).toBe(ADDON);
    expect(init?.method).toBe("PATCH");
    expect(init?.headers).toMatchObject({
      Authorization: expect.stringMatching(/^JWT /),
      "Content-Type": "application/json",
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      categories: ["photos-music-videos"],
      description: { "en-US": "**Features**" },
      homepage: { "en-US": "https://github.com/roman-16/simple-youtube" },
      summary: { "en-US": "Declutter YouTube." },
      support_email: { "en-US": "roman@lerchster.dev" },
      support_url: { "en-US": "https://github.com/roman-16/simple-youtube" },
      tags: ["youtube"],
    });
  });

  it("puts the new screenshots up before it takes the old ones down", async () => {
    const { firefox, send } = client(
      reply(200, { previews: [processed(7)] }),
      reply(201, unprocessed(11)),
      reply(200, { previews: [processed(7), processed(11)] }),
      reply(200, {}),
      reply(201, unprocessed(12)),
      reply(200, { previews: [processed(7), processed(11), processed(12)] }),
      reply(200, {}),
      reply(204),
    );

    await firefox.show([
      { caption: "First", image: new Blob(["1"]), name: "screenshot-1.png" },
      { caption: "Second", image: new Blob(["2"]), name: "screenshot-2.png" },
    ]);

    expect(calls(send)).toEqual([
      `GET ${ADDON}`,
      `POST ${ADDON}previews/`,
      `GET ${ADDON}`,
      `PATCH ${ADDON}previews/11/`,
      `POST ${ADDON}previews/`,
      `GET ${ADDON}`,
      `PATCH ${ADDON}previews/12/`,
      `DELETE ${ADDON}previews/7/`,
    ]);
    const form = send.mock.calls[4]?.[1]?.body as FormData;
    expect(form.get("position")).toBe("1");
    expect((form.get("image") as File).name).toBe("screenshot-2.png");
    expect(JSON.parse(String(send.mock.calls[6]?.[1]?.body))).toEqual({
      caption: { "en-US": "Second" },
    });
  });

  it("captions a screenshot only once AMO has processed it", async () => {
    const { firefox, send, sleep } = client(
      reply(200, { previews: [] }),
      reply(201, unprocessed(11)),
      reply(200, { previews: [unprocessed(11)] }),
      reply(200, { previews: [unprocessed(11)] }),
      reply(200, { previews: [processed(11)] }),
      reply(200, {}),
    );

    await firefox.show([
      { caption: "First", image: new Blob(["1"]), name: "screenshot-1.png" },
    ]);

    expect(calls(send).slice(2)).toEqual([
      `GET ${ADDON}`,
      `GET ${ADDON}`,
      `GET ${ADDON}`,
      `PATCH ${ADDON}previews/11/`,
    ]);
    expect(sleep.mock.calls).toEqual([[5], [5]]);
  });

  it("gives up on a screenshot AMO does not process", async () => {
    const checks = Array.from({ length: 60 }, () =>
      reply(200, { previews: [unprocessed(11)] }),
    );
    const { firefox, send } = client(
      reply(200, { previews: [] }),
      reply(201, unprocessed(11)),
      ...checks,
    );

    await expect(
      firefox.show([
        { caption: "First", image: new Blob(["1"]), name: "screenshot-1.png" },
      ]),
    ).rejects.toThrow(
      "AMO did not finish processing screenshot 11 within 5 minutes",
    );
    expect(send).toHaveBeenCalledTimes(62);
  });

  it("waits out a throttle as long as AMO asks, then tries again", async () => {
    const { firefox, send, sleep } = client(
      new Response(
        '{"detail":"Request was throttled. Expected available in 36 seconds."}',
        { status: 429 },
      ),
      new Response(null, { headers: { "Retry-After": "5" }, status: 429 }),
      reply(200, {}),
    );

    await firefox.describe(LISTING);

    expect(sleep.mock.calls).toEqual([[37], [6]]);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("gives up on a throttle that does not end", async () => {
    const throttled = Array.from(
      { length: 16 },
      () =>
        new Response(null, { headers: { "Retry-After": "1" }, status: 429 }),
    );
    const { firefox, send } = client(...throttled);

    await expect(firefox.describe(LISTING)).rejects.toThrow("failed with 429");
    expect(send).toHaveBeenCalledTimes(16);
  });

  it("stops at the first refusal and says what AMO answered", async () => {
    const { firefox } = client(
      new Response('{"summary":["Too long"]}', { status: 400 }),
    );

    await expect(firefox.describe(LISTING)).rejects.toThrow(
      `PATCH ${ADDON} failed with 400: {"summary":["Too long"]}`,
    );
  });
});
