
## Languages (EN / AZ / RU)

`/index.html` is the English source. `/az/index.html` and `/ru/index.html` are generated from it,
using the `T` translation dictionary inside the page, so search engines see each language as its own page.

After any change to `index.html`, regenerate them:

```bash
node tools/build-i18n.mjs
```

Never edit `az/index.html` or `ru/index.html` by hand.
