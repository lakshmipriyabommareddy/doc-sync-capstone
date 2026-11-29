# Wireframes (Cursor run)

Input: `docs/lld.md`. Agent: `architect`. Text wireframes for the browser console at `http://127.0.0.1:3000`.

## Main screen (default source, after load)

```
+--------------------------------------------------------------------------+
| Billing API documentation sync                [ 1 field Not Found ]      |  <- header, data-testid="not-found-badge"
+--------------------------------------------------------------------------+
| Source: sources/billing-api.json     Output: docs/API.md                 |
|                                                    [ Sync now ]          |
|  Status: Synced 2 endpoints, 1 Not Found at 29 Nov 2026, 20:40 IST       |  <- success message (role="status")
+--------------------------------------------------------------------------+
| Endpoints                                                                |
| Method | Path       | Summary                         | Auth                  | Owner      |
| GET    | /invoices  | List invoices for the auth...   | Bearer token required | billing-team |
| POST   | /invoices  | Create an invoice               | Bearer token required | Not Found  |  <- Not Found cell highlighted
+--------------------------------------------------------------------------+
| Markdown preview (docs/API.md)                                           |
| # Billing API                                                            |
| ## GET /invoices                                                         |
| ...                                                                      |
+--------------------------------------------------------------------------+
| Recent syncs                                                             |
| Time                  | Status | Endpoints | Not Found | Message         |
| 29 Nov 2026, 20:40    | ok     | 2         | 1         |                 |
+--------------------------------------------------------------------------+
```

## Error state (bad source)

```
+--------------------------------------------------------------------------+
| Billing API documentation sync                [ 1 field Not Found ]      |
+--------------------------------------------------------------------------+
|                                                    [ Sync now ]          |
|  Error (role="alert"): Source file is missing or not valid JSON.          |
|  docs/API.md was not changed.                                            |
+--------------------------------------------------------------------------+
| Recent syncs: new row with status "error" and the sanitised message       |
+--------------------------------------------------------------------------+
```

## Empty source (no endpoints)

```
| Endpoints: No endpoints are defined.                                     |
| Badge: [ 0 fields Not Found ]                                            |
```

## Rules shown on screen

| Element | Rule |
| --- | --- |
| Badge | Counts `Not Found` cells in the endpoints table; singular "1 field" and plural "N fields". |
| Not Found cells | Highlighted with a visible style and the text `Not Found`; never empty. |
| Sync now | Disabled while a sync runs; success and error use different text and colour. |
| Source text | Shown as text only, never as HTML. |
