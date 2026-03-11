# Telegram Bot Node Patterns

## Error Handling
- Add `onError: continueRegularOutput` on ALL Send Message nodes — bot crashes when user has blocked it.
- Same for loyalty/notification messages to external users.

## Inline Keyboard
- After `AnswerCallback`, use `editMessageReplyMarkup` to remove inline keyboard (double-press fix).
- Never send empty buttons — both `text` and `callback_data` must be non-empty, otherwise Telegram returns "Bad request".

## Expressions
- Use `={{ }}` (single equals). Double equals `=={{ }}` is a common typo that breaks expressions.

## Cancel Flow
- Telegram bot cancel does NOT call `/webhook/booking/cancel` API — it directly updates Google Sheets via `Cancel Booking Sheets` node.

## Callback Routing
- Step check alone is not enough — add `callbackData startsWith "service_"` / `"master_"` with AND combinator to prevent text commands from triggering booking step handlers.
