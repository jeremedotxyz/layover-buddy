# Layover Buddy web

Web frontend for Layover Buddy. It uses the same 12 airports and the hand-seeded restaurant list as the iOS app. The seed JSON and restaurant images are symlinks to `LayoverBuddy/Resources/`, not a second copy.

```bash
cd web
npm install
npm run dev
```

Hotel search stays on iOS. This site does not invent hotel prices or MapKit results.

Deploy the preview from the repo root:

```bash
aws amplifygen3 deploy --filter web
```
