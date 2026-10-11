# DRAG X social bypass verification

The Premium page includes a session-dismissible alternative-access notice and links to the social-task flow. The flow requires separate WhatsApp and TikTok screenshot evidence.

## Required deployment setup

1. Apply `supabase/migrations/20261011103000_social_bypass_evidence.sql` to the project's Supabase database.
2. Configure active rows in `social_links` with platform values exactly `WHATSAPP` and `TIKTOK`, the official destination URL, and a label matching the visible account/channel name. The existing admin social-link management should be used where available.
3. Set `GOOGLE_CLOUD_VISION_API_KEY` as a **server-side** environment secret in the deployment platform to enable OCR-based screenshot recognition. Never use a `VITE_` prefix for this secret.
4. Redeploy after adding the secret.

If Google Cloud Vision is not configured or its API request fails, evidence is securely stored in the private `social-task-evidence` bucket and marked `NEEDS_REVIEW`; an administrator can review it in **Admin → Premium Management → Social Bypass Verification**. OCR-based visual recognition is evidence only and cannot prove a live follow relationship.

## Access-key behavior

The site verifies screenshot evidence only. It does **not** generate, issue, reveal, or automatically deliver an access key after verification. Once both WhatsApp and TikTok tasks are verified, the user is directed to check the configured official DRAG X WhatsApp channel or TikTok account. The owner manually publishes the current access key there. Users then enter that published key on the existing access-key page.

No automatic reward-key database function is required; the social submissions table stores verification status and evidence only.

## Privacy and security

Evidence is stored in a private bucket, admin review URLs expire after five minutes, screenshot size is limited to 5 MB, and the upload endpoint checks MIME type against the image signature. The database table has no public/anonymous grants; access is mediated through server functions.
