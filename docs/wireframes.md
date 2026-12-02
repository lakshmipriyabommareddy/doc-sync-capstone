# Wireframes (Cursor run)

Input: `docs/lld.md`. Agent: `architect`. Text wireframes for the browser console at `http://127.0.0.1:3000`.

## Main screen (default source, after load)

```
+--------------------------------------------------------------------------+
| Documentation Sync Console      [ 1 field Not Found ]  [ Sync now ]      |  <- header; badge has data-testid="not-found-badge"
| Billing API reference generated from sources/billing-api.json            |
+--------------------------------------------------------------------------+
|  Sync complete: 2 endpoint(s) checked, 1 Not Found.                      |  <- status line (role="status", data-testid="status")
+--------------------------------------------------------------------------+
| Endpoints                                                                |
| Method | Path       | Summary                         | Auth                  | Owner      |
| GET    | /invoices  | List invoices for the auth...   | Bearer token required | billing-team |
| POST   | /invoices  | Create an invoice               | Bearer token required | Not Found  |  <- Not Found cell highlighted
+--------------------------------------------------------------------------+
| Generated docs/API.md  (plain text in a pre element)                     |
| # Billing API                                                            |
| ## GET /invoices                                                         |
| ...                                                                      |
+--------------------------------------------------------------------------+
| Recent syncs (sqlite)                                                    |
| Time                  | Status | Endpoints | Not Found | Error           |
| 29 Nov 2026, 20:40    | ok     | 2         | 1         |                 |
+--------------------------------------------------------------------------+
```

## Error state (bad source)

```
+--------------------------------------------------------------------------+
| Documentation Sync Console      [ 1 field Not Found ]  [ Sync now ]      |
+--------------------------------------------------------------------------+
|  Sync failed: Source is not valid JSON                                   |  <- status line (role="status", error colour)
+--------------------------------------------------------------------------+
| Recent syncs: new row with status "error" and the message in the Error   |
| column                                                                   |
+--------------------------------------------------------------------------+

```

The text after "Sync failed:" is the `error` value from the server. If `GET /api/endpoints` fails, the endpoints section shows the message in a separate element (`role="alert"`, `data-testid="endpoints-error"`) and the badge reads `Not Found count unavailable`.

## Empty source (no endpoints)

```
| Endpoints: No endpoints are defined.                                     |
| Badge: [ 0 fields Not Found ]                                            |
```

## Rules shown on screen

| Element | Rule |
| --- | --- |
| Badge | Sums the `notFound` arrays from `GET /api/endpoints` (one per `Not Found` cell); singular "1 field" and plural "N fields". |
| Not Found cells | Highlighted with a visible style and the text `Not Found`; never empty. |
| Sync now | In the header; disabled while a sync runs, with the status line reading `Syncing...`. Success (`Sync complete: ...`) and error (`Sync failed: ...`) use different text and colour in the same status line. |
| Source text | Shown as text only, never as HTML. |
