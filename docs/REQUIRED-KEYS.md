# Required keys

| Variable name | What it is | Where to get it (service + page) | Used in (file / feature) | Frontend-safe or server-only | Needed since (commit) | Status: needed / provided |
|---|---|---|---|---|---|---|
| `VITE_REWARDED_AD_TAG_URL` | Public VAST ad tag URL | Ad provider dashboard / ad unit tag | `src/features/ads/adConfig.ts` / rewarded ads | Frontend-safe (public URL) | Working tree | needed |
