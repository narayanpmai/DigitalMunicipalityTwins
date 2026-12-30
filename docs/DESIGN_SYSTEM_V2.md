# Municipal Digital Twins — Design System v2 (Official Civic Standard)

> **मूल सिद्धान्त (Core Philosophy):** *Restraint, Hierarchy, Clarity, and Nepali Authenticity.*  
> यो मानक प्रणालीलाई "AI-generated template" जस्तो देखिनबाट रोकेर **`GOV.UK` को सरलता + `Nagarik App / SUTRA` को विश्वसनीयता** भएको वास्तविक नेपाली सरकारी डिजिटल सेवा जस्तो बनाउन तयार गरिएको हो।

यो दस्तावेज [UI_IMPROVEMENT_PLAN.md](./UI_IMPROVEMENT_PLAN.md) सँगै लागू हुन्छ र दुवै एप (`frontend/` तथा `mobile-app/`) का लागि **Single Source of Truth** हो।

---

## 1. The `90–8–2` Color Discipline

हरेक पेज र मोड्युलमा यही रङ अनुपात अनिवार्य छ। Purple / violet / pink (`#7c3aed`, `#9333ea`, `#ec4899`, `#6366f1`) तथा neon cyan (`#38bdf8`) प्रयोग **निषेधित** छ।

### Web Portal & Staff Workspace (`frontend/`)
| अनुपात | टोकन | मान | प्रयोग |
| :--- | :--- | :--- | :--- |
| **90% Neutral** | `--dt-bg` | `#F6F7F9` | पृष्ठको मुख्य पृष्ठभूमि (कागज-खैरो) |
| **90% Neutral** | `--dt-surface` | `#FFFFFF` | कार्ड, तालिका, फारम र मोडल पृष्ठभूमि |
| **90% Neutral** | `--dt-surface-subtle` | `#EEF1F5` | ट्याब बार, table hover र हल्का विभाजन |
| **90% Neutral** | `--dt-border` | `#D9DEE7` | पातलो `1px` विभाजक (card border) |
| **90% Neutral** | `--dt-border-strong` | `#BAC3D2` | इनपुट/बटन/मुख्य किनारा |
| **90% Neutral** | `--dt-text-main` | `#141C2B` | मुख्य शीर्षक र अनुच्छेद (WCAG AAA contrast) |
| **90% Neutral** | `--dt-text-secondary` | `#334155` | लेबल, उप-शीर्षक र तालिका स्तम्भ |
| **90% Neutral** | `--dt-text-muted` | `#4B5565` | सहायक विवरण र मिति (WCAG AA contrast) |
| **8% Primary** | `--dt-brand-primary` | `#1B3B6F` | Header, Primary Button, Active State |
| **8% Primary** | `--dt-brand-primary-dark` | `#142D54` | Hover / Active गहिरो नीलो |
| **8% Primary** | `--dt-brand-primary-light` | `#EDF2FA` | सक्रिय मेनु/हाइलाइट पृष्ठभूमि |
| **2% Accent** | `--dt-brand-accent` | `#B81424` | जरुरी सूचना, Active indicator, अनिवार्य `*` |

### Semantic Status Badges (Muted Earthy Tones Only)
| स्थिति | Text / Solid | Light Background |
| :--- | :--- | :--- |
| Success | `#166534` | `#ECFDF3` |
| Warning | `#92400E` | `#FFFBEB` |
| Danger | `#991B1B` | `#FEF2F2` |
| Info | `#1E40AF` | `#EFF6FF` |

> **नोट (`mobile-app/`):** DigiPalika को Crimson–Navy पहिचान (`#a81c3c` → `#253368`) यथावत राखी Neutral surface, typography, spacing, radii र flat elevation टोकनहरू `frontend/` सँग १००% समान राखिन्छन्।

---

## 2. Typography Standard (Devanagari Readability First)

