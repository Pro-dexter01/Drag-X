# DRAG X social bypass verification

The Premium page includes a session-dismissible alternative-access notice and links to the social-task flow. The flow requires separate WhatsApp and TikTok screenshot evidence.

## Required deployment setup

1. Apply `supabase/migrations/20261011103000_social_bypass_evidence.sql` to the project's Supabase database.
2. Configure active rows in `social_links` with platform values exactly `WHATSAPP` and `TIKTOK`, the official destination URL, and a label matching the visible account/channel name. The existing admin social-link management should be used where available.
3. Set `GOOGLE_CLOUD_VISION_API_KEY` as a **server-side** environment secret in the deployment platform to enable OCR-based screenshot recognition. Never use a `VITE_` prefix for this secret.
4. Redeploy after adding the secret.

If Google Cloud Vision is not configured or its API request fails, evidence is securely stored in the private `social-task-evidence` bucket and marked `NEEDS_REVIEW`; an administrator can review it in **Admin → Premium Management → Social Bypass Verification**. OCR-based visual recognition is evidence only and cannot prove a live follow relationship.

## Reward behavior

When both tasks are verified, the server-side database function issues one single-use 24-hour access key for that anonymous task session. The user receives the key on the social-task page and can redeem it through the existing access-key flow. A key is not issued until both tasks are verified.

## Privacy and security

Evidence is stored in a private bucket, admin review URLs expire after five minutes, screenshot size is limited to 5 MB, and the upload endpoint checks MIME type against the image signature. The database table has no public/anonymous grants; access is mediated through server functions.
