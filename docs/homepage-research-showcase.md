# Homepage research showcase

The homepage presents one rotating, image-backed showcase for the three research focus areas. It replaces the old hero/category-card duplication and the generic “Accelerating Regional Health” heading and subtitle.

## Supplied backgrounds

| Order | Topic | Public image | Pipeline filter |
| --- | --- | --- | --- |
| 1 | Vaccine Innovation | `/images/home/vaccine-innovation.jpg` | Vaccines |
| 2 | Pharmaceuticals | `/images/home/pharmaceuticals.jpg` | Pharmaceutical |
| 3 | Diagnostics | `/images/home/diagnostics.jpg` | Diagnostics Tools & Systems |

`lib/constants.ts` stores each slide's image, intrinsic dimensions, focal point, title, description, and research-area destination together. Replace an image or adjust `imagePosition` there to change its crop without changing carousel behavior.

`components/home/ResearchShowcase.tsx` owns presentation and controls. `pages/Home.tsx` composes it with the existing product, research, and news sections.

## Motion and interaction

- Slides crossfade with a gentle image zoom and a short caption entrance. Automatic rotation advances every six seconds.
- The three category buttons are the slide selectors and expose their selected state with touch-friendly targets. Arrow keys, Home, and End work while a category selector is focused. There is no separate playback-control strip; hovering or keyboard focus pauses automatic rotation.
- Hover and keyboard focus pause automatic rotation while the user interacts. Rotation resumes after pointer/focus leave. Hidden browser tabs stop rotating.
- Reduced Motion disables automatic rotation, zoom, and caption movement; all three topics remain available through manual controls.
- Mobile layouts use full-width backgrounds and a stronger vertical overlay. Desktop places the image toward the right with text on a readable navy overlay. Compact controls and category labels fit narrow screens.
- The supplied assets use local public URLs. The first image is high-priority; the remaining backgrounds are lower-priority so they can be ready for a transition.

Browser checks cover image loading, rotation/hover pause, focus and keyboard interaction, reduced motion, category links, widths from 320px to 1920px, and light/dark accessibility.
