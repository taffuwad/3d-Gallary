# Zestwell — Citrus Season (Modular CMS-Driven 3D Gallery & Print Shop)

A modular, reusable React (JavaScript) storefront and interactive 3D WebGL gallery for **Zestwell — Citrus Season**, designed so pages, artwork images, prices, and descriptions can be added and updated dynamically from a structured Content Management System (CMS) with a live preview editor.

---

### User Review & Critical Decisions

> [!IMPORTANT] The architecture incorporates all four decisions confirmed during clarification while preserving every visual, spatial, and animation specification of the Zestwell — Citrus Season experience.

- **Confirmed Decision 1 — Hybrid Artwork Media Strategy**: Reusable artwork components support **standalone image URLs** (for new or updated CMS media) with seamless **sprite-sheet crop fallback** (rendering crops from the `1744 × 2336` Citrus Season sheet in both Three.js WebGL UV mapping and DOM CSS positioning).
- **Confirmed Decision 2 — Structured CMS Schema + Live Preview Editor Drawer**: All catalog prints, site settings, navigation items, and pages live in a normalized JavaScript CMS store with a slide-over **CMS Editor Drawer** (accessible from the nav) for live editing, adding new prints/pages, JSON export/import, and local persistence.
- **Confirmed Decision 3 — Dynamic CMS Page Registry & Templates**: Navigation and routes resolve dynamically from a CMS page registry supporting three reusable layout templates: **3D Gallery** (`gallery`), **Collection Grid** (`collection`), and **Editorial / Info** (`info`), alongside the **Print Product Page** (`product`).
- **Confirmed Decision 4 — Complete Storefront Interactivity**: Alongside the 3D gallery, product detail view, and bag drawer, the build wires up the **Search (`⌘K`) modal**, **Currency switcher (`USD` / `EUR` / `GBP`)**, and a complete **Checkout flow** inside the bag drawer.

---

### 1. Overview & Core Concept

- **What It Does**: Visitors enter a warm, cream-and-butter **3D curved gallery corridor** built with Three.js where framed gouache prints line both convex inner and concave outer walls. Scrolling, dragging, or stepping with arrow controls walks smoothly along the ring; clicking a print glides the camera up to inspect it; clicking again flies the artwork cleanly into a **Print Product Page** with paper/size/signature/frame selectors, accordions, a "Get the collection" band, and a slide-in **Bag Drawer** with checkout.
- **Target Audience / Persona**: Art collectors and shoppers browsing curated print exhibitions, paired with content editors or store owners who need to publish new exhibition pages, swap artwork images, adjust prices, and refine product copy without touching component code.
- **Key Value**: Combines an expressive, museum-grade spatial shopping experience with decoupled, reusable JavaScript React components driven by a single CMS data layer.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Spatial Entry & Walking**: On load (after fonts and the artwork sheet are ready, with a 4s failsafe), the veil fades, the camera eases forward into the ring corridor, and masked typography rises into view. Visitors scroll, drag, or press arrow buttons/keys to glide along the passage.
  2. **Print Inspection & Flyer Transition**: Clicking any framed print glides the camera to face it squarely (`0.95s` multi-curve easing) and reveals an `OPEN THE PRINT` cursor pill. Clicking the focused print launches a `300ms` Web Animations API flyer from the print's projected 3D screen box into the sticky product image frame, fading in product details at `1000ms`.
  3. **Configuration, Bag & Checkout**: Selecting paper, size, signature, or frame updates the choice label and price dynamically (converted to the active currency). Clicking `ADD TO BAG` slides in the blush bag drawer (`0.45s`), adds the item (`0.75s` row reveal), updates the subtotal and nav badge, and lets the user proceed through a clean inline shipping/payment summary to an order confirmation state.
  4. **Collection List, Editorial Pages, Search & Currency**: Toggling `LIST` or clicking `ENTER THE COLLECTION →` / `Shop` opens the Collection template. Clicking `Info`, `Auctions`, `Help`, or newly added CMS pages opens reusable Info templates. Pressing `⌘K` or clicking `Search…` opens live print filtering; clicking `USD` cycles or selects `USD`, `EUR`, or `GBP`.
  5. **Live CMS Editing**: Opening the CMS Editor Drawer lets editors add new prints (with standalone URLs or sheet crop indices), modify prices/titles/descriptions, add new pages using Gallery/Collection/Info templates, and watch the 3D corridor, list grid, navigation, and product pages update live.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Warm editorial art gallery and boutique print house—unlit gouache-toned architecture, generous negative space, crisp hairline dividers, and tactile paper-mat framing.
  - *Color Palette & Mood*: Warm cream wall and scene (`#FFF9EC`), pale parchment page (`#FFF9EF`), soft butter selection fill (`#FCEB93`), blush bag drawer (`#F9E3DF`), floor warm sand gradient (`#EDD6B0`–`#F3E1C3`), and deep plum-ink (`#3A3550`, with `60%`, `35%`, and `15%` alpha steps) for all typography, borders, and primary CTAs.
  - *Typography & Hierarchy*: Condensed `Oswald` (500/600) for monumental display headlines (`CITRUS SEASON`), product titles, and primary CTA buttons; editorial `Newsreader` (400/500 roman & italic 400) for brand wordmark, navigation, artist names, 3D wall labels, and prose; `DM Mono` (400/500) for kickers, prices, option chips, keyboard shortcuts, and micro-labels.
  - *Component Styling & Layout*: Viewport-unit proportional scaling (`--u` for gallery HUD, `--w` for product/list/drawer) on desktop, shifting cleanly to pixel-exact responsive breakpoints for portrait tablets, small phones, and low-height landscape phones while respecting minimum `11px` type and `24px`+ tap targets.