- **प्राथमिक फन्ट:** `Mukta` (fallback: `Noto Sans Devanagari`, `Kalimati`, `system-ui`, `sans-serif`)।
  - *लक्ष्य:* दुवै `index.html` बाट बाह्य `fonts.googleapis.com` हटाएर स्थानीय रूपमा self-host गर्ने।
- **Font Weight अनुशासन (`800` / `900` निषेधित):** देवनागरी अक्षरहरू अत्यधिक बोल्डमा अस्पष्ट र कच्चा देखिन्छन्।

| प्रयोग | टोकन | Weight | Size |
| :--- | :--- | :--- | :--- |
| Body / Paragraph | `--dt-fw-regular` | `400` | `15px` (मोबाइल न्यूनतम `14px`) |
| Label / Nav / Button | `--dt-fw-medium` | `500` | `14px` |
| Subheading / Table Header | `--dt-fw-semibold` | `600` | `13px–16px` |
| Page Title (`h1` / `h2`) | `--dt-fw-bold` | `700` | `clamp(1.2rem, 2.2vw, 1.65rem)` |

- **न्यूनतम UI फन्ट साइज:** गैर-प्रिन्ट UI मा **`12px` (`0.75rem`)** भन्दा सानो टेक्स्ट निषेधित (`--dt-fs-min: 0.75rem`)।
- **Line Height:** नेपाली अनुच्छेद `--dt-lh-body: 1.65`, शीर्षक `--dt-lh-heading: 1.3`।
- **अङ्क एकरूपता:** सबै बजेट, कर र तथ्याङ्कमा `font-variant-numeric: tabular-nums` र पूरै स्क्रिनमा एउटै अङ्क शैली (`toNepaliDigits` वा ASCII — एउटै पेजमा मिसाउनु हुँदैन)।

---

## 3. Shape, Elevation & "No Card Soup" Rule

| टोकन | मान | प्रयोग |
| :--- | :--- | :--- |
| `--dt-radius-sm` | `4px` | Badges, inputs, small controls |
| `--dt-radius-md` | `6px` | Buttons, nav items, form fields |
| `--dt-radius-lg` | `8px` | Cards, panels, tables |
| `--dt-radius-xl` | `10px` | Modals and drawers |
| `--dt-shadow-card` | `none` | सामान्य कार्ड (`1px solid var(--dt-border)` मात्र) |
| `--dt-shadow-sm` | `0 1px 2px rgb(20 28 43 / 0.05)` | हल्का interactive सतह |
| `--dt-shadow-md` | `0 4px 12px -2px rgb(20 28 43 / 0.10)` | Dropdown, popover |
| `--dt-shadow-lg` | `0 12px 28px -6px rgb(20 28 43 / 0.18)` | Modal, drawer |

### नियमहरू
1. **No Box-inside-Box:** कार्डभित्र अर्को रङ्गीन बोर्डर भएको कार्ड र भारी `box-shadow` नथुपार्ने — सेक्सन छुट्याउन `1px solid var(--dt-border)` divider र खुला padding प्रयोग गर्ने।
2. **Maximum 1 Badge per Card:** एक कार्डमा एकभन्दा बढी pill/badge नराख्ने।
3. **No Glassmorphism / Glow / Bounce:** `backdrop-filter: blur` (modal backdrop बाहेक), `background-clip: text`, `shimmer`, `pulse-ring`, र `translateY(-3px)` hover पूर्ण निषेध।

---

## 4. Two Golden Layout Templates

### A. Public Citizen Portal (`/`)
1. **Compact 2-line Header** (मोबाइलमा `PublicMobileBottomNav` सहित `56px` thumb zone)
2. **शान्त Hero Banner:** वास्तविक पालिका फोटो + पालिका नाम + १ मुख्य खोज/CTA *(कुनै दोहोरिने search bar वा placeholder caption होइन)*
3. **६ प्रमुख सेवा मात्र:** icon + स्पष्ट शीर्षक (२ लाइनभन्दा कम विवरण)
4. **ताजा सूचना सूची र कार्यालय विवरण:** अखबार/राजपत्र शैलीको सफा सूची + फोन/समय
5. **विश्वसनीय Footer:** ठेगाना, सूचना अधिकारी, पछिल्लो अद्यावधिक मिति

