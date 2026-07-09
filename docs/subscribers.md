# Subscriber & Verification Alert Infrastructure

This document details the secure double opt-in email subscription flow, secure hashing architecture, token expiration limits, and notification pipelines.

---

## 1. Double Opt-In Subscriber Workflow

To ensure verification integrity, StatusForge implements a double opt-in subscription pattern:

```mermaid
sequenceDiagram
  participant Client as Public Client UI
  participant Actions as Server Action (subscribeAction)
  participant Service as SubscriberService
  participant DB as PostgreSQL DB
  participant Queue as NotificationQueue
  participant Provider as ConsoleNotificationProvider

  Client->>Actions: Submit email address
  Actions->>Service: invoke subscribe()
  Service->>Service: Validate format & check duplicates
  Service->>Service: Generate raw UUID token
  Service->>Service: SHA-256 hash token
  Service->>DB: Write subscriber (PENDING status, token hash)
  Service->>Queue: Push dispatch job
  Service-->>Client: Return Verification Pending State
  Queue->>Provider: sendVerificationEmail(rawToken)
  Provider-->>Console: Print verification link containing rawToken
```

---

## 2. Secure Token Hashing Architecture

Verification links can contain sensitive endpoints. If raw tokens are leaked via database disclosure, unauthorized users could spoof email verifications or execute cancellations.

### Mitigation:
*   StatusForge never stores raw verification tokens in the database.
*   We generate a secure UUID: `const rawToken = crypto.randomUUID();`.
*   We compute its SHA-256 signature hash:
    ```typescript
    crypto.createHash('sha256').update(rawToken).digest('hex')
    ```
*   The **hashed representation** is stored inside the `verificationToken` column.
*   The **original raw UUID** is sent to the subscriber's email box.
*   During verification or unsubscription, we hash the incoming token from the request query parameter and check for a matching hash in the database, protecting database data dumps.

---

## 3. Link Expiration & Unsubscribe Rules

*   **24-Hour Expiration Window**: Verification links expire 24 hours after creation. If a user clicks an expired link, StatusForge renders a friendly dark-themed HTML notice explaining the timeout and linking back to request a fresh link.
*   **Secure Unsubscribe Link**: Alert emails contain a matching unsubscribe link structure:
    `GET /api/subscribe/unsubscribe?token=[rawToken]`
    Hashing and verification rules match the opt-in flow.
