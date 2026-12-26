import assert from "node:assert/strict";
import test from "node:test";
import { generateMessageTemplate, listCampaigns, OptaReachApiError } from "../src/lib/optareach";

const response = (body: string, status = 200) => new Response(body, { status });

test("lists campaigns through documented path with API key in server request", async () => {
  let requestedUrl = "";
  let requestedInit: RequestInit | undefined;
  const result = await listCampaigns("linkedin", {
    apiKey: "unit-test-key",
    fetchImpl: async (input, init) => {
      requestedUrl = String(input);
      requestedInit = init;
      return response('{"data":[]}');
    },
  });

  assert.equal(requestedUrl, "https://optareach.com/api/v1/platforms/linkedin/campaigns");
  assert.equal(new Headers(requestedInit?.headers).get("x-api-key"), "unit-test-key");
  assert.equal(requestedInit?.method, "GET");
  assert.deepEqual(result, { data: [] });
});

test("generates a template with only documented request fields", async () => {
  let requestedUrl = "";
  let requestedInit: RequestInit | undefined;
  const result = await generateMessageTemplate(
    "email",
    "campaign/one",
    { objective: "Introduce the product", tone: "Warm", contextNotes: "Keep it concise" },
    {
      apiKey: "unit-test-key",
      fetchImpl: async (input, init) => {
        requestedUrl = String(input);
        requestedInit = init;
        return response('{"data":{"text":"mock output"}}');
      },
    },
  );

  assert.equal(requestedUrl, "https://optareach.com/api/v1/platforms/email/campaigns/campaign%2Fone/message-template/generate");
  assert.equal(requestedInit?.method, "POST");
  assert.deepEqual(JSON.parse(String(requestedInit?.body)), {
    objective: "Introduce the product",
    tone: "Warm",
    contextNotes: "Keep it concise",
  });
  assert.deepEqual(result, { data: { text: "mock output" } });
});

test("surfaces upstream status and response body without assuming its schema", async () => {
  await assert.rejects(
    listCampaigns("linkedin", {
      apiKey: "unit-test-key",
      fetchImpl: async () => response('{"error":{"code":"not_found"}}', 404),
    }),
    (error: unknown) => {
      assert.ok(error instanceof OptaReachApiError);
      assert.equal(error.status, 404);
      assert.equal(error.responseBody, '{"error":{"code":"not_found"}}');
      return true;
    },
  );
});

test("preserves rate-limit responses as API errors", async () => {
  await assert.rejects(
    generateMessageTemplate("linkedin", "campaign-id", {}, {
      apiKey: "unit-test-key",
      fetchImpl: async () => response("", 429),
    }),
    (error: unknown) => error instanceof OptaReachApiError && error.status === 429,
  );
});
