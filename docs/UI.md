# UI

## Design system

- Material 3 theming: System, Light, Dark theme modes with persisted preference. Native controls follow color scheme. Browser theme color follows the active theme.

- Design tokens: Centralized typography scale (6 levels from 11px labels to 24px hero), severity colors (low/medium/critical with background and border variants), feedback colors (success/warning/error/info/combo), and spacing scale (4px to 32px). Tokens adapt between dark and light themes.

## Layout

- Status bar: budget, rating, shift progress and score, followed by the run controls and the Overview, Signals and History tabs.

- Action column: capacity (with the shop behind "More capacity"), the backlog with the most urgent ticket highlighted, then the selected component. The remaining cards follow below.

- Canvas: zoom in the top right. "Place component" and the Select, Link and Unlink modes sit in the bottom left.

- Phones (900px and narrower): the architecture sits above the action column. The incident card shrinks to a strip at the bottom with Quick triage. A phone held sideways keeps the action column beside the architecture. Narrow screens stack the starter app in three rows so the parts stay readable.

- First run: a one-line tip above the capacity card says what to do next. It goes away when the run ends or the player hides it. A failed shift lists what went wrong.

- Welcome and end screens: Play today's shift loads the daily challenge and starts it. The end screen leaves it out after a daily run.
- End screen: Copy result puts a three line summary on the clipboard, with the date for a daily or weekly shift and the seed otherwise. Incidents, zero-days and audits follow the seed, so players on the same shift face the same events.

- Sparklines: inline SVG trend lines for failures, jank and heap over a rolling 60 seconds.

## Canvas

- Category-based component colors: Core pipeline (blue), Data layer (teal), Security (purple), Sidecars (amber), Accessibility (green).

- Health rings: Arc around each component fills clockwise. Green (>70%), yellow (30-70%), red (<30%). Only shown when health is below 95%.

- Tier glow: Tier 2 gets a subtle blue glow ring. Tier 3 gets a bright golden glow ring with a small tier badge in the bottom-right corner.

- Dot grid background: Subtle dot pattern for spatial reference. Moves with pan, scales with zoom.

- Drag feedback: Cursor changes to `grabbing` while dragging a component.

## Modals

- Unified modal system: All modals (Welcome, Profile, End-of-run, Refactor) use shared `openModal()`/`closeModal()` functions with focus trapping and focus restore.

- Welcome modal: Appears on first visit only. Brief game overview with 4-step quick start guide. Skipped in E2E mode. Dismissed via button or backdrop click, tracked in localStorage.

- End-of-run celebration: Outcome-dependent header (green/orange/red), hero score display at 48px, score breakdown with multiplier and bonuses, key stats grid, Play Again and Replay Seed actions.

## Interaction feedback

- Micro-animations: Budget flashes red on large drops (>$50/tick). Rating flashes red on significant drops (>0.15/tick). Incident overlay slides in from bottom. All animations respect `prefers-reduced-motion`.

- Combo indicator: Orange "COMBO x1" pill appears next to score when a ticket-fix combo is active (+20% score for 30 seconds).

- Tamper badge: Red "Tampered" pill appears next to scoreboard header when integrity checks detect modified data.

## Accessibility

- Skip link: "Skip to dashboard" visible on keyboard focus.
- Form labels: All select elements have associated `<label>` elements.
- ARIA labels: Zoom buttons, seed input, and canvas have explicit aria-labels. Metrics grid uses `aria-live="polite"`.
- Focus trapping: Tab key cycles within open modals. Focus is restored to the triggering element on close.
- Reduced motion: `prefers-reduced-motion` media query disables all animations and transitions globally.

## Responsive design

- Mobile layout: the canvas fills the space between the status bar and the action column, which takes 46% of the viewport.
- Touch targets: Canvas HUD buttons enlarged to 44x44px on screens under 520px. At `@media (pointer: coarse)` all `.btn` get `min-height: 44px` and `.tabBtn` gets `min-height: 40px` so tablets in landscape (width > 520) still get touch-sized targets.
- Safe areas: `viewport-fit=cover` with `env(safe-area-inset-bottom)` padding for iOS home indicator and Android gesture navigation. `interactive-widget=resizes-content` keeps the fixed HUD in place when the Android keyboard rises.
- Compact typography: Font sizes scale down at 480px breakpoint. Modals constrain width to `calc(100vw - 16px)`.
- Dynamic viewport: `.wrap` and `.modalPanel` use `100dvh` / `80dvh` so the layout tracks the live iOS Safari URL-bar chrome instead of jittering.
- Input zoom lock: On coarse-pointer devices, text/number inputs render at 16px to defeat iOS Safari's focus auto-zoom.

## Canvas input (Pointer Events)

- One event path for mouse, touch, and pen. `pointerdown` on the canvas captures the pointer so drags keep firing even when the finger leaves the canvas rect; `pointerup` / `pointercancel` release capture.
- Touch gestures:
  - Tap → select component (or cancel link-pick on empty canvas).
  - Drag (one finger, Select mode) → move the selected component.
  - Tap source then tap target (Link / Unlink mode) → commit / remove an edge.
  - Two-finger pinch → zoom centered on the pinch midpoint. Moving the midpoint while pinching pans the view in the same gesture.
- Mouse parity: Middle- or right-click drag, or alt+drag, pans the view (suppressed for touch pointers). Wheel zooms about the cursor.
- Browser gesture suppression: The canvas has `touch-action: none` and `-webkit-touch-callout: none`, and `html,body` have `overscroll-behavior: none` so pull-to-refresh can't trigger during a drag.
