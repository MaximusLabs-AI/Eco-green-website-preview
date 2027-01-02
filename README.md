# Eco-Green Heating & Cooling: homepage preview

A design preview of the new homepage, built from the approved Paper design. It is not the live site and is hidden from search engines. The forms check what you type but send nothing.

**Preview:** https://maximuslabs-ai.github.io/Eco-green-website-preview/

## Branches

- `main`: the finished page, which GitHub Pages serves
  - `design-1` to `design-4`: one homepage design each, opened from the first page
- `source`: the code it is built from, and the audit

## Run it (from the `source` branch)

```
npm install
npm run dev        # work on it
npm run build      # make the site in dist/
npm run audit      # compare the build with the Paper design, both ways, score out of 10
npm run behaviour  # menus, house, services, reviews, forms, keyboard, 15 screen widths
```

Built with Astro and TypeScript, with plain CSS so every size matches the design to the pixel. The page ships no framework.

- `src/components`: the page, section by section
- `src/data.ts`: wording, links, prices, questions
- `src/styles/global.css`: the three layouts (phone, tablet, desktop) and the motion
- `audit/paper`: the design the audit compares against
- `audit/report.md`: the latest audit result

The people in the reviews section are stand-in photos and are labelled that way on the page.
