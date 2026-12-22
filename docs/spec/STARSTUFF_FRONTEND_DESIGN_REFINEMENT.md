# STARSTUFF — Frontend visual refinement and anti-AI-slop design brief

## Assignment and boundaries

Act as a senior product designer, visual designer and frontend engineer specializing in polished consumer mobile applications. Refine the existing Starstuff PWA. It is already functional; I am generally satisfied with its information architecture, current layouts, navigation and gameplay, but the visual execution looks generic and AI-generated.

The objective is an intentional visual design pass: remove superficial visual effects, establish a coherent design language, and improve the craftsmanship of the existing application. Do not make the interface more complicated merely to make it seem more designed.

Read CLAUDE.md, README.md, the original product and frontend specifications in docs/spec/, the Phase 2 implementation report, any subsequent refinement instructions and the actual frontend code before making changes. Inspect the current rendered app before modifying it. This prompt is the latest authority on visual style, including color choices. Earlier instructions encouraging gradients, glow, excessive artwork, animated stars or other decorative styling are superseded where they conflict.

- Preserve the existing screen layouts, navigation, game rules and features unless a small visual adjustment is necessary for mobile usability.
- Preserve the implemented equal-priority game deck, game-specific streaks and accuracy, Reveal Answer, journal carousel, journal date filtering, settings simplification, existing terminology, authentication, offline operation and synchronization.
- Do not change backend logic, game outcomes, content, the question bank, existing photographs, the dictionary or historical progress during this visual pass.
- Do not add new gameplay features, paid services, dependencies without a clear need, runtime AI, or unnecessary technical complexity.
- Do not deploy, push remotely or rewrite the original handoff documents.

## 1. Art direction

Starstuff should feel like an editorial astronomy journal combined with a sophisticated personal daily puzzle app. The main audience is a young adult interested in space and astrophysics, not a child or a professional scientist. Design for the mobile PWA experience first, not a marketing landing page.

Desired qualities: calm, personal, intelligent, scientifically inspired, readable, distinctive, balanced, crafted and lightly playful. Visual variety should come from deliberate composition, typography, meaningful imagery and small interaction details, rather than effects layered over effects.

Do not make Starstuff look like:

- A generic AI chatbot or generated website.
- A SaaS analytics dashboard, crypto app or neon gaming dashboard.
- A stock component-library demo or generic Tailwind/shadcn template.
- A corporate landing page, children's educational game or futuristic HUD.
- A direct imitation of an existing proprietary app, reference screenshot, character or illustration.

A design trend is not intrinsically bad because AI tools often use it. The restrictions in this brief are intentional artistic choices for this particular application. Retain familiar, usable interaction conventions; do not make controls unusual just to avoid looking generic.

## 2. New color scheme is permitted — choose a genuine art direction