- **Interactive Feedback & Motion**:
  - Exponential camera damping (`0.36s` time constant) when walking; asymmetric ease-out curves when gliding to focus; Web Animations API flyer for opening prints; smooth CSS accordion height expansion; and complete `prefers-reduced-motion: reduce` bypasses (instant camera cuts, zero-delay reveals).

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — JavaScript React Architecture (`src/**/*.jsx`, `src/**/*.js`)**:
  - *Chosen Approach*: Author all application components, CMS store, hooks, and Three.js gallery engine in clean modern JavaScript (`.js` / `.jsx`) while keeping Vite's bundling pipeline intact.
  - *Why*: Matches the explicit requirement to use JavaScript in React and makes reusable templates and CMS data modules immediately approachable to edit without TypeScript friction.
  - *Alternatives Considered*: Keeping `.tsx` files; avoided to respect the explicit user preference.

- **Decision 2 — Hybrid Image Renderer (`ArtworkMedia` + 3D Texture Resolver)**:
  - *Chosen Approach*: Each print record carries a `media` object supporting `{ type: 'url', src }` or `{ type: 'sheet', sheetUrl, cropIndex }`. A shared resolver crops the `1744 × 2336` sprite sheet via UV offset/repeat in Three.js and CSS `background-size` / `background-position` in DOM, while seamlessly loading standard `<img>` / `TextureLoader` textures when a standalone URL is provided in the CMS.
  - *Why*: Preserves pixel-exact fidelity for the nine Citrus Season prints without slicing the source sheet, while letting CMS editors paste any standalone image URL for new or updated prints.
  - *Alternatives Considered*: Requiring standalone URLs only (would break exact sheet fidelity) or sheet-only (would block dynamic CMS image swapping).

- **Decision 3 — Dynamic 3D Slot Mapping & Texture Lifecycle**:
  - *Chosen Approach*: The 3D corridor retains the 36 outer and 24 inner architectural frame positions, mapping `slotIndex % prints.length` (outer) and `(slotIndex + 4) % prints.length` (inner) dynamically from the active CMS print catalog, updating textures and canvas labels cleanly when CMS prints change without recreating the WebGL context.
  - *Why*: Keeps the ring's spatial rhythm consistent even as prints are added or removed in the CMS, and avoids WebGL context loss during live CMS previews.

- **Decision 4 — Client-Side CMS Store with Local Persistence & JSON Export**:
  - *Chosen Approach*: Store the initial Citrus Season catalog, option schemas, currency rates, and page registry in a central JavaScript CMS data module hydrated via React Context (`localStorage`-backed for live edits, plus JSON export/import and reset).
  - *Why*: Requires zero external server setup to run immediately while giving a structured adapter boundary where a headless CMS `fetch` can later drop straight in.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌───────────────────────────────────────────────────────────────────────────┐
