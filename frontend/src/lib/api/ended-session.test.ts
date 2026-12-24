import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { importsApi } from "@/features/imports/api/imports-api";
import { mediaApi } from "@/features/media/api";

import { apiRequest, sessionEndedEvent } from "./api-client";

const notify = vi.fn();
let uploadStatus: number;

class FakeUpload {
  status = 0;
  responseText = "{}";
  upload = {};
  withCredentials = false;
  onload = () => {};
  open() {}
  setRequestHeader() {}
  abort() {}
  send() {
    this.status = uploadStatus;
    this.onload();
  }
}

beforeEach(() => {
  notify.mockClear();
  window.addEventListener(sessionEndedEvent, notify);
  vi.stubGlobal("XMLHttpRequest", FakeUpload);
});

afterEach(() => {
  window.removeEventListener(sessionEndedEvent, notify);
  vi.unstubAllGlobals();
});

test.each([
  [401, undefined, 1],
  [401, "invalid_credentials", 0],
  [403, undefined, 0],
  [403, "password_change_required", 0],
  [400, undefined, 0],
  [500, undefined, 0],
])(
  "status %i with code %s reports %i ended sessions",
  async (status, code, calls) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ code }, { status })),
    );

    await expect(apiRequest("/api/players")).rejects.toMatchObject({ status });

    expect(notify).toHaveBeenCalledTimes(calls);
  },
);

const file = new File(["x"], "x.csv");
const signal = new AbortController().signal;
const uploads = {
  import: () => importsApi.upload({}, file, () => {}, signal),
  media: () =>
    mediaApi.upload(
      { teamId: "t", category: "VIDEO", title: "x" },
      file,
      () => {},
      signal,
    ),
};

test.each([
  ["import", 401, 1],
  ["import", 403, 0],
  ["media", 401, 1],
  ["media", 403, 0],
] as const)(
  "%s upload with status %i reports %i ended sessions",
  async (kind, status, calls) => {
    uploadStatus = status;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          csrfTokenHeaderName: "X-CSRF-TOKEN",
          requestToken: "test-csrf",
        }),
      ),
    );

    await expect(uploads[kind]()).rejects.toThrow();

    expect(notify).toHaveBeenCalledTimes(calls);
  },
);