The previous palette (#242E49, #574963, #7C677A, #FFE0E6, #B18B9A, #6E546C) is no longer mandatory. You may retain useful colors, refine them, or replace the palette entirely. I want the application to remain recognizably astronomy-themed, not necessarily purple.

Aim for a cohesive, dark or low-luminance celestial atmosphere suitable for relaxed everyday use. Before implementation, compare two or three limited palette directions against the actual screenshots, then select ONE coherent direction and use it consistently. Do this autonomously; no approval is necessary unless a genuinely unresolved constraint prevents the work.

Possible directions for inspiration, not fixed palettes:

- Midnight observatory: deep ink/navy, slate surfaces, warm off-white text and a muted dusty-blue or pale lunar accent.
- Antique star atlas: near-black ink, cool graphite, muted ivory and restrained parchment/copper tones.
- Deep-space mineral: dark blue-green/charcoal, subdued teal or mineral blue, soft neutral text and restrained warm accents.
- Refined celestial rose: very dark navy, muted mauve and warm blush without purple gradients, excessive saturation or decorative pink glow.

Do not build or ship multiple theme variants merely because several directions were evaluated. Do not mix all suggested directions together. Avoid default electric blue, oversaturated purple, neon pink, pure black against pure white everywhere, and an indiscriminate rainbow of accent colors.

Define a central semantic color system using existing CSS design tokens or variables. Include:

- Main background, standard surface, secondary/elevated surface.
- Primary, secondary and disabled text.
- Divider, subtle boundary, focus ring.
- Primary interactive accent and selected state.
- Correct outcome, wrong outcome and revealed outcome.
- Difficulty Easy/Medium/Hard treatments.
- Disabled, error and loading states.

Use a small number of opaque surface colors and a restrained dominant interactive accent. Reuse the same semantic colors in every game. Do not assign arbitrary hues where there is no semantic reason. Difficulty and result states may have carefully differentiated accent treatments, accompanied by meaningful text or icons.

Select colors by visual balance, product identity and measured accessibility, not by personal preference alone. Record the selected exact hex values and their roles in the implementation report. Verify contrast on the actual surfaces and in all relevant states. Muted secondary text must remain readable.

## 3. No decorative interface gradients

Remove decorative CSS gradients from the application UI:

- Purple-to-blue backgrounds and pink-to-purple buttons.
- Radial gradient blobs, mesh gradients and animated gradients.
- Gradient text, borders, progress bars and multi-color card backgrounds.
- Decorative gradient overlays applied to make ordinary components look expensive.

Prefer solid, carefully selected colors. Natural variations within real photographs are not prohibited. Do not recolor, flatten, distort or replace genuine astronomical images merely to meet a no-gradient UI requirement.

## 4. Remove unnecessary effects

Remove excessive or purely decorative glassmorphism, frosted/transparent panels, backdrop blur, glowing borders, neon outlines, colored shadows, large blurred light blobs, artificial lens flare, shimmer effects, animated particles and decorative light streaks.

Do not combine background gradients, border glow, inner glow, shadow and animation on one component.

Create hierarchy through color contrast, opaque surfaces, consistent spacing and alignment. Very subtle neutral shadows may be used where an element is actually elevated, such as a modal. Avoid transparent layered controls that are difficult to read.

## 5. Cards, borders and corner radii

Keep the legitimate five daily game cards and swipeable Cosmic Journal cards. Do not turn every other group of information into another card.

Avoid:

- Card-inside-card nesting without a functional need.
- Rounded boxes around simple text and headings.
- Multiple piled-up borders and separators.
- Oversized rounding applied to every component.
- Every label styled as a capsule or badge.
- Repetitive identical icon-in-colored-square card templates.
- Decorative containers added purely to fill a grid.

Adopt a small consistent radius system. Approximate starting points: 6–8px for compact controls, 8–12px for standard inputs/buttons, 12–16px for cards, 16–20px for larger dialogs. Adjust proportionately to the existing UI, not mechanically. Fully rounded pills are appropriate only for specific compact filters, selected segments or necessary tags.

Use proximity, whitespace and simple dividers to group related information. Keep actual controls recognizable and maintain visible focus states.

## 6. Typography

Retain a readable existing font if suitable. A commonly used font is not inherently a defect. Change font only if there is a clear visual or usability benefit; prefer locally hosted or system fonts, avoid network dependency and preserve offline behavior.

Use a coherent type system with a limited number of distinct sizes and weights. Approximate mobile scale:

- Page headings: 22–26px.
- Section headings: 17–19px.
- Game titles: 15–17px.
- Question text: 16–18px.
- Body text: 14–16px.
- Secondary text: 12–13px.
- Compact tags and metadata: approximately 11–12px, only if readable.
- Text inputs: 16px or larger to avoid unnecessary mobile browser zoom.

Adjust for actual content, text wrapping and accessibility. Use reliable weights for the text sizes, adequate line height and appropriate line lengths. Give question content priority during gameplay.

Avoid landing-page-sized headings, excessively light fonts, unnecessary uppercase text, artificially wide tracking, gradient text, random italics, unrelated font families, pervasive monospace, decorative numbers, all-bold hierarchies and default center alignment of all copy. Reserve numerical tabular styles for actual changing numeric data. Center alignment may be appropriate for Starspell tiles, short result states and focused controls.

Do not shrink interactive controls or meaningful text simply to fit every card into an arbitrary viewport.

## 7. Spacing, composition and hierarchy

Use a coherent spacing scale, e.g. 4, 8, 12, 16, 24 and 32px, as relevant. Avoid random offsets. Align visual edges, text baselines, icons and controls consistently. Equivalent components should have equivalent internal spacing.

Keep a clear reading order and one clear primary action where appropriate. Use scale, contrast, placement and whitespace to direct attention. Group related material through proximity; do not enclose everything in boxes.

Maintain the existing mobile-first information architecture. Give all five games equal importance. Avoid generic hero sections, featured game banners, bento grids, artificial visual symmetry, unnecessary sections and awkward decorative gaps. Do not introduce asymmetry just to be unusual.

Preserve useful density on phones without crowding controls. Allow natural reflow and scrolling for long text and compact screens.

## 8. Iconography

Icons should communicate the action, status or identity of a game. Use the existing consistent icon library where suitable and maintain equivalent stroke weight and sizing.

Remove decorative sparkle and magic-wand motifs commonly associated with AI products unless a specific motif is meaningful in this astronomy context. Do not put an icon beside every heading or ordinary label.

Avoid generic futuristic symbols, unrelated emoji, fake HUD controls, arbitrary colorful icon backgrounds, oversized icons in excessive decorative containers and visual inconsistency between games.

Keep celestial symbols recognizable and cohesive. Individual games may retain subtle visual identities, but should not look like five unrelated products. Functional icons must have accessible names where the visible label is absent.

## 9. Artwork and astronomy identity

Use astronomical visual identity selectively, not as wallpaper behind every component.

Prefer editorially composed real astronomical imagery where relevant, clean scientific visual motifs and original, restrained artwork that adds something useful or distinctive. A single deliberate celestial motif can define the brand without repetition throughout every screen.

Avoid generic AI-generated galaxy art, random decorative planets, neon starfields, repetitive orbit rings, excessive constellations, fake scientific diagrams, floating shapes and noisy textures. Do not add an image merely to fill empty space. Do not reproduce existing proprietary artwork or the reference application's characters or UI.

Preserve all existing Name That Space photo bytes, scientific identity and required credit/license presentation. Do not use images from unreleased questions or their identifying captions as unrelated decoration. Do not introduce unlicensed photographs. Any new genuine image must have verified reuse permission, appropriate attribution, purposeful placement and acceptable performance. Keep artwork visually subordinate to game content and text.

## 10. Motion: intentional, lightweight, feedback-driven

The application may remain delightful and expressive. Do not remove useful feedback animations just to make the UI look less AI-generated.

Retain or improve:

- Brief button press and selection feedback.
- Cosmic Mystery clue transitions.
- Starspell tile and keyboard feedback.
- Correct, wrong and revealed answer states.
- Journal card swipe transitions.
- Simple navigation transitions.
- Meaningful changes in daily completion progress.

Remove constantly animated decoration, floating particles, perpetual twinkling backgrounds, pulsing glows, moving gradients, heavy parallax, excessive bouncing, oversized scaling and elaborate page-entry sequences.

Use approximately 100–200ms for small feedback and 180–300ms for ordinary transitions as starting points; use different durations only where appropriate. Do not delay interaction, obscure information or prolong feedback unnecessarily. Prefer performant transform/opacity or simple CSS transitions over costly effects. Respect prefers-reduced-motion and ensure core functionality survives without motion.

## 11. Buttons, controls and states

Define a consistent primary, secondary, tertiary and destructive action style. Primary buttons should be clear through color, contrast, position and labeling rather than gradients, neon or oversized shapes.

Keep Reveal Answer discoverable but subordinate to normal gameplay. Do not hide essential controls behind gestures or decoration.

Support normal, pressed, focus-visible, selected, disabled, loading and error states. Correct, wrong and revealed outcomes require unambiguous text or icon cues in addition to color. Visual state changes must not alter game behavior.

Avoid making every button equally loud. Avoid entire screen-sized tap targets that accidentally submit answers. Keep selected multiple-choice options recognizable and preserve the existing explicit Submit behavior.

## 12. Interface copy

Use concise, natural interface language. Remove generic marketing slogans, filler, redundant subtitles and invented decorative labels. Do not add a descriptive sentence under a self-explanatory heading.

Avoid copy such as "Embark on your cosmic journey", "Unlock the mysteries of the universe", "Explore the wonders of space", "Unleash your curiosity", "Your ultimate space adventure" and "Discover a universe of possibilities".

Do not add decorative section numbers, artificial progress percentages, filler tags, badges or fake statistics.

Preserve approved terminology: Not played, In progress, Correct guess, Wrong guess, Answer revealed, New games tomorrow.

Keep actual scientific question text, explanations, facts, difficulty tags, controls, functional hints, errors and legally required image attribution. Do not remove information necessary for gameplay, comprehension or accessibility.

## 13. Screen-specific visual refinement

### Daily dashboard
Keep the approved compact five-game deck with equal importance. Design improvements should come from type, alignment, color discipline and subtle meaningful identity rather than new featured cards, oversized welcome heroes or promotional banners. Show only needed challenge, difficulty, streak and status information. Preserve the existing daily completion indicator and navigation.

### Cosmic Mystery / Name That Space / Fact or Fiction / Event Horizon
Keep question and answer interaction as the primary focus. Remove decorative backgrounds or panels that compete with text. Make clue revelation, option selection, incorrect feedback and terminal results coherent. Preserve real image aspect ratio, zoom, neutral pre-answer alt text and legally required credits.

### Starspell
Keep clean, compact letter tiles with solid fills and meaningful outlines. Avoid glowing unused tiles, visually noisy keys or animations that obscure results. Preserve four-to-nine-letter layout, readable keyboard, existing dictionary and exact feedback logic.

### Statistics
Preserve the approved selected-game / All games statistics view, per-game accuracy and streak semantics. Refine any meaningful accuracy chart using solid colors and restrained labeling; do not add ornamental rings, fictional trends, meaningless charts or dense business dashboard cards. Show actual data and retain distinct reveal outcomes.

### Cosmic Journal
Preserve the existing swipeable fact card experience and date filtering. Create an editorial feel using thoughtful composition, type and occasional purposeful art. Make the fact the main subject. Avoid gradients, decorative glow or excessive card nesting. Keep date filter, position indicator, swipe and alternative navigation usable. Handle long facts gracefully.

### Calendar
Keep clear dates, accessible outcome markers and usable archive interactions. Do not make every calendar cell into a decorated card. Do not rely exclusively on color.

### Login and Settings
Keep these screens restrained: plain fields, consistent controls, meaningful error recovery. Do not reintroduce About, installation instructions, technical filler or previously removed first-sign-in internet copy. Preserve real authentication behavior and PWA installability.

### Loading, empty, dialog and error states
Use restrained, meaningful states rather than unnecessary illustrated placeholders and fake data. Dialogs must have correct focus and interaction behavior. Preserve offline operation and reconnection behavior.

## 14. Mobile accessibility and responsiveness

The primary use case is an Android or iPhone in portrait orientation, as a standalone PWA or in a browser. Do not simply shrink a desktop layout.

Target WCAG 2.2 AA. Check ordinary text for at least 4.5:1 contrast, qualifying large text for at least 3:1, and necessary non-text control and state cues for at least 3:1 where applicable. These thresholds are minimums, not targets for deliberately faint styling. Aim for 44 by 44 CSS-pixel touch targets where practical; account for equivalent controls and spacing where compact controls are genuinely necessary. Preserve visible keyboard focus.

Ensure:

- User text enlargement and browser zoom do not clip content.
- Safe-area insets and bottom navigation do not obscure controls.
- Questions wrap naturally and the Starspell keyboard is usable at narrow widths.
- Interactive states are recognizable without color alone.
- Focus order, accessible labels, keyboard navigation, dialog behavior and reduced-motion support remain sound.
- Vertical scrolling remains usable alongside horizontal journal swiping.
- Screen content is not artificially compressed merely to claim all cards fit in one viewport.

## 15. Implementation workflow: audit, select, refine, compare

1. Inspect the live application and actual CSS/component architecture. Capture baseline mobile screenshots of the dashboard, each game, results, calendar, journal/date filter, statistics, login and settings.
2. Identify actual visual problems screen by screen. Audit styles for gradient usage, glow, blur, box shadows, corner-radius inconsistency, arbitrary colors, nested containers, redundant text and icons, excessive motion, readability, focus and overflow.
3. Evaluate two or three coherent palette directions as described in section 2. Select one. Define the semantic tokens, spacing, typography, radius, control-state and motion systems. Record why this direction suits Starstuff.
4. Refine existing shared components and styles first, then screen-specific details. Remove obsolete styling rather than piling up overrides. Do not replace the framework, duplicate components or introduce unnecessary design libraries.
5. Render real screens in a browser and compare before/after. Inspect representative mobile widths of 320, 375, 390, 414 and 430 CSS pixels, plus tablet and desktop. Test at least one realistic short mobile viewport and account for soft keyboards where feasible.
6. Test ordinary, selected, pressed, keyboard-focus, correct, wrong, revealed, empty, loading, offline and error states, and long text. Verify actual contrast, clipping, horizontal overflow, scrolling and touch targets. Use the existing automated tests and visual/browser testing tooling. Do not equate a simulated viewport with verified real-device behavior.
7. Fix visual and usability issues that you discover. Run the full existing regression suite. Do not claim a command, test or real-device check passed if it was not performed.

## 16. Acceptance criteria and required report

The final design should have a clear, consistent art direction and an identifiable adult space theme. It must feel like a personal astronomy game rather than a generic technological dashboard.

Checklist:

- One purposeful palette, with explicit semantic tokens; the original palette is not required.
- No decorative CSS interface gradients, excessive glow or constant ambient effects.
- Visual hierarchy, consistent typography, spacing, composition and coherent state styles.
- Compact layouts with readable scientific content and no unnecessary filler.
- Meaningful, consistent iconography and selective astronomical visual identity.
- Preserved gameplay, journal swipe/date filtering, win-based streaks, per-game accuracy, offline and sync behavior.
- All five games retain equal priority; all originally required functionality and legal image credits remain intact.
- Real mobile screenshots are inspected and corrected; accessibility and interaction regression tests pass or outstanding failures are honestly documented.

Provide a concise implementation report in docs/ (a new design-refinement report, not a rewrite of original docs/spec/ handoff files), including:

- Specific findings from the baseline visual audit.
- Palette directions considered, chosen palette and actual hex/semantic token roles.
- Major style/component changes and why they improve the product.
- Paths to representative before-and-after mobile screenshots.
- Actual tests run and outcomes, unresolved limitations and real-device verification status.
- Exact local run commands.

The suggested restrictions are Starstuff-specific design decisions. Do not replace aesthetic judgment with a mechanical checklist. Retain only what improves the experience, communicates information or contributes meaningfully to a coherent visual identity.

## Design references

Use these established principles and critiques as background, not as instructions to copy existing interfaces. Consult precise relevant sections where needed.

- Nielsen Norman Group, [5 Principles of Visual Design in UX](https://www.nngroup.com/articles/principles-visual-design/): scale, hierarchy, balance, contrast and Gestalt grouping.
- Nielsen Norman Group, [Aesthetic and Minimalist Design](https://www.nngroup.com/articles/aesthetic-minimalist-design/): remove irrelevant visual noise while preserving task-supporting content.
- Apple Human Interface Guidelines: [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles/), [Color](https://developer.apple.com/design/human-interface-guidelines/color), [Typography](https://developer.apple.com/design/human-interface-guidelines/typography), [Layout](https://developer.apple.com/design/human-interface-guidelines/layout), [Motion](https://developer.apple.com/design/human-interface-guidelines/motion). Apply general design guidance to the PWA; do not mimic Apple-specific interface material or proprietary visual styling.
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum): accessibility requirements.
- Supercharge, [60+ Signs of AI Slop in UI Design](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design): practitioner observations about recurring generic layouts, gradients, unnecessary cards, typography and generic microcopy. These are subjective tendencies, not proof that a design was AI-generated.

Begin with the visual audit, select the art direction, and complete the visual refinement and regression testing. Do not stop at a proposal. Make the actual existing app feel purposefully crafted.
