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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Use shared PlayerArtwork and PlayerPlaystyles in all player views so source card backgrounds and playstyle labels stay consistent.
- Player artwork uses the source's square coordinate space with full-size portrait layers and physical left placement independent of RTL; scale labels with container units to preserve card alignment.
- Comparison entries capture the current upgrade snapshot; omit base-only detailed attributes for upgraded entries to avoid contradictory stats.
- The leaks page reads MadridistaaFC's public RSS mirrors with sequential fallback and renders sanitized text, media and original X links; never substitute player database cards for posts.
- Coach player facts must use live name-search tools, preserving separate card versions and source failures; newest-card samples are discovery only, never the entire knowledge base.
- Coach chat threads are stored in browser localStorage (no sign-in exists); summaries of other threads are sent as memory in the request body.
- Coach uses the user's Gemini key through the gateway-backed Google Gemini API connector (gemini-3.5-flash) with the same tools, images and memory, so it does not spend workspace AI credits.
- Coach accepts the user's own Gemini keys (browser-stored, sent per request) and fails over in order on quota/auth errors before the project key; event/trade facts must come from searched guide text, never estimates.
- Coach recommendations use the scoped position/budget tool without redundant name searches; bound source requests, key attempts and total reply time to prevent indefinite thinking.
- Coach retry uses the chat SDK's regenerate action to preserve the original question and attachments without appending duplicate user messages.
