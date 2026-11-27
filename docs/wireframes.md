# Wireframes

Implemented screen (captured from the running console):

![Documentation Sync Console](images/console.png)

## Layout

```text
+--------------------------------------------------------------+
| Documentation Sync Console                      [ Sync now ] |
| Billing API reference generated from sources/billing-api.json|
+--------------------------------------------------------------+
| Sync complete: 2 endpoint(s) checked, 1 Not Found.           |
|                                                              |
| Endpoints                                                    |
| +--------+-----------+-----------------+-------+-----------+ |
| | METHOD | PATH      | SUMMARY         | AUTH  | OWNER     | |
| | GET    | /invoices | List invoices.. | Bearer| billing.. | |
| | POST   | /invoices | Create invoice  | Bearer| Not Found | |
| +--------+-----------+-----------------+-------+-----------+ |
|                                                              |
| Generated docs/API.md                                        |
| +----------------------------------------------------------+ |
| | # Billing API ...                                        | |
| +----------------------------------------------------------+ |
|                                                              |
| Recent syncs (sqlite)                                        |
| TIME              STATUS  ENDPOINTS  NOT FOUND  ERROR        |
+--------------------------------------------------------------+
```

## Interaction

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Syncing: press Sync now
  Syncing --> Success: 200
  Syncing --> Failure: 4xx / 5xx
  Success --> Idle: refresh tables
  Failure --> Idle: refresh tables
```

## Accessibility

Status uses `role="status"`, source errors use `role="alert"`, the button is keyboard focusable with a visible focus ring, and a Not Found cell is distinguished by text as well as colour.