### B. Staff Workspace (`/app/*`)
1. ठूला Welcome/Hero Banner नराख्ने — कर्मचारीले स्क्रोल नगरी काम सुरु गर्न पाओस्।
2. सीधा ढाँचा: **`Page Title` + `Primary Action` → Compact Filter Bar → `<DataTable mobileCards />` / Form**।
3. फारमहरूमा १ पङ्क्तिमा अधिकतम २ फिल्ड (मोबाइल `<=640px` मा १ स्तम्भ), label माथि, स्पष्ट नेपाली त्रुटि सन्देश तल।

---

## 5. Icons, Copywriting & Trust Signals

- **Iconography:** `lucide-react` एकरूप `1.75` stroke icons मात्र। **निषेधित:** `<Sparkles />` सजावटी रूपमा प्रयोग गर्ने र UI बटन/हेडिङभित्र emoji राख्ने।
- **सरल नेपाली सरकारी भाषा:**
  - अनावश्यक अङ्ग्रेजी कोष्ठक दोहोरिन नदिने (`एकीकृत ई-अफिस प्रणाली`, न कि `एकीकृत ई-अफिस (Integrated E-Office & Workflow)`).
  - Hype शब्द निषेधित: `"Ultra-Premium"`, `"AI Copilot"`, `"Live AI Model"`, `"Magic"`, `"Next-Gen"`.
- **Accessibility & Mobile Touch Targets:**
  - `--dt-touch-target: 44px` (मोबाइलमा हरेक बटन, ट्याब, इनपुट न्यूनतम `44px`)।
  - हर आइकन-मात्र बटनमा `aria-label` र हरेक modal/drawer मा `role="dialog"`, `aria-modal="true"`, `Escape` बाट बन्द हुने सुविधा।
  - खाली अवस्था (Empty State) मा `"0"` मात्र नलेखी अर्को कदम देखाउने।
- **Shared Primitives First:** नयाँ वा सुधारिएका पेजहरूमा कच्चा `<table>` र ad-hoc `fixed inset-0` overlay होइन, `frontend/src/components/common/` का `<DataTable mobileCards />`, `<Modal>`, `<Drawer>`, `<StatusBadge>`, `<EmptyState>`, `<SkeletonLoader>` प्रयोग गर्ने।

---

## 6. Phased Rollout Tracker

- [x] **Phase 1 — Foundation Lock:** `docs/DESIGN_SYSTEM_V2.md`, `frontend/src/styles/tokens.css`, र `mobile-app/src/styles/tokens.css` (`90–8–2` palette, `4–10px` radius, `shadow-card: none`, `400/500/600/700` weight scale, `touch-target: 44px`)।
- [x] **Phase 2 — Flagship Golden Templates:** Public Home (`/`) र Staff E-Office (`/app/e-office`) लाई पूर्ण Phase 1 टोकन र "No Card Soup" अनुशासनमा परिष्कृत गरियो।
- [x] **Phase 3 — Core Citizen Flows:** `Badapatra`, `DigitalSifaris`, `Notices`, `Complaints`, `CitizenPortal`, र `CitizenServices` मा एकरूप `DESIGN_SYSTEM_V2` रङ (`90–8–2`), `700` max font weight, र `8px` civic radius लागू गरियो।
- [ ] **Phase 4 — Final De-AI & Offline Fonts Sweep:** बाँकी `<Sparkles />` (`46`), decorative emojis (`49` फाइल), purple (`368`), `backdrop-filter` (`313`) सफा गर्ने + `Mukta` स्थानीय रूपमा self-host गरी वास्तविक मोबाइल डिभाइसमा परीक्षण गर्ने।
