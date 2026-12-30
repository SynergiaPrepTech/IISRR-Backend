# Course enrollment

How to integrate course enrollment. There is no payment gateway: the user pays
outside the system, uploads the receipt, and a course admin checks it by hand.

```
apply with receipt -> pending -> approved -> user gets the "student" role
                              -> rejected -> user sees the reason, may apply again
```

A decision is final. A user can hold only one pending or approved application
per course.

## Endpoints

All paths start with `/api/v1/enrollments` and need
`Authorization: Bearer <accessToken>` (see [authentication](../authentication.md)).

| Method and path | Who | Purpose |
| --- | --- | --- |
| `POST /` | Any signed-in user | Apply for a course |
| `GET /me` | Any signed-in user | Own applications, newest first |
| `GET /:enrollmentId/receipt` | Applicant or `course_admin` | The receipt file |
| `GET /` | `course_admin` | All applications, oldest first |
| `GET /:enrollmentId` | `course_admin` | One application |
| `PATCH /:enrollmentId/decision` | `course_admin` | Approve or reject |

`super_admin` cannot review applications unless the account also has the
`course_admin` role.

## Listing courses

`GET /api/v1/courses` is public and returns the published courses, by title:

```json
{
  "success": true,
  "message": "Success",
  "data": [{ "id": "6f1c...", "title": "Research Methods", "fee": 1500 }]
}
```

Use `id` as the `courseId` when applying.

## Managing courses (course admin)

| Method and path | Permission | Purpose |
| --- | --- | --- |
| `GET /api/v1/courses/manage` | `course:create` | All courses with every detail, newest first, drafts included |
| `POST /api/v1/courses` | `course:create`, and `course:publish` when `status` is `published` | Add a course |
| `PUT /api/v1/courses/:courseId` | `course:create` | Replace every detail except `status`. A detail left out is cleared |
| `DELETE /api/v1/courses/:courseId` | `course:create` | Delete a course. `409` if it has applications: hide it instead |
| `PATCH /api/v1/courses/:courseId/status` | `course:publish` | Publish or hide a course |

Add a course with a JSON body. Only `title` and `fee` are required:

| Field | Rules |
| --- | --- |
| `title` | 1 to 200 characters |
| `fee` | Text, more than 0, at most two decimals: `"1500"` or `"1500.50"` |
| `summary` | At most 300 characters |
| `description` | At most 5000 characters |
| `instructor`, `duration` | At most 100 characters each |
| `level` | `beginner`, `intermediate` or `advanced` |
| `mode` | `online`, `offline` or `hybrid` |
| `startDate` | `YYYY-MM-DD` |
| `eligibility` | At most 1000 characters |
| `status` | `draft` (default) or `published` |

The answer has the same fields plus `id` and `createdAt`, with `fee` as a number
and `null` for details that were not given. `PATCH` takes `{ "status": "published" }`
or `{ "status": "draft" }`. Hiding a course stops new applications and leaves the
existing ones as they are. Changing the fee does not change `courseFee` on
applications already sent.

## Applying

Send `multipart/form-data`:

| Field | Rules |
| --- | --- |
| `courseId` | UUID of a published course |
| `amountPaid` | More than 0, at most two decimals: `1500` or `1500.50` |
| `paymentMethod` | `upi`, `bank_transfer`, `cash`, `cheque` or `other` |
| `transactionReference` | 1 to 100 characters |
| `paidOn` | `YYYY-MM-DD`, not in the future |
| `receipt` | One PDF, JPG or PNG file, at most 5 MB |

The file type is read from the file's content, not its name. `amountPaid` is not
compared with the course fee; the admin sees both and decides.

