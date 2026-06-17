# Wed2c Proxy Cloudflare Worker

A minimal Cloudflare Worker project based on the provided proxy code.

## Files

- `src/index.js` — Worker source code.
- `wrangler.toml` — Cloudflare Workers configuration.
- `package.json` — npm scripts for local development and deployment.
- `.dev.vars.example` — example local environment variables.

## Setup

```bash
npm install
```

## Local development

```bash
npm run dev
```

Wrangler will start a local dev server. The Worker reads these vars from `wrangler.toml` by default:

```toml
WED2C_HOST = "handmade.wed2c.com"
CUSTOM_HOST = "handmade.shopping.qzz.io"
```

If you want local-only overrides, copy the example file:

```bash
cp .dev.vars.example .dev.vars
```

Then edit `.dev.vars`.

## Deploy

First authenticate Wrangler:

```bash
npx wrangler login
```

Then deploy:

```bash
npm run deploy
```

## Custom domain / route

After adding your domain or route in Cloudflare, update `wrangler.toml`. Example:

```toml
routes = [
  { pattern = "handmade.shopping.qzz.io/*", zone_name = "shopping.qzz.io" }
]
```

Only deploy this Worker for domains and upstream services that you own or are authorized to proxy.
