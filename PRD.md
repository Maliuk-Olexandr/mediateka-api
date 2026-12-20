# Product requirements: mediateka-api

## Product

A REST API for one person to keep a personal list of books, movies, series and games: what they plan, what they are in the middle of, and what they have completed. Each user has their own private list. The project runs only locally and has no frontend.

## Features

- **Account:** register with email and password, log in, log out, see the current user.
- **List:** create, view, update and delete items. The list is paginated, newest first, and can be filtered by status and by type.
- **Completion:** mark an item as completed and rate it.

## Business rules

### Confirmed by the owner

- Users do not see each other's items.
- A rating is an integer from 1 to 5. Only completed items have one.
- There are no other rules or features. Treat anything not in this document as out of scope until the owner asks for it.

### Current behavior, taken from the code

The owner has not confirmed these one by one. Ask before you change them.

- An item has one type (`book`, `movie`, `series`, `game`) and one status (`planned`, `in_progress`, `completed`). The default status is `planned`.
- A title is required and has 1 to 100 characters after trimming.
- A rating is optional for a completed item.
- The server sets the completion date when an item becomes completed. The client cannot set it.
- An item that stays completed keeps its completion date.
- An item that leaves `completed` loses its rating and completion date.
- Deleting an item is permanent.
- An email belongs to one account, and letter case does not matter. A password has at least 8 characters.
- A session lasts 7 days from login or registration and is not extended by use.
- A list page has 20 items by default and 100 at most.

## Open questions

1. Is it intended that an item loses its rating and completion date for good when it leaves `completed`?
2. Should a user be able to remove a rating and keep the item completed? Today they can only replace it.
3. What does "completed" mean for a series (a season or the whole series) and for a game?
4. May a user have two items with the same title and type? Today they can.
5. Should an unknown list parameter, such as `?foo=bar`, return an error? Today it is ignored and the full list is returned.
6. Which limits are fixed product decisions: title length, password length, session length, page size?
7. What is the next planned change to the product?
