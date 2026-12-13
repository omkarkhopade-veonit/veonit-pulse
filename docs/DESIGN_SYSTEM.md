# Pulse design system

The public VeonIT site was reviewed at https://veonit.com/. An approved internal token set and permission to reuse corporate artwork were not established. Pulse uses a provisional navy and teal palette, a Lucide Activity mark and locally bundled Geist Variable.

| Semantic role | Light | Dark |
| --- | --- | --- |
| Canvas / text | #f5f7f8 / #182e36 | #101e24 / #e4edef |
| Card | #ffffff | #192a31 |
| Primary | #086b62 | #79d8bf |
| Secondary / accent | #e6efed / #dff3ed | #283e43 / #20443e |
| Sidebar / active text | #102d35 / #95e3cb | #0d2229 / #95e3cb |
| Muted text | #51636b | #b0c1c8 |
| Border and input | #d4dedf | #354a51 |
| Focus ring | #08776d | #8bead4 |
| Success / warning / information | #086a4d / #a76916 / #537eb2 | #89dec0 / #e5ae60 / #83a9dc |
| Destructive | #aa3535 | #ffaba9 |

src/index.css connects Tailwind v4 and the shadcn theme. src/App.css defines Pulse semantic overrides, responsive layouts and component styling. Use the semantic variables for new UI. Cards use a 12px radius, subtle border and shadow, 14–18px grid gaps and 16–20px padding. Use a single page heading and short section headings. Keep supplemental text readable and supply text equivalents for chart values.

Theme selection supports light, dark and system. An early document script sets the initial class before React paints. Only the preference is persisted. System changes update live. Native selects, visible focus rings, a skip link, named icon controls, a Radix modal drawer and reduced-motion rules support keyboard and assistive-technology use.

At 1100px the metrics switch to two columns, at 850px workspace navigation becomes a drawer, and at 620px detail panels stack. Check desktop and mobile in both themes after layout changes.

Step 3 retains these tokens. Management has its own labeled segment. The employee task panel spans the content width before allocation. Link each action to its module and display the same derived count in the KPI. Keep fixture controls off ordinary pages.

Step 5 uses the corporate blue, navy and green documented in VEONIT_BRAND_ALIGNMENT.md. Keep status words visible independently of color.
