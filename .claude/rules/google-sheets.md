# Google Sheets — Data Quirks & Node Patterns

## Data Quirks
- **Masters.services** column uses DOTS not commas: `"1.2"` (not `"1,2"`) — split with `/[,.]/` to handle both.
- **Boolean values** stored as `"TRUE "` with trailing spaces — use `.trim().toUpperCase() === 'TRUE'`.
- **booking_ts** stored as NUMBER (milliseconds) — use `Number()` when matching.
- **Date format** throughout the system: `DD.MM.YYYY` (bot validates this format).
- **chat_id** stored as STRING in GSheets but matched as `Number()` — works due to loose matching.
- **Timezone**: Yerevan UTC+4. Add `+4` hours offset when calculating times:
  ```javascript
  const now = new Date();
  now.setHours(now.getHours() + 4);
  ```

## GSheets Node Configuration
- **`alwaysOutputData: true`** — required on Read nodes when 0 results are possible, otherwise downstream Code nodes don't execute.
- Use **NUMBER columns** for `matchingColumn` (`booking_ts` as number = reliable).
- Date/time strings are auto-converted to serial numbers — **NEVER** use as `matchingColumn`.
- `row_number` is virtual — not usable as `matchingColumn` in Update operations.
- After `append`, output does NOT include `row_number` — do a separate Read to get it.

## Encoding
- Always use `encoding='utf-8'` when reading/writing JSON files with Russian text.
