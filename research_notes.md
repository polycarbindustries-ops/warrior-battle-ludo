# Warrior Battle Ludo — Automated Research Notes


---
### [2026-12-21 18:26 UTC] Smart AI bot heuristics for Ludo (capture priority, safe tiles, home run)

Here are concise, actionable AI heuristics for your Ludo bot, optimized for performance in HTML5/Capacitor:

*   **Capture Priority (Aggression):** Assign highest score weight to moves that knock opponent tokens back to base. *Implementation:* Scan all valid moves; if a destination tile matches an opponent's position (and isn't a Star/Globe safe zone), prioritize this move by multiplying its heuristic score by 3x.
*   **Safe Zone & Shielding Strategy:** Value moves onto "Globe" (safe) tiles or stacking two bot tokens together (blockade) to deny opponent captures. *Implementation:* Maintain a lookup array of safe tile indices. Give a +50 bonus to moves ending on safe tiles, and a +100 bonus if the move creates a 2-token blockade.
*   **Home Run Efficiency:** Prioritize advancing tokens that are closest to the home column to finish the game faster. *Implementation:* Score = (Tiles Traveled). Once a token enters the home stretch, add a heavy bonus multiplier (e.g., +10 per step closer to home) to prevent the AI from dithering near the finish line.
*   **Risk vs. Reward (Vulnerability Minimization):** Avoid moving vulnerable tokens out of safe zones if enemy tokens are directly behind them (1 to 6 steps). *Implementation:* Check if any opponent token lies within a 6-tile reverse radius of the *destination* tile. If yes, apply a negative weight penalty proportional to the danger.
*   **Base Deployment Balance:** Don't hoard tokens in the base, but don't over-expose them either. *Implementation:* If a `6` is rolled and the AI has < 2 tokens on the board, force-spawn from base. Otherwise, evaluate spawning as a standard move against board-position alternatives.
