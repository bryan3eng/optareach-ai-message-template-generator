---
title: "Building OptaReach AI Campaign Message Template Demo with the OptaReach API"
description: "A practical walkthrough of a campaign template integration, its server-side API boundary, state handling, and production edge cases."
tags: api, typescript, nextjs, sales
published: false
---

# Building an inspectable OptaReach campaign-template integration

A message-generation demo is easy to make look convincing: put a prompt box on a page, fill the output panel with plausible text, and call it an integration. The useful engineering work is less flashy. It is knowing which request can really be made, keeping credentials out of the browser, representing an undocumented object honestly, and making failure states visible instead of disguising them as empty success.

This repository, **OptaReach AI Campaign Message Template Demo**, is a small Next.js and TypeScript application built around the OptaReach public API. Its scope is deliberately narrow: list campaign records for a platform, submit optional prompt context to a campaign's message-template generation operation, and show the response for human inspection. It does not send the result, mutate campaign state, or invent an extra provider operation.

OptaReach: <https://optareach.com>  
Documentation: <https://docs.optareach.com/>  
Campaign API reference: <https://docs.optareach.com/api-reference/campaigns/list-campaigns>

## Start with the documented contract

The supplied public API reference gives the API base URL as `https://optareach.com`, and describes workspace API key authentication with the `x-api-key` header. It documents these operations for this workflow:

- `GET /api/v1/platforms/{platform}/campaigns`, which returns `{ data: array<Campaign> }`.
- `POST /api/v1/platforms/{platform}/campaigns/{campaignId}/message-template/generate`, which accepts optional `objective`, `tone`, and `contextNotes` strings and returns `{ data: MessageTemplate }` on success.

That contract does not specify the fields inside a Campaign or MessageTemplate object, nor does the supplied reference enumerate valid platform identifiers. Those omissions shape the interface. The app does not assume campaigns have `id`, `name`, or `messageTemplate` fields; it shows a campaign record as raw JSON and makes the operator enter the campaign ID explicitly. It also accepts a platform value rather than presenting an invented fixed platform menu. The generated `data` value is shown as JSON rather than guessing whether its text lives in `content`, `body`, or another property.

That approach is less magical than trying to infer a shape from a typical API, but it is more maintainable. A useful integration should not silently turn a documentation gap into an undocumented dependency.

## Keep the secret at the server boundary

The browser never receives `OPTAREACH_API_KEY`. A user action calls one of the app's same-origin Next.js route handlers, and only the server route calls OptaReach:

```text
Browser
  ├── GET /api/campaigns?platform=…
  │     └── GET OptaReach /api/v1/platforms/{platform}/campaigns
  └── POST /api/generate
        └── POST OptaReach /api/v1/platforms/{platform}/campaigns/{campaignId}/message-template/generate
```

`src/lib/optareach.ts` contains the HTTP transport and endpoint path construction. The route handlers read the key from the server environment and pass it to that client. The key is not a `NEXT_PUBLIC_` variable, a form field, or a value serialized into page props. `.env.example` names the setting without containing a credential.

The transport helper also provides a small, valuable test seam: it accepts a `fetch` implementation. Tests substitute a `Response` there, at the actual network boundary. This verifies the outbound URL, method, authentication header, and JSON body without relying on a live workspace or real campaign. It is not a mock API that pretends to be production data; the test responses exist only inside unit tests.

## Validate close to the application boundary

The generation route accepts only `platform`, `campaignId`, and the three documented optional prompt fields. It checks JSON shape, rejects unknown fields, requires the two path values, and verifies that supplied prompt inputs are strings. Empty optional strings are omitted from the upstream body. The client path-encodes platform and campaign identifiers, while the UI uses `encodeURIComponent` when it calls the local campaign-list route.

This validation is not a replacement for OptaReach validation. It catches malformed or accidentally expanded browser requests before they cross the provider boundary; the provider remains authoritative about whether a platform, campaign, account, or prompt is acceptable. It also gives the UI a clear local request error rather than making an unnecessary upstream call.

The exact generation body assembled by the UI is limited to documented properties:

