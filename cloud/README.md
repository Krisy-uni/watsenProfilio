# Watsen Space — Cloudflare staging

Use cloud as the working directory in a full checkout with Node 24. Run npm ci, npm test, npm run build and npx wrangler deploy --dry-run. Only public contains static site files. The two HTML overrides enable moderated reviews only on Cloudflare.

## Staging setup

1. Create D1 watsen-space. Substitute the actual database_id in wrangler.jsonc. Apply npx wrangler d1 migrations apply watsen-space --remote after checking the target.
2. R2 and Images are intentionally disabled in this text-only staging configuration. Do not activate without approval. For a future photo-enabled build restore both bindings and the admin upload UI. Bind a private R2 bucket watsen-originals. Keep public bucket access disabled. Verify Images binding availability and costs before activation. Original files stay private. Only web derivatives attached to published posts are served. Removed posts retain files for recovery. Set retention and cost alerts before production.
3. Use a separate admin Worker deployment sharing these bindings if using workers.dev. Enable Access for its entire hostname. Allow only the owner email by OTP. Set TEAM (team slug), AUD (application audience) and ADMIN_EMAIL on that Worker. Leave those unset on the public Worker to deny /admin. Disable previews for admin. Open /admin on the protected hostname. Configure MODEL and GEMINI_KEY via Worker settings, storing the key as a secret. Never embed secrets in source. Select a model eligible for free usage. Keep billing disabled for translation.
4. Check the published site and the protected admin independently. Verify a real iPhone HEIC upload under 20 MB, orientation, GPS removal on the public WebP, a faithful translation with non-sensitive text, pending and approved reviews, post withdrawal, pagination and return links. Confirm all static assets meet Worker limits. Do not cut over until tested.

Existing HTML posts are retained as fallback cards and have not been imported into D1. Newly authored items only are editable. Saving a published post as a draft withdraws it. Dates are display dates, not scheduling. Translation covers the body only. Admin preview is a content preview. Do not submit real client material until privacy checks pass.
