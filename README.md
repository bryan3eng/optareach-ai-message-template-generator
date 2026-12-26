# OptaReach AI Campaign Message Template Demo

Built with the OptaReach API. This small Next.js application demonstrates the documented campaign message-template generation workflow: inspect campaign-list response records, provide a platform and campaign ID, submit optional prompt context, and view or copy the returned `data` value.

> **Scope:** This is a transparent API demo, not a campaign manager. It does not send messages, change campaign state, or claim generated text is ready to send.

## Project overview

The project goal is to show how a client can call the OptaReach message-template generation operation without exposing the workspace API key. It is useful as a starting point for a multi-platform outreach API integration where the application should make request inputs, loading, empty, and error states visible.

The reference documents `GET /api/v1/platforms/{platform}/campaigns` as returning `{ data: array<Campaign> }`, but does not define the properties on a `Campaign` object. For that reason, this UI lets you load and inspect records without guessing an ID or display-name field; enter the campaign ID explicitly in the required field. Platform identifiers are also entered by the user because the supplied reference does not enumerate their values.

## Features

- Platform and campaign selection inputs, with a campaign-list call and raw record inspection.
- Optional `objective`, `tone`, and `contextNotes` prompt fields.
- Explicit template generation and regenerate actions.
- Raw generated response display and copy-to-clipboard action.
- Clear loading, empty, configuration, validation, permission, not-found, rate-limit, and upstream-error states.
- Server-side API key handling; the browser calls only this app's own route handlers.

## Architecture

```text
Browser UI
  ├── GET /api/campaigns?platform=…
  │     └── OptaReach GET /api/v1/platforms/{platform}/campaigns
  └── POST /api/generate
        └── OptaReach POST /api/v1/platforms/{platform}/campaigns/{campaignId}/message-template/generate
```

`src/lib/optareach.ts` is the server-side API client and transport boundary. It uses the documented `x-api-key` header, API base URL `https://optareach.com`, and documented paths. The Next.js route handlers read `OPTAREACH_API_KEY` from the server environment, validate browser input, and do not forward unknown generation fields. API responses are displayed without assuming undocumented fields inside the campaign or template objects.

## Screenshot

No screenshot is included. The UI is generated at runtime and this repository does not contain a verified capture.

## Requirements and installation

- Node.js 20 or newer (Next.js 15 runtime requirement)
- An OptaReach workspace API key with access to the relevant platform and campaign

```bash
npm install
cp .env.example .env.local
```

Put your key in `.env.local`:

```dotenv
OPTAREACH_API_KEY=your_workspace_api_key
```

Do not commit `.env.local`. The key is read only by server routes; it is not a `NEXT_PUBLIC_` variable and is not embedded into browser code.

Start the development server:

```bash
npm run dev
```

Open <http://localhost:3000>. Production build and start:

```bash
npm run build
npm start
```

Without a configured key, the API routes return a configuration error and the UI explains that the service is unavailable; no fake campaign records or generated messages are shown.

## Environment variables

| Variable | Required | Use |
|---|---:|---|
| `OPTAREACH_API_KEY` | Yes, for API calls | Workspace API key sent server-to-server as `x-api-key`. |

`.env.example` contains the variable name but no credential.

## API usage

The campaign list request is `GET /api/v1/platforms/{platform}/campaigns`. The generation request is `POST /api/v1/platforms/{platform}/campaigns/{campaignId}/message-template/generate` with only these documented optional JSON properties:

```json
{
  "objective": "Introduce the service to a relevant prospect",
  "tone": "Warm and concise",
  "contextNotes": "Use a clear, low-pressure call to action"
}
```

These are example inputs, not live data. The API reference documents a successful generation envelope as `{ "data": MessageTemplate }`, but does not specify the `MessageTemplate` object's fields. The UI therefore renders the `data` value as JSON rather than assuming a property such as `text` or `content`.

Browser usage (the browser does **not** call OptaReach directly):

```ts
const response = await fetch("/api/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    platform: "your-platform-value",
    campaignId: "your-campaign-id",
    objective: "Start a relevant conversation",
    tone: "Helpful",
    contextNotes: "Keep the message brief",
  }),
});
const result = await response.json();
```

The strings above are caller inputs, not claims about valid platform or campaign values. Consult your workspace and the [OptaReach campaign API reference](https://docs.optareach.com/api-reference/campaigns/list-campaigns). The app explicitly distinguishes authentication/permission failures (401/403), not found (404), validation (400/422), rate limits (429), and other upstream failures. It does not retry automatically; retrying a generation call is an explicit user action.

## Local tests

```bash
npm test
```

Unit tests stub `fetch` at the transport boundary and require neither API credentials nor network access. They cover documented URL/method/header/body construction, successful responses, and upstream failure handling. The project does not include an opt-in live integration test.

## Project structure

```text
src/app/                 Next.js UI, layout, styles, and same-origin API routes
src/app/api/campaigns/   Server-side campaign-list proxy
src/app/api/generate/    Server-side template-generation proxy
src/lib/optareach.ts     OptaReach HTTP client and request types
src/lib/api-errors.ts    HTTP status to user-facing error categories
 tests/                  Offline transport-level unit tests
```

## Limitations and safe use

- Campaign and message-template object properties are intentionally treated as opaque because the provided API reference does not define their fields.
- The reference does not enumerate platform identifiers; enter a platform accepted by your workspace/API.
- A valid API key and authorization are required for live requests. Network access, workspace permissions, and provider rate limits are outside this demo's control.
- Generated content is shown for human review. This demo does not send it, save it, mutate campaigns, or assert deliverability, compliance, or account health.
- Protect the workspace key and review OptaReach guidance and applicable platform policies before using any generated content in a real workflow.

## Contributing

Issues and pull requests are welcome. Keep API paths, request bodies, and response assumptions aligned with the official documentation; add offline tests for changes to the API boundary. Do not add credentials, fabricated provider responses presented as real, or automatic sending behavior.

## License

MIT. See [LICENSE](LICENSE).

## Links

- [OptaReach](https://optareach.com)
- [OptaReach documentation](https://docs.optareach.com/)
- [Campaign API reference](https://docs.optareach.com/api-reference/campaigns/list-campaigns)

Explore OptaReach at https://optareach.com.