```ts
{
  platform: platformValue,
  campaignId: campaignIdValue,
  objective: objectiveValue,
  tone: toneValue,
  contextNotes: contextValue
}
```

The two identifiers are consumed by the local route to construct the documented path; only the three prompt properties are sent in the JSON body to OptaReach. Optional values are left out when blank.

## Treat states as part of the API integration

A button that says “Generate” is not a complete user experience. The demo models separate loading states for fetching campaigns and generating a template. While a request is active, the relevant action is disabled and progress is visible. If the campaign list returns an empty array, the UI says that no campaigns were returned. Before a generation response exists, the output panel explains what is needed. A missing key produces an explicit server-configuration error instead of a fabricated empty result.

The API error mapper gives common HTTP outcomes distinct user-facing categories:

- `401` or `403`: authentication or permission problem.
- `404`: platform or campaign not found.
- `400` or `422`: rejected request or validation issue.
- `429`: rate limited; wait before trying again.
- Other unsuccessful statuses: upstream failure with the HTTP status shown.

The route preserves the upstream response body for inspection instead of assuming an undocumented error payload shape. This is useful during development, but production deployments should consider their logging and data-retention policies before exposing detailed provider error bodies to end users. The app does not retry automatically. Retrying a generation operation remains a deliberate user action, which avoids hiding latency, rate-limit responses, or provider-side behavior behind a retry loop.

A network failure or invalid JSON is handled separately from an HTTP error. The interface reports that the request could not be completed; it does not render an HTTP 200-shaped empty object as if that were a successful template.

## Human review stays in the loop

The result panel displays only the response's documented `data` envelope value. A copy control copies that visible JSON, and the regenerate action is available after a response exists. Neither action sends the content anywhere else. There is no automatic campaign update, no sending endpoint call, and no background generation on page load.

This distinction matters for outreach workflows. A generated draft should be reviewed for accuracy, relevance, platform requirements, and account health before anyone chooses to use it. A demo that calls a documented generation operation should not imply that it has approval to publish or send the result.

## Run it locally

Use Node.js 20 or newer, install dependencies, and configure a workspace API key in a local environment file:

```bash
npm install
cp .env.example .env.local
# Add OPTAREACH_API_KEY to .env.local; never commit the file.
npm run dev
```

Open `http://localhost:3000`, enter a platform identifier, and load campaign records. The API reference does not define campaign-object properties, so inspect the returned record and enter the correct campaign ID in the separate required field. Add any prompt context and explicitly choose **Generate template**. Without a configured API key, the application reports that it is not configured rather than using sample content.

Build and run the offline tests with:

```bash
npm run build
npm test
```

The tests exercise request construction plus successful and failing upstream transport responses with stubbed `fetch`. They do not need credentials, external services, or live API access. A production integration check would need to be separately opt-in and run only against a workspace and campaign the operator is authorized to use.

## What would need more work for production?

This repository is a demonstrator, not a claim that a short sample covers every deployment concern. A production application should confirm current platform values and campaign identifiers through the relevant workspace workflow, align permission handling with its authentication model, and decide how to retain or redact upstream error details. It should also add observability that never logs the API key or sensitive prompt content, establish rate-limit handling based on provider guidance, and test the exact currently documented response shape when the provider publishes it.

The API reference in scope does not define campaign or generated-template properties, so adding automatic ID extraction or rich text rendering requires a verified schema update first. Likewise, support for account-health guidance, delivery, campaign edits, or additional platform operations belongs in a separately scoped change grounded in their documented contracts. This demo does not claim those capabilities.

## Why keep the sample small?

A narrow integration boundary can be inspected quickly. The UI makes the user's inputs visible. The API client contains only the two documented requests. Server routes own the secret and input checks. Tests lock down the request details without pretending to exercise an actual OptaReach account. And the empty, permission, validation, rate-limit, configuration, and upstream cases are treated as product states rather than afterthoughts.

That is the practical foundation for an OptaReach API integration: use the contract that exists, keep unknowns visible, make the risky action explicit, and build forward only when documentation supports the next step.

---

This article is a local draft for the repository. It has not been submitted to DEV.to. A public GitHub URL was not supplied in the project configuration, so none is invented here.
