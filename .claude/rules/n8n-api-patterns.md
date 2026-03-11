# n8n API & Workflow Patterns

## DataTable Nodes
- State field is named `step` (not `state`). Use `$json.step`.
- Filter by `key = "chat_<chatId>"` to update specific user state.
- Missing `operation` defaults to "append" — always set `operation: "update"` explicitly.
- IF node: add `callbackData startsWith "service_"` / `"master_"` to prevent text commands from triggering booking steps.

## Code Node
- `fetch()` does NOT work in Code Node — use `this.helpers.httpRequest()` instead.
- `\n` causes `SyntaxError: Invalid or unexpected token` — use `String.fromCharCode(10)` for newlines.
- Python scripts escaping `$` in JSON — use heredoc or line-by-line concatenation.

## n8n API (workflow updates)
- PUT payload must contain ONLY: `{name, nodes, connections, settings, staticData}` — no extra fields.
- `updateNode` with `parameters` **replaces the entire parameters object** — always include ALL params, not just changed ones.
- Expressions like `={{ ... }}` in JSON cause "operations received as string" error in MCP tool — use `curl PUT` with full workflow JSON instead.
- Remove `active` field from PUT body — it is read-only.
- Workflow deactivates after PUT — call `POST /workflows/{id}/activate` after update.
- `WorkflowHasIssuesError` = node missing required parameters (not a browser-save issue).
- API updates apply immediately to runtime. No browser save needed.

## IF Node (v2.2+)
- Requires `conditions.options: {version: 2, leftValue: "", caseSensitive: true, typeValidation: "strict|loose"}`.
- Use `typeValidation: "loose"` when comparing mixed types (string vs number, boolean vs string).
- Step check + callback_data check with AND combinator for callback routing.

## Webhook Nodes
- Must have `webhookId` field set — otherwise webhook is not registered. Custom string values work (e.g. `"cancel-webhook-001"`).
