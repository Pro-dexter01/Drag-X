# DRAG X WhatsApp Bot

This service is the persistent WhatsApp runtime for DRAG X.

## Safety rules

- Never broadcast to contacts or groups.
- Never automatically send promotional messages.
- Never join groups.
- Ignore group chats.
- Only respond to direct messages and supported commands.
- Premium access must be verified against DRAG X before protected sensitivity generation is enabled.

## Render

Build command:

cd bot && npm install

Start command:

cd bot && npm start

The service exposes:

- GET /health
- GET /connection
- POST /pairing-code
- POST /disconnect

## Important production note

WhatsApp session credentials must live on persistent storage. A Render service with an ephemeral filesystem can lose the linked session after a restart. Before relying on this in production, configure persistent storage or move the auth-state storage to a durable encrypted store.

The bot intentionally starts with a narrow command surface. The DRAG X sensitivity questionnaire and premium entitlement checks should be wired to the existing DRAG X/Supabase functions before enabling paid-user generation.
