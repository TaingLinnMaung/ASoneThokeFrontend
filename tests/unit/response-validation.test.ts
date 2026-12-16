import { expect, it, vi } from "vitest";
import { ApiRequestError, apiErrorMessage, readProblem } from "@/app/lib/api/errors";
import { readResponse, request } from "@/app/lib/api/response";
import { empty, resource } from "@/app/lib/api/schemas/common";
import { user } from "@/app/lib/api/schemas/auth";
import { account } from "../setup/records";

const record = resource(user);

it.each(["<html>private</html>", "{", "null", "{}", '{"data":null}'])("rejects malformed success %#", async body => {
  await expect(readResponse(new Response(body), record)).rejects.toMatchObject({ status: 502, problem: {} });
});

it("accepts an empty success only for an endpoint that expects 204", async () => {
  const response = new Response(null, { status: 204 });
  await expect(readResponse(response, empty)).resolves.toBeUndefined();
  await expect(readResponse(response, record)).rejects.toMatchObject({ status: 502 });
  await expect(readResponse(new Response(""), empty)).rejects.toMatchObject({ status: 502 });
});

it("drops extra fields including private account data", async () => {
  const response = Response.json({ data: { ...account, access_token: "private" }, internal: 7 });
  expect(await readResponse(response, record)).toEqual({ data: account });
});

it("preserves typed field messages without internal exception data", () => {
  const errors = { name: ["Required"], email: ["Already registered"] };
  const parsed = readProblem({ errors, trace: "private" });
  expect(parsed).toEqual({ errors });
  expect(apiErrorMessage(new ApiRequestError(422, parsed))).toBe("Required Already registered");
});

it.each([null, ["oops"], { message: {} }, { errors: { name: "invalid" } }])("sanitizes invalid problems %#", value => {
  expect(readProblem(value)).toEqual({});
});

it.each([500, 502, 503])("hides internal server data on %i", async status => {
  const response = Response.json({ message: "private" }, { status });
  await expect(readResponse(response, record)).rejects.toMatchObject({ status, problem: {} });
});

it.each([400, 401, 403, 404, 409, 413, 422, 429])("offers fallback guidance for %i", status => {
  expect(apiErrorMessage(new ApiRequestError(status, {}))).not.toBe("The request could not be completed.");
});

it("does not expose network details", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("private network detail")));
  await expect(request("/account", record)).rejects.toMatchObject({ status: 0, message: expect.stringMatching(/Unable to reach/) });
});

it("keeps cancellation distinct when aborted during JSON consumption", async () => {
  const response = new Response();
  const abort = new DOMException("Cancelled", "AbortError");
  vi.spyOn(response, "json").mockRejectedValue(abort);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
  await expect(request("/account", record)).rejects.toBe(abort);
});