```js
const form = new FormData();
form.append("courseId", courseId);
form.append("amountPaid", "1500.50");
form.append("paymentMethod", "upi");
form.append("transactionReference", "UTR123");
form.append("paidOn", "2026-01-15");
form.append("receipt", fileInput.files[0]);

// Do not set Content-Type yourself: the browser adds the form boundary.
const response = await fetch(`${API}/api/v1/enrollments`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}` },
  body: form,
});
```

Response `201`:

```json
{
  "success": true,
  "message": "Application submitted",
  "data": {
    "id": "0b0e7c52-5a0e-4a53-9a0b-5f3f5f0f7a11",
    "status": "pending",
    "course": { "id": "6f1c...", "title": "Research Methods" },
    "payment": {
      "courseFee": 1500,
      "amountPaid": 1500.5,
      "method": "upi",
      "transactionReference": "UTR123",
      "paidOn": "2026-01-15",
      "receiptUrl": "/api/v1/enrollments/0b0e7c52-5a0e-4a53-9a0b-5f3f5f0f7a11/receipt"
    },
    "rejectionReason": null,
    "decidedAt": null,
    "createdAt": "2026-01-15T09:30:00.000Z"
  }
}
```

`courseFee` is the fee at the time of applying. `GET /me` returns an array of
the same objects. No email is sent on a decision, so use `GET /me` to show the
current status.

## Showing the receipt

`receiptUrl` needs the access token, so it does not work directly in
`<img src>` or a link. Fetch it first:

```js
const response = await fetch(`${API}${payment.receiptUrl}`, {
  headers: { Authorization: `Bearer ${accessToken}` },
});
if (!response.ok) throw new Error("Receipt could not be loaded");
const url = URL.createObjectURL(await response.blob());
// Call URL.revokeObjectURL(url) when the receipt is closed.
```

## Reviewing (course admin)

`GET /?status=pending&page=1&limit=20`. All three are optional: `status` is
`pending`, `approved` or `rejected`, and `limit` is at most 100.

`data` is `{ items, page, limit, total }`. Each item, and `GET /:enrollmentId`,
has the fields shown above plus:

```json
{
  "user": { "id": "a81d...", "fullName": "Test User", "email": "user@example.com" },
  "decidedBy": null
}
```

Decide with a JSON body. `reason` is required to reject (at most 500 characters)
and is shown to the applicant:

```json
{ "status": "approved" }
```

```json
{ "status": "rejected", "reason": "The receipt is not readable" }
```

Admins cannot decide their own application.

## After approval

The user gets the `student` role at once, without signing in again. Call
`GET /api/v1/auth/me` to load the new roles and permissions.

The `student` role is not tied to a course. Code that serves course content must
also check for an approved enrollment in that course.

## Errors

```json
{
  "success": false,
  "code": "VALIDATION_FAILED",
  "message": "Invalid input",
  "data": null,
  "errors": [{ "field": "receipt", "message": "A file is required" }]
}
```

| Status | `code` | When |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | A field, filter or file is invalid; see `errors` |
| 401 | `UNAUTHENTICATED` | The access token is missing, invalid or expired |
| 403 | `FORBIDDEN` | Not allowed, someone else's receipt, or an admin's own application |
| 404 | `NOT_FOUND` | The course is missing or not published, or the application does not exist |
| 409 | `CONFLICT` | Already applied for this course, or already decided |
| 429 | `RATE_LIMITED` | More than 20 applications in an hour; wait for `Retry-After` seconds |
| 503 | `SERVICE_UNAVAILABLE` | Temporary problem; try again shortly |

## Setup

1. Run `npm run migrate` to create the `courses` and `enrollments` tables
   and add the course details.
2. Give the reviewer the `course_admin` role: a super admin sends
   `POST /api/v1/role-assignments` with `{ "email": "...", "role": "course_admin" }`.
3. Add courses in the admin portal, or with `POST /api/v1/courses`. Published
   courses then appear in `GET /api/v1/courses`.

Receipts are stored in `storage/receipts`, outside git. Back the folder up, and
mount it as a volume when running in Docker. Any reverse proxy must accept
request bodies a little over 5 MB; Nginx allows only 1 MB unless
`client_max_body_size` is raised.
