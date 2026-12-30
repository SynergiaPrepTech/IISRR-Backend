# Governing body and editorial board API

Both lists work the same way. Replace `/governing-body` with `/editorial-board` for the
editorial board. Paths are relative to `/api/v1`, and answers have the format
`{ success, message, data }`.

A Super Admin manages both lists. An Editor-in-Chief also manages the editorial board.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/governing-body` | Public | All members, in display order |
| GET | `/governing-body/photos/:file` | Public | A photo; use the address in `photo.src` |
| POST | `/governing-body` | Admin | Add a member, who is listed last |
| PATCH | `/governing-body/:memberId` | Admin | Change only the fields that are sent |
| DELETE | `/governing-body/:memberId` | Admin | Remove a member and their photo |
| PUT | `/governing-body/order` | Admin | `{ "ids": [...] }` with every member's id, in the new order |
| PUT | `/governing-body/:memberId/photo` | Admin | Upload or replace the photo |
| DELETE | `/governing-body/:memberId/photo` | Admin | Remove the photo |

Admin requests need `Authorization: Bearer <access token>`; see
[authentication](authentication.md).

## Fields

| Field | Rule |
|---|---|
| `name` | Required, up to 150 characters |
| `group` | Required, up to 100. The heading on the page, such as `Leadership` or `Editors` |
| `role` | The designation, such as `Treasurer`, up to 150 |
| `positions` | Up to 20 posts or occupations, most important first, 300 characters each |
| `biography` | Up to 5000 characters |
| `links` | Up to 10 of `{ "label", "url" }`. The address starts with `http://` or `https://` |

Send `null` or `""` to clear `role` or `biography`, and `[]` to clear a list.

## Photos

Add the member first, then send the photo as `multipart/form-data` in a field named
`photo`: JPG, PNG or WebP, up to 5 MB.

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -F photo=@portrait.jpg \
  http://localhost:5000/api/v1/governing-body/<memberId>/photo
```

`photo` is `null` or `{ "src", "alt" }`. `src` is normally a full address. A path such as
`/images/members/asit-kumar-das.webp` is a file of the IISRR website: an admin panel at
another address must put the website's address in front of it.

## Errors

| Status | Meaning |
|---|---|
| 400 | Invalid input; `errors` lists `{ field, message }` |
| 401, 403 | Not signed in, or not allowed |
| 404 | The member no longer exists |
| 409 | The order does not match the current list; load it again |

# Photo gallery API

A Super Admin manages the gallery.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/gallery` | Public | All photos, newest upload first. `?limit=8` returns the latest 8 |
| GET | `/gallery/photos/:file` | Public | An uploaded file; use the address in `src` |
| POST | `/gallery` | Admin | Upload a photo, as `multipart/form-data` |
| PATCH | `/gallery/:photoId` | Admin | Change `caption`, `alt` or `category`. Only what is sent changes |
| DELETE | `/gallery/:photoId` | Admin | Delete a photo and its file |

| Field | Rule |
|---|---|
| `photo` | JPG, PNG or WebP, up to 10 MB. About 1600 pixels wide is enough |
| `caption` | Required, up to 500 characters. Shown under the photo |
| `alt` | Required, up to 300. Describes the picture for people who cannot see it |
| `category` | Optional, up to 100. Becomes a filter on the gallery page |

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -F photo=@visit.jpg \
  -F "caption=Museum visit, Kolkata" -F "alt=Students around a display case" \
  -F "category=Workshops" http://localhost:5000/api/v1/gallery
```

# Homepage slides API

A Super Admin manages the slides at the top of the homepage.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/hero-slides` | Public | All slides, in order |
| GET | `/hero-slides/photos/:file` | Public | An uploaded file; use the address in `src` |
| POST | `/hero-slides` | Admin | Add a slide at the end, as `multipart/form-data` with `photo` |
| PATCH | `/hero-slides/:slideId` | Admin | Change details, as JSON. Only what is sent changes |
| PUT | `/hero-slides/:slideId/photo` | Admin | Replace the photo, as `multipart/form-data` |
| PUT | `/hero-slides/order` | Admin | `{ "ids": [...] }` with every slide once |
| DELETE | `/hero-slides/:slideId` | Admin | Delete a slide and its file. 409 for the last one |

