- [x] Render complete player artwork and available playstyles across player views.
- [x] Compare the selected player's current upgrades and show maximum estimated stats.
- [x] Replace leaks cards with MadridistaaFC's X timeline and an external fallback (X did not display posts in preview).
- [x] Verify player and leaks flows and route metadata; eight tests passed and preview builds cleanly.
- [ ] Unified Facebook post feed — RSS.app is a possible third-party source for public, login-free pages; blocked on a working feed for the requested accounts and approval of any subscription. Actual account coverage and comments are unverified.
- [x] Match source square card coordinates, full-size portraits, left-side OVR/position, in-card names, nation/club placement and available playstyle icons across list, sheet and comparison; verified desktop and phone.
- [x] Ground coach player answers in live name searches, preserve card variants, and verify Arabic questions and follow-ups.- [x] Coach: MrBelieverHub guides/leaks search, paste & compressed image upload.
- [x] Simple OVR calculator and shards budget calculator.
- [x] Coach chat history (threads at /coach/$threadId, saved in browser) and memory of past chats.
- [x] Coach runs on the user's Gemini key with the same search, images and memory.
- [x] Coach: multiple own Gemini keys with automatic failover; no guessed event/trade requirements.
- [x] Coach: reduced context/search overhead and added the uploaded animated thinking indicator; simple live reply verified in about 2.4 seconds.
- [x] Leaks: automatic MadridistaaFC X feed with public-feed fallback, text, images, video previews and original links; 20 live posts, refresh and phone layout verified.

- [x] Coach: position/alternative-position/shards search, bounded source and model waits, no redundant discovery preloads; budget and deadline tests pass.
- [ ] Coach: restore live Gemini replies — app-to-Gemini connection still times out even for a one-word reply; a separate connector check succeeds. Cause remains unconfirmed. The 15k-shards recommendation could not be verified end-to-end.

- [x] Coach: retry/regenerate control after failed replies; browser test verifies failure then success without duplicating the original question.
