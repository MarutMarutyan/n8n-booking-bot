# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

n8n workflow automation system for Telegram booking bots. Primary use case: beauty salon appointment booking with multilingual support (Russian/Armenian).

## Architecture

```
┌─────────────────────┐     ┌─────────────────────┐
│ booking_telegram_v5  │────→│  booking_core_v1_v2  │────→ Google Sheets
│   (Telegram Bot)     │     │    (API Backend)     │
└─────────────────────┘     └─────────────────────┘
         │                            │
         │                            ↓
         │                  ┌─────────────────────┐
         │                  │  booking_admin_v2    │
         │                  │   (Admin Bot)        │
         │                  └─────────────────────┘
         │
         ↓
┌─────────────────────┐
│booking_reminders_v1  │────→ Scheduled notifications
└─────────────────────┘
```

**Data flow:**
- Client interacts with Telegram bot → state stored in n8n DataTable (`booking_state`)
- Bot sends booking to core API → saved to Google Sheets
- Core API notifies admin bot → admin receives inline buttons
- Reminders workflow runs on schedule → sends notifications 24h and 2h before appointments

## Workflow IDs (production)

| Workflow | ID | Status |
|---|---|---|
| booking_telegram_v5 | `uj2f8C-ic5uRw-j3ICCeN` | ACTIVE |
| booking_core_v1_v2 | `NTgVO4vV6IPFOobH` | ACTIVE (53 nodes) |
| booking_admin_v2 | `IP8CZIXQeB9ow5hJ` | ACTIVE |
| booking_admin_v1 | `1ertHx33NACBt5Fi` | DEACTIVATED (legacy) |

## Credentials (reference by ID in workflow JSON)

- Telegram account (client bot): `eEhbt5z6091P66ku`
- Admin Bot Telegram: `mMq3S8NuUQwrKfEf`
- Google Service Account: `ypGtvl5d70V4d3k3`
- Admin chat ID for notifications: `5328313377`

## n8n API Access

Base URL and credentials in `.env` file. API key stored as `N8N_API_KEY`.

**Management API endpoints:**
- `GET /workflows` - list all workflows
- `GET /workflows/{id}` - get workflow JSON
- `PUT /workflows/{id}` - update workflow
- `POST /workflows/{id}/activate` - activate workflow

## Booking Business API

Base URL: `http://localhost:5678/webhook/booking/`
Auth header: `x-api-key: sk-booking-salon-2026-secret`

| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/services` | — | List active services |
| GET | `/masters?service_id=N` | — | List masters filtered by service |
| POST | `/check-availability` | `{master_id, date}` (DD.MM.YYYY) | Free time slots |
| POST | `/create` | booking data | Create booking |
| POST | `/list` | `{chat_id}` or `{all:true}` | List bookings |
| POST | `/cancel` | `{booking_ts}` | Cancel booking (external use) |

**Note:** Telegram bot cancel does NOT call `/cancel` API — it directly updates GSheets via `Cancel Booking Sheets` node.

## Google Sheets

**Spreadsheet ID:** `1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo`

| Sheet | gid |
|---|---|
| Bookings | 515595823 |
| Services | 1542284535 |
| Masters | 626703212 |
| Master_Schedules | 1057508834 |

**Bookings columns (A-U):**
A=chat_id, B=stage, C=name, D=service, E=date, F=time, G=master_id, H=master_name,
I=reminder_24h_sent, J=reminder_2h_sent, K=admin_action_at, L=service_id, M=workplace_id,
N=price, O=duration, P=confirmed_by, Q=confirmed_at, R=status, S=created_at, T=updated_at, U=booking_ts

## Implementation Patterns

Detailed rules auto-loaded from `.claude/rules/`:
- `n8n-api-patterns.md` — n8n API, partial updates, Code Node, webhooks, DataTable
- `google-sheets.md` — data quirks, matching rules, node config, timezone
- `telegram-bot.md` — error handling, callbacks, keyboard management

## Webhook / Server Setup

- **Permanent URL:** `https://n8n.n8nbooking.cv` (Cloudflare Named Tunnel, never changes)
- Cloudflare Tunnel: `n8n-booking` (ID: f9fe1982-f9e3-40cb-9a11-df778b56f749), HEALTHY
- docker-compose at `~/n8n/docker-compose.yml` on VPS (45.76.88.118)
- Internal calls (between workflows) use `http://localhost:5678/webhook/...`
- If tunnel goes down: check `systemctl status cloudflared` on VPS

## Safety Rules

1. **Never delete workflows** - only update or create new
2. **Never activate** unless explicitly requested
3. **Design first** - output workflow JSON, wait for approval before pushing
4. **Always backup** before major changes - save to `backups/` folder

## Key Directories

- `workflows/` - n8n workflow JSON files (importable)
- `backups/` - workflow backups before modifications
- `docs/` - translations, feature specs, upgrade guides
- `scripts/` - helper scripts for workflow updates and checks