| Field | Rule |
|---|---|
| `photo` | JPG, PNG or WebP, up to 10 MB. About 1920 pixels wide is best |
| `title`, `description` | Required, up to 120 and 250 characters |
| `alt` | Required, up to 300. Describes the picture for people who cannot see it |
| `buttonLabel` | Required, up to 40 |
| `buttonLink` | Required. `https://...`, or a homepage section such as `#research` |
| `focus`, `mobileFocus` | Optional. The part of the photo kept in view on computers and phones, as `left% top%`. Default `50% 40%` |
| `mobileWide` | Optional. `true` keeps a wider crop on phones, for people who sit far apart |

# Contact messages API

The website's contact form sends messages here. A Super Admin reads them.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/contact` | Public | Send a message, as JSON. Replies 201 `{ "data": { "id" } }` once it is stored |
| GET | `/contact` | Admin | Messages, newest first. `?status=new` or `handled`, `?page=1&limit=20` |
| PATCH | `/contact/:messageId` | Admin | `{ "status": "handled" }`, or `"new"` |
| DELETE | `/contact/:messageId` | Admin | Delete a message for good |

| Field | Rule |
|---|---|
| `name`, `email` | Required, up to 400 characters |
| `subject` | Up to 400, may be empty |
| `message` | Required, up to 2000 |

Unlike the other endpoints, `POST /contact` answers invalid input with 422 and
`{ "error": { "message", "fields": { "email": "..." } } }`, which the form shows beside each
field. An email address can send 5 messages an hour. One IP address can send 100, because
the website's server sends the form for all its visitors. More get a 429.

# Institutes API

The institutes that offer courses. A course admin or a Super Admin manages them
(`institute:manage`).

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/institutes` | Public | All institutes, by name |
| GET | `/institutes/:instituteId` | Public | One institute |
| GET | `/institutes/photos/:file` | Public | A logo; use the address in `logo.src` |
| POST | `/institutes` | Admin | Add an institute |
| PUT | `/institutes/:instituteId` | Admin | Replace every detail. One that is left out is cleared |
| DELETE | `/institutes/:instituteId` | Admin | Delete an institute. `409` while it has courses or instructors |
| PUT, DELETE | `/institutes/:instituteId/logo` | Admin | Upload or remove the logo, in a field named `logo` |

| Field | Rule |
|---|---|
| `name` | Required, up to 200 characters, and different from the others (`409`) |
| `location` | Up to 150 characters |
| `website` | An address that starts with `http://` or `https://` |
| `description` | Up to 5000 characters |

# Instructors API

Public profiles of the people who teach. They are not accounts: the `instructor`
role is given separately. A course admin manages them (`instructor:manage`).

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/instructors` | Public | All instructors, by name |
| GET | `/instructors/:instructorId` | Public | One instructor |
| GET | `/instructors/photos/:file` | Public | A photo; use the address in `photo.src` |
| POST | `/instructors` | Admin | Add an instructor |
| PUT | `/instructors/:instructorId` | Admin | Replace every detail. One that is left out is cleared |
| DELETE | `/instructors/:instructorId` | Admin | Delete an instructor. `409` while they teach a course |
| PUT, DELETE | `/instructors/:instructorId/photo` | Admin | Upload or remove the photo, in a field named `photo` |

| Field | Rule |
|---|---|
| `name` | Required, up to 150 characters |
| `designation` | Up to 150 characters |
| `instituteId` | The institute they belong to. The answer has `institute`: `{ id, name }` or `null` |
| `expertise` | Up to 20 subjects of 100 characters |
| `biography` | Up to 5000 characters |
| `links` | Up to 10 of `{ "label", "url" }` |

Logos and photos are JPG, PNG or WebP, up to 5 MB.
