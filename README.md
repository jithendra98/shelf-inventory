# Shelf

[Live MERN demo](https://shelf-inventory.onrender.com/) · [Instant browser demo](https://jithendra98.github.io/shelf-inventory/)

The Render demo runs React, Express, Node.js and MongoDB. Allow about a minute for startup after inactivity. Use sample data only. Changes are shared between visitors and reset on restart.

The GitHub Pages build stores sample changes in your browser. Run `npm run build:pages` to reproduce the static build and `node test/browser.js --pages` to test the published demo.

The Dockerfile runs the full MERN demo with a temporary MongoDB process bound to loopback. Only the web server listens publicly.

Shelf helps a small office keep track of shared supplies. A stock count alone can't explain why six notebooks disappeared. Shelf records each receipt or withdrawal with an optional note and highlights items that need reordering.

![Shelf inventory with status filters and sample stock](docs/inventory.png)

## Run a local demo

Use Node.js 24 and npm. From a terminal, run

```sh
git clone https://github.com/jithendra98/shelf-inventory.git
cd shelf-inventory
npm ci
npm run demo
```

Open [Shelf on localhost](http://127.0.0.1:4100). The demo builds React, starts a temporary MongoDB server and seeds 12 items. The first demo or test run downloads a MongoDB 7.0.24 binary and requires internet access. On Windows the download is about 600 MB. Stop with Ctrl+C. Demo changes disappear on restart.

### Try the workflow

1. Select **Low stock**. The A5 Grid Notebook has six units against a threshold of ten.
2. Choose **Adjust**, select **Stock in**, enter five units and add a delivery note. The notebook leaves the low stock list at eleven units. Check **Activity** for the receipt.
3. Select **Inventory** and **Total items**. Search by name or SKU, filter by category or page through the results. The summary cards always count the entire inventory.
4. Add an item with a unique SKU. Edit its threshold, record a withdrawal and check the balance preview. Deleting the item also deletes its history.

<img src="docs/adjust.png" width="290" alt="Mobile withdrawal preview showing a balance of 21 after removing three units">

## Keep your data

Start a local MongoDB service or supply a MongoDB connection URI with a database name. Copy `.env.example` to `.env` and adjust `MONGODB_URI` and `PORT` as needed. Defaults are `mongodb://127.0.0.1:27017/shelf` and `4100`. Keep credentials out of Git. Stop the demo before using the same port.

```sh
npm run build
npm start
```

This mode starts with an empty collection on first use. Rebuild after changing the frontend and restart Node after changing server code.

## Design and API

React 19 renders the inventory and activity views in [main.jsx](src/main.jsx). [Editor.jsx](src/Editor.jsx) handles forms and [api.js](src/api.js) centralizes fetch, timeouts and response errors. Vite builds the UI. Node.js and Express 5 serve the build and JSON API from one origin. [app.js](server/app.js) validates input with Zod and uses the official MongoDB driver. The [shared module](shared/items.js) defines category choices, the quantity limit and stock classification.

| Request | Behavior |
| --- | --- |
| GET /api/items | Return the demo flag and items with recent movements |
| POST /api/items | Create an item with name, sku, category, quantity and minimum. Return 201 |
| PUT /api/items/:id | Replace name, sku, category and minimum while preserving the balance |
| POST /api/items/:id/adjust | Apply a signed integer delta and a note string, which may be empty |
| DELETE /api/items/:id | Return the removed document |

SKUs are trimmed and uppercased before a unique index checks them. Counts range from 0 to 999,999. Zero means out of stock. A positive count at or below the threshold means low stock. Validation failures return 400, absent records return 404, and duplicates or impossible adjustments return 409. Errors use an `error` field.

**Why a single document?** The balance and recent movements belong together. A conditional `findOneAndUpdate` checks the current balance, increments it and appends history in one atomic operation. If two clients each take four units from a stock of five, only one write can match. Metadata edits cannot set quantity. Keeping 50 entries bounds document growth.

## Verification

- `npm test` starts a separate temporary MongoDB process. Four integration tests exercise all five endpoints, invalid input, unique SKUs, concurrent withdrawals, threshold boundaries and history retention. They never use the configured persistent database.
- With a fresh `npm run demo` running on port 4100 and Chrome installed, run `node test/browser.js` in another terminal. The Playwright script checks pagination, filters, a 390px viewport, duplicate handling, creation, adjustment, activity, editing, persistence across reload and deletion. It prints HTTP results and refreshes both screenshots.
- During development the Vite build caught an unavailable font stylesheet. Switching to the package's index stylesheet fixed the build. The MongoDB packages were also upgraded after an audit warning. The final local audit reported zero known vulnerabilities.

## AI development experience

OpenAI Codex assisted with implementation, debugging and testing. The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) v2.3.7 was installed in an isolated profile. The following activities used its bundled local indexer directly from Node and read the resulting project catalog. No Code0 chat session or hosted team graph was used.

| Task | Code0 finding | Independent check and outcome |
| --- | --- | --- |
| Plan API tests | The route catalog at `8293b53` listed five Express handlers and their source lines. | Compared the verbs and paths with app.js and exercised each through HTTP, including missing and duplicate records. |
| Check database coverage | The same index showed zero database accesses despite the MongoDB driver import. | Inspected the update and read the stored document after competing withdrawals. The rejected request left no history entry. Added a retention test for the 50-entry cap. |
| Review module dependencies | At `969f2fa` the index resolved 13 local imports with none unresolved. Both React modules depended on the shared definitions and API helper. | Checked the imports, built with Vite and verified that a balance equal to the threshold appears as low stock in Chrome. |
| Trace adjustments | The HTTP catalog listed the base path in api.js and a separate /adjust fragment in Editor.jsx. | Compared the browser response log with the Express route. The composed POST reached the item-specific URL, returned 200 and produced a visible activity entry. |

## Limits

Shelf binds to loopback and has no user accounts or access controls. Keep it local. Filtering and pagination operate on the full fetched list, which suits small inventories. Other clients need to refresh to see changes. Metadata edits use last-write-wins semantics. History is a recent activity view and disappears with its item. If a request times out, refresh to verify the balance before repeating a movement.
