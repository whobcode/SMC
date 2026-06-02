# Script Manager (SMC)

A D1-backed admin app to catalog, tag, search and manage your scripts — on Cloudflare Workers
(TypeScript + Hono + D1). Originally specced as a CLI; rebuilt as a Worker app with a web admin UI.

## Features
- Full CRUD over script metadata (name, path, language, description, tags, url) in D1
- Search across name/description/tags/path
- One-click bulk import of `.py` files from a GitHub repo (defaults to `Python-Scripts`)
- Modal add/edit UI

## Setup
```bash
npm install
npm run setup     # creates D1 db, writes its id into wrangler.jsonc, applies schema.sql
npm run dev
```

## Deploy
```bash
npm run deploy
```

## API
- `GET    /api/scripts?q=` list/search
- `POST   /api/scripts`    create `{name, path?, language?, description?, tags?, url?}`
- `PUT    /api/scripts/:id` update
- `DELETE /api/scripts/:id` delete
- `POST   /api/import` `{repo?}` bulk import .py files from GitHub

## Stack
Cloudflare Workers · Hono · D1 · GitHub API
