# Backup 2026-01-31 - Booking System Working State

## Status
All booking system workflows are working correctly at this point.

## Saved Workflows

| File | Workflow ID | Description |
|------|-------------|-------------|
| booking_telegram_v5.json | uj2f8C-ic5uRw-j3ICCeN | Main client bot - booking flow |
| booking_core_v1.json | NTgVO4vV6IPFOobH | Backend API for booking operations |
| booking_admin_v1.json | 1ertHx33NACBt5Fi | Admin bot for managing bookings |
| booking_reminders_v1.json | xAIhPiVY4wMEelJM | Reminder notifications (24h/2h) |

## Working Features
- Language selection (Russian/Armenian)
- Service selection
- Date and time selection
- Name input
- Booking confirmation
- Booking creation in Google Sheets
- "My bookings" button and command
- Admin commands (/today, /tomorrow, /week, /all, /masters)

## Credentials IDs
- Main Telegram Bot: eEhbt5z6091P66ku
- Admin Telegram Bot: mMq3S8NuUQwrKfEf
- Google Service Account: ypGtvl5d70V4d3k3

## Google Sheet
- Document ID: 1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo
- Bookings sheet gid: 515595823
- Masters sheet gid: 626703212

## API Key
- YOUR_API_KEY_HERE

## How to Restore
To restore a workflow from backup:

```bash
# 1. Read the backup file and remove metadata fields
# 2. PUT to n8n API:
curl -X PUT "https://booking-n8n.duckdns.org/api/v1/workflows/{WORKFLOW_ID}" \
  -H "X-N8N-API-KEY: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d @backup_file.json

# 3. Activate the workflow:
curl -X POST "https://booking-n8n.duckdns.org/api/v1/workflows/{WORKFLOW_ID}/activate" \
  -H "X-N8N-API-KEY: YOUR_API_KEY"
```

Note: Before restoring, you need to remove these fields from JSON:
- updatedAt, createdAt, id, active, isArchived, description
- Keep only: name, nodes, connections, settings
