# 🌐 BITS Web — Hono + Vite + Cloudflare Workers

> Demo production untuk `bits-qris` — edge-native, Node 24 LTS.

## Stack Latest (2026-08-31)

- **Hono 4.13.5** — 14KB, edge-native
- **Vite 8.2.2** — bundler + HMR
- **@cloudflare/vite-plugin 1.54.2** — Vite ↔ Workers interop
- **Wrangler 4.127.1** — deploy Workers
- **TypeScript 6.0.3**, **Node 24** types (LTS)

## 🎨 Desain

- Palet `#FFFBF5` / `#0A0A0A` / `#C8C0B0`, tipografi `Instrument Serif` + `JetBrains Mono`
- Dark/light via `data-theme`, install tabs, hero terminal, toast paper
- Riwayat konversi lokal (`localStorage`, maks 10, dedupe payload), export QR PNG + SVG, decode foto QR offline via jsQR bundled

## 🚀 Dev

```bash
npm ci                         # install workspaces
npm run build                  # build core 1x (dist/cjs + esm)
npm run dev --workspace=@bits/web   # → http://localhost:5173
npm run build --workspace=@bits/web && npx vite preview --host  # preview
npm run deploy --workspace=@bits/web # → qris.bits.co.id
```

## 🔌 API

| Endpoint                                                     | Deskripsi                                      |
| ------------------------------------------------------------ | ---------------------------------------------- |
| `GET /api/convert?qris=...&amount=50000&fee=1000&type=fixed` | Convert → `{dynamic, qrDataUrl, valid}`        |
| `GET /api/health`                                            | Health check → `{ok:true, worker:"bits-qris"}` |

> Core `convertQris` jalan di Workers (pure JS). `makeFile` (Jimp) **tidak** dipakai di edge — pakai `makeQrDataUrl` (5KB).

## ☁️ Deploy Cloudflare

| Langkah       | Perintah                                                                            |
| ------------- | ----------------------------------------------------------------------------------- |
| **1. Login**  | `npx cf auth login`                                                                 |
| **2. Build**  | `npm run build --workspace=@bits/web`                                               |
| **3. Deploy** | `npx cf deploy --prebuilt` → `qris.bits.co.id`                                      |
| **4. Config** | `cloudflare.config.ts`; Vite menentukan output assets, config mengatur SPA fallback |

Tidak ada `assets.directory` di `cloudflare.config.ts`: directory berasal
dari output Vite dan dicatat pada Cloudflare Build Output.

---

<div align="center">

**BITS QRIS Converter** · **BITS Web** · `qris.bits.co.id` · Dibuat dengan ❤️ oleh <a href="https://banten-it-solutions.github.io"><strong>Banten IT Solutions</strong></a>

</div>
