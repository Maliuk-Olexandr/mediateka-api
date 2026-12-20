# Filter the list by type

## Goal

A user can see only the items of one type, such as only their movies, to find what they plan, are in the middle of, or have completed in that medium.

## Behavior

The feature is ready when:

### Request

- The client asks for one type with the `type` query parameter of `GET /media`, such as `?type=movie`.
- The valid values are `book`, `movie`, `series` and `game`.
- With a valid `type`, the list holds only items of that type.
- Without `type`, the list is the same as today.

### With the other list parameters

- `type` works together with `status`: the list holds only items that have both that type and that status. For example, `?type=game&status=completed` returns only completed games.
- `type` works together with `sort`: the list holds only items of that type, in the order that `sort` sets. The order rules do not change.
- `type` works together with pagination: pages hold only items of that type, and `totalItems` and `totalPages` count only items of that type.

### Invalid value

- A value outside the valid values returns 400 with an error for `type`. This covers an unknown word (`type=film`), a capital letter (`type=Movie`) and an empty value (`type=`).

## Edge cases

- **Repeated `type`:** a request with more than one `type` returns 400 with an error for `type`, even when the values are valid or equal, such as `?type=book&type=movie` or `?type=book&type=book`.
- **No items of that type:** `items` is empty and `totalItems` is 0. It is not an error.
- **Other users:** their items never appear, as today.

## Out of scope

- Several types in one request.
- All types except one.
- Capital letters in the value of `type`: they return 400.
- Changes to how other unknown query parameters are handled. They stay ignored.
- The number of items of each type.
- Filters by other fields, such as title or rating.

## Open questions

None.
