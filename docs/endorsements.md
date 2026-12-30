# Watsen Space endorsements

Run `node --test tests/endorsements.test.js` with Node 22 or newer. The test suite mocks the database transport.

## Provisioning

1. In a dedicated Supabase project run the SQL in supabase/migrations/202612300001_watsen_endorsements.sql once as the database owner. Run tests/endorsements.sql in the SQL Editor to exercise pending, approved, rejected, anonymous permissions and duplicate handling inside a rolled-back transaction.
2. Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (sb_publishable_…) in Vercel for this project. No private admin key is needed. Keep keys out of Git. For preview testing use a separate test database.
3. Redeploy after configuration. Test a submission with explicit consent. Confirm its pending status and absence from the public page. Approve, refresh and confirm visibility. Reject and refresh to confirm withdrawal. Delete test records. Merge after confirming the production configuration.

## Reviewing messages

Open Supabase → Table Editor → public.watsen_endorsements. Filter by pending and order by created_at descending. Review text, display name, relationship and consent. Change status to approved to list the endorsement publicly or rejected to keep it private. Changing an approved row back to pending or rejected removes it on the next fetch. Delete the row to erase it from the live table. Only grant dashboard access to trusted administrators.

The public API never accepts a status. All writes enter through a restricted database function. Anonymous and authenticated site visitors have no direct table access. The project includes a global limit of 30 accepted messages per minute and deduplicates identical submissions for 10 minutes. This is basic abuse protection; monitor submissions and consider edge rate limiting if needed. No email notifications are sent.
