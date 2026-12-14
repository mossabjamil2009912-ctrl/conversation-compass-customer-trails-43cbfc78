<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Preserve the imported ACTES feature modules and file-based routes; this migration retains the original user experience.
- Keep n8n calls in `src/lib/n8n.server.ts` through the linked workspace connector, after caller verification; credentials must never enter browser code.
- Re-upload imported asset pointers into this project's asset storage and update all references; pointers belong to their source project.
- Keep original custom access boundaries until account exports permit a verified Cloud identity migration; never infer account ownership from a name or phone alone.
- Keep external schedules and caller cutover inactive until explicitly approved; importing code must not trigger messages or change live workflows.
- Use the shared dated multi-channel energy classifier for station status; supplied loads still override source faults, while SOC and missing or stale readings never prove operation. Keep NOC instantaneous freshness separate from the operational window.
- Use the shared uploaded ACTES wordmark for every station logo and card watermark, regardless of dedicated logos, to maintain the owner's unified station branding.
- Use the station brand color token for logo borders in both the list and detail header, so each frame follows its inverter brand consistently.
- Keep station frame glow in shared CSS using brand tokens and respect reduced motion; animate only the border and shadow to preserve logo appearance and layout.

- Keep brand selection inline above the monitoring list, with a combined All view; switching brands must not require a separate selection screen.
- Sort monitoring lists by their displayed station name using Arabic-aware comparison after filtering, so every view keeps the owner's alphabetical order.

- Use the shared station-working style for operational status labels, independent of application and inverter brand colors, so working stations remain visibly green.
- Reject all-empty or undated telemetry during polling and classify stored all-empty readings as stopped; a request timestamp must never imply a working station.
- Keep the monitoring entry button on the main screen only, not in either Paths Hub menu, to avoid duplicate navigation; preserve restored views and access checks.
- Use the shared stationState classifier for list and assistant saved snapshots; summarize every authorized station with timestamps, bound database concurrency, and reserve vendor lookups for one explicitly named station with saved-data fallback.
- Keep station reports in a single-page layout with an animated HTML preview and static directional arrows in PDF; use the optional single-page export mode only for station reports, preserving quotation pagination.
- Limit station screens and reports to operational readings and condition; omit environmental and financial metrics to keep the customer focused on system performance.
- Store battery_kw (positive = charging) with each reading so NOC flows show battery direction; Deye wirePower is positive while buying and is negated to the shared negative-means-buying grid sign.
- Share per-inverter readings between station overview and report, preserving provider power semantics and unavailable battery counts; Deye device power is PV while Solis device power is AC output.
- Use the shared Shadcn calendar with an isolated Arabic date label for station daily charts, avoiding browser-native date segment reordering on mobile.
- Use StationDisplay for both staff and customer station screens with only a desktop full-screen control; the owner removed zoom, and the laptop flow diagram sizes to viewport height so it stays fully visible.
- Authorize private station portals with hashed, expiring, revocable station-specific bearer links; never broaden them into phone-based customer identity.
- Store portal service requests in support_tickets after link verification so staff can handle them in the existing support queue.
- Exclude portal credentials and readings from persistent Query snapshots and hide global assistant tools on portal pages to keep customer access isolated.
- The NOC opens without any password by owner choice; use private non-persisted Query data and bounded latest-reading reads, and store explicit city/vital assignments separately to preserve station identity and customer access.
- Keep NOC PV and load counters separate, exclude readings older than its displayed freshness window and never treat absent telemetry as a confirmed physical outage; this avoids double counting and false alarms.

- Render NOC energy flows from freshness-filtered saved readings with shared flow direction semantics; never infer battery power from SOC or animate missing channels. Keep the NOC TV palette (ACTES charcoal and red) isolated from station and report styles; NOC cards reuse the station PowerFlow so flows match station pages.
- Pull live NOC readings only via refreshNoc while the screen is open (no schedule, no background refetch), by owner choice.
- Fit the entire NOC landscape canvas to both viewport axes and allocate flexible map/flow rows; keep laptop views complete without vertical scrolling or cropped diagrams.
