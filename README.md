# SwapCycle

## Project Description
SwapCycle is a platform for two-way and three-way exchanges
of physical books. Readers can list books, create wish lists,
search for available books, and arrange exchanges.

## Course
SWEN 360 — Software Design and Engineering
Fall 2026

## Team Members
- Scrum Master: Sayed Ali
- Development Team: Amir Gerashi, Kareem Jawabreh, Sayed Ahmed, Sayed Mohammed, Yousef Sarmini

## Main Features
- Accounts: Creating and managing user accounts, logging in and out, editing profile information, and viewing other users' profiles.
- Physical Book Listings: Listing physical books by Title, Author & Contributors, Genre, and Availability.
- Wishlists: adding books To wishlist, searching and filtering the wishlist and viewing the wishlist.
- Feedback/User-Rating: Rating system, comments system, report feature.
- Search & Filter: Searching books by title, author, and genre, filtering books by genre, condition, and availability, and sorting search results by newest listings or popularity.
- In-App Communication & Meeting Arrangement: Scheduling meetups with other users, sending and receiving messages, viewing conversation history, and receiving notifications about meetup confirmations, rescheduling, or cancellations.
- Direct Exchanges: Requesting book exchanges, proposing meetup dates, times, and locations, and reviewing, accepting, or rejecting exchange offers.
- Completion Confirmation: Marking exchanges as completed, confirming book receipts, tracking exchange statuses, and reporting problems with exchanges.

## How to Run
SwapCycle is a website that runs in the browser with no server or install step.

1. Download or clone the repository: `git clone https://github.com/sahmedbaqer-ctrl/SwapCycle.git`
2. Open `src/index.html` in Chrome, Edge, Firefox or Safari.
3. Create an account, or click **Load demo accounts** on the sign-in page and sign in as
   `layla@example.com` or `omar@example.com` (password `password123`).

All data is saved in the browser (localStorage), so it stays after a refresh or closing the browser.

## Running the Tests
Needs Node.js 18 or newer: `npm test` (39 unit tests, see [tests/README.md](tests/README.md)).

## Repository Structure
- docs/requirements/: User stories and requirements
- docs/design/: Architecture and wireframes
- docs/meetings/: Agile meeting records
- docs/kanban/: Board screenshots
- docs/sprint1/: Sprint 1 burndown, velocity and impediment log
- docs/screenshots/: Screenshots of the final website
- src/index.html: The page that loads the app
- src/css/styles.css: All styling
- src/js/services.js: Rules and data (accounts, listings, wishlist, exchanges, reviews, messages, saving)
- src/js/app.js: Pages, navigation and forms
- tests/: Unit tests

## Sprint 1 Goal
Establish the project repository, document initial requirements,
prepare the initial design, and record our Agile workflow.

## Working on this project
See [CONTRIBUTING.md](CONTRIBUTING.md) for the branch and pull-request workflow, commit message style and the team's Definition of Done.

## Links
- Jira board: https://swapcycle.atlassian.net (project SCRUM)
- Requirements: [docs/requirements](docs/requirements)
- Design: [docs/design](docs/design)
- Meeting records: [docs/meetings](docs/meetings)
- Kanban snapshots: [docs/kanban](docs/kanban)
- Sprint 1 report: [docs/sprint1](docs/sprint1)
