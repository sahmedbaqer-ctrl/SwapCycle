# Application Tests

Unit tests for `src/js/services.js`, the part of SwapCycle that holds every rule:
accounts, book listings, search, wishlist, exchanges, completion, reviews, messages and saving.

## How to run
You need Node.js 18 or newer. No packages to install.

```
npm test
```
or
```
node --test tests/services.test.js
```

## What is covered
Each test name starts with the ID used in the final report's test table.

| IDs | Feature |
|---|---|
| T01-T14 | Accounts: register, sign in, lockout, profile, photo, password, delete account |
| T15-T19 | Book listings and their input rules |
| T20-T22 | Search, filter and sort |
| T23-T26 | Wishlist |
| T27-T31 | Direct exchange requests and meeting details |
| T32-T33 | Completion confirmation and problem reports |
| T34-T35 | Ratings and reviews |
| T36-T37 | Messages |
| T38-T39 | Saving data after reload and handling corrupted data |

Each test uses its own in-memory storage, so tests never touch real browser data.
