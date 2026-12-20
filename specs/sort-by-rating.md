# Sort the list by rating

## Goal

A user can see their list ordered by rating, highest first or lowest first, to find their best or worst rated items.

## Behavior

The feature is ready when:

### Request

- The client asks for rating order with the `sort` query parameter of `GET /media`.
- `sort=rating_desc` puts the highest rating first. `sort=rating_asc` puts the lowest rating first.
- Without `sort`, the list stays newest first, as today.
- Other sort fields can be added later without a change to the requests that clients send for rating order.

### Order

- Rated items come first, ordered by rating in the chosen direction.
- Unrated items come after all rated items, in both directions.
- Items with the same rating are ordered newest first. The unrated items at the end are ordered newest first too.

### With the other list parameters

- Rating order works together with the `status` filter: the list holds only items with that status, in rating order.
- Pagination works as today. Pages follow the rating order, and `totalItems` and `totalPages` count the same items as without sorting.

### Invalid value

- Any `sort` value other than `rating_desc` or `rating_asc` returns 400 with an error for `sort`.

## Edge cases

- **Rating order without a direction:** `sort=rating` returns 400 with an error for `sort`.
- **Repeated `sort`:** a request with more than one `sort`, such as `?sort=rating_asc&sort=rating_desc`, returns 400 with an error for `sort`, even when the values are valid.
- **Completed item without a rating:** it is unrated and comes at the end.
- **Item that left `completed`:** it lost its rating, so it is unrated and comes at the end.
- **Status `planned` or `in_progress`:** no item has a rating, so the list is newest first in both directions.
- **No rated items:** the list is newest first in both directions.
- **Equal ratings across pages:** an item appears on exactly one page while the list does not change between requests.
- **Page after the last one:** `items` is empty, as today.
- **Empty list:** `items` is empty, as today.
- **Other users:** their items never appear, as today.

## Out of scope

- Sorting by other fields, such as title, completion date or update date.
- Sorting by several fields that the client chooses.
- Filtering by type. It is a separate task in `ROADMAP.md`.
- Filtering by rating, such as "rating 4 or higher".
- Changes to how other unknown query parameters are handled.

## Open questions

None.
