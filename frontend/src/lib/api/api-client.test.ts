import { afterEach, expect, test, vi } from "vitest";

import { apiRequest } from "./api-client";
import { ApiError } from "./api-errors";

afterEach(() => vi.unstubAllGlobals());

// Spec 0003 AC-5: same origin requests and the supported ProblemDetails shapes.
test.each([
  {
    body: { traceId: "flat-trace", errors: { email: ["Invalid email."] } },
    trace: "flat-trace",
  },
  {
    body: {
      extensions: {
        traceId: "nested-trace",
        errors: { email: ["Invalid email."], invalidEntry: [123] },
      },
    },
    trace: "nested-trace",
  },
  {
    body: {
      requestId: "legacy-request",
      extensions: { email: ["Invalid email."], status: 422 },
    },
    trace: "legacy-request",
  },
])(
  "normalizes validation errors and the $trace identifier",
  async ({ body, trace }) => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ title: "Validation failed", ...body }), {
        status: 422,
        headers: { "Content-Type": "Application/Problem+JSON; Charset=UTF-8" },
      }),
    );
    vi.stubGlobal("fetch", fetch);

    await expect(apiRequest("/api/players")).rejects.toMatchObject({
      status: 422,
      title: "Validation failed",
      traceId: trace,
      validationErrors: { email: ["Invalid email."] },
    });
    expect(fetch).toHaveBeenCalledWith(
      "/api/players",
      expect.objectContaining({ credentials: "include" }),
    );
  },
);

test("keeps a server failure trace while hiding unsafe diagnostic text from display fields", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json(
        {
          title: "Private exception title",
          detail: "Private database diagnostic",
          traceId: "server-trace",
          errors: { email: ["Private diagnostic"] },
        },
        { status: 500 },
      ),
    ),
  );

  await expect(apiRequest("/api/auth/login")).rejects.toMatchObject({
    name: "ApiError",
    status: 500,
    message: "Zahtjev nije uspio.",
    title: "Zahtjev nije uspio.",
    detail: null,
    traceId: "server-trace",
    validationErrors: null,
  });
});

test("notifies the application of the password gate and still rejects the request", async () => {
  const getResponse = vi.fn((code: string) =>
    Response.json({ extensions: { code } }, { status: 403 }),
  );
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockImplementationOnce(() => getResponse("forbidden"))
      .mockImplementationOnce(() => getResponse("password_change_required")),
  );
  const notify = vi.fn();
  const eventName = "auth:password-change-required";
  window.addEventListener(eventName, notify);

  try {
    await expect(apiRequest("/api/players")).rejects.toMatchObject({
      code: "forbidden",
    });
    expect(notify).not.toHaveBeenCalled();

    const failure = apiRequest("/api/players");
    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      code: "password_change_required",
    });
    expect(notify).toHaveBeenCalledTimes(1);
  } finally {
    window.removeEventListener(eventName, notify);
  }
});