│                         CMS Context & Store Provider                      │
│  ┌─────────────────┐   ┌──────────────────┐   ┌────────────────────────┐  │
│  │  Catalog Prints │   │  Page Registry   │   │  Site Config & Rates   │  │
│  │ (URL / Sheet)   │   │ (Gallery/List/   │   │ (Nav, Currencies,      │  │
│  │                 │   │  Info Templates) │   │  Product Options)      │  │
│  └────────┬────────┘   └────────┬─────────┘   └───────────┬────────────┘  │
└───────────┼─────────────────────┼─────────────────────────┼───────────────┘
            │                     │                         │
            ▼                     ▼                         ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                         Persistent App Shell                              │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ Navbar (Brand · Dynamic CMS Pages · Search ⌘K · Currency · CMS · Bag)│  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                           │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌─────────────────┐  │
│  │  Gallery3DTemplate   │  │  CollectionTemplate  │  │  InfoTemplate   │  │
│  │  · Three.js Ring     │  │  · Responsive Grid   │  │  · Hero & Prose │  │
│  │  · Camera Pose/Glide │  │  · Reusable Cards    │  │  · Accordions   │  │
│  │  · Raycast & Pill    │  │  · Flyer Launch      │  │  · CMS Sections │  │
│  └──────────┬───────────┘  └──────────┬───────────┘  └─────────────────┘  │
│             └──────────────┬──────────┘                                   │
│                            ▼                                              │
│                 ┌──────────────────────┐                                  │
│                 │  ProductDetailView   │  (Reusable Print + Options +     │
│                 │  · Sticky Artwork    │   Accordions + Related Row)      │
│                 │  · Chip Groups       │                                  │
│                 └──────────┬───────────┘                                  │
└────────────────────────────┼──────────────────────────────────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│    BagDrawer    │ │   SearchModal   │ │ CmsEditorDrawer │
│ · Line Items    │ │ · ⌘K Shortcut   │ │ · Edit Prints   │
│ · Qty & Totals  │ │ · Live Filter   │ │ · Add Pages     │
│ · Checkout Flow │ │ · Jump to Print │ │ · JSON Sync     │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

- **Data Model & State**:
  - **Print Record**: `{ id, slug, title, artist, year, basePriceUsd, description, media: { type: 'sheet' | 'url', cropIndex?, src? }, collectionTag, featured }`
  - **Page Record**: `{ id, slug, navLabel, showInNav, template: 'gallery' | 'collection' | 'info', title, kicker, subtitle, printIds?, sections?: [{ heading, body, items? }] }`
  - **Product Options Schema**: Configurable option groups (`Paper`, `Size`, `Signature`, `Frame`) with optional price modifiers and visual frame preview styles.
  - **Bag & Checkout State**: Line items keyed by `(printId, paper, size, signature, frame)`, quantities `1–9`, currency selector (`USD`, `EUR`, `GBP`), and multi-step inline checkout form (`Bag` → `Shipping & Payment` → `Order Confirmed`).

- **Interactive Component & State Mapping**:
  - **3D Scene & Flyer Bridge**: `Gallery3DTemplate` stays mounted behind overlay pages so returning via `GALLERY`, `Index`, or logo smoothly glides to the last viewed print's outer-wall copy. Clicking a print in either 3D space or `CollectionTemplate` computes the source bounding box, launches a WAAPI flyer clone of `ArtworkMedia`, and mounts `ProductDetailView` with the `1000ms` detail reveal.
  - **Reusable Artwork Component**: `ArtworkMedia` automatically reads container dimensions via `ResizeObserver` when rendering a sprite-sheet crop so `background-size` and `background-position` stay exact across desktop (`--w`) and mobile (`px`), or renders a responsive `<img>` with fallback handling when a standalone CMS URL is configured.
  - **CMS Live Sync**: Saving changes in `CmsEditorDrawer` updates React Context and `localStorage` immediately; `Gallery3DTemplate` observes catalog changes to refresh 3D wall textures and canvas labels in place without resetting camera position.
