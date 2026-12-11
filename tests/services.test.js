/*
 * Unit tests for src/js/services.js (accounts, listings, wishlist, exchanges,
 * reviews, messages and saving). Run with:  node --test tests/
 * Each test name starts with its ID from the test table in the final report.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createStore, memoryStorage, STORAGE_KEY } = require('../src/js/services.js');

const DAY = 24 * 60 * 60 * 1000;
const FUTURE = new Date(Date.now() + 3 * DAY).toISOString().slice(0, 10);
const PAST = new Date(Date.now() - 3 * DAY).toISOString().slice(0, 10);

// A fresh store with a unique fake storage and a clock we can move forward.
function setup() {
  const storage = memoryStorage();
  let time = Date.now();
  const clock = () => time;
  const store = createStore(storage, clock, memoryStorage());
  return { store, storage, advance: (ms) => { time += ms; } };
}

// Two users, each with one book, signed in as Bob at the end.
function twoUsers() {
  const ctx = setup();
  const { store } = ctx;
  store.register({ name: 'Alice', email: 'alice@test.com', password: 'password123' });
  const aliceBook = store.createListing({ title: 'Dune', author: 'Frank Herbert', genre: 'Fiction', condition: 'Good' });
  store.signOut();
  store.register({ name: 'Bob', email: 'bob@test.com', password: 'password123' });
  const bobBook = store.createListing({ title: 'Sapiens', author: 'Yuval Noah Harari', genre: 'History', condition: 'New' });
  return Object.assign(ctx, { aliceBook, bobBook });
}

function request(store, aliceBook, bobBook) {
  return store.requestExchange({
    listingId: aliceBook.id, offeredListingId: bobBook.id,
    date: FUTURE, time: '13:00', place: 'AUBH library'
  });
}

function signInAs(store, email) {
  store.signOut();
  store.signIn(email, 'password123');
}

/* ---------- Accounts ---------- */

test('T01 register with valid details creates an account and signs in', () => {
  const { store } = setup();
  const user = store.register({ name: 'Sayed Ahmed', email: 'Sayed@Test.com ', password: 'password123' });
  assert.equal(user.name, 'Sayed Ahmed');
  assert.equal(store.currentUser().email, 'sayed@test.com');
});

test('T02 register with an empty name is rejected', () => {
  const { store } = setup();
  assert.throws(() => store.register({ name: '  ', email: 'a@test.com', password: 'password123' }), /enter your name/);
});

test('T03 register with an invalid email is rejected', () => {
  const { store } = setup();
  assert.throws(() => store.register({ name: 'A', email: 'student@', password: 'password123' }), /valid email/);
});

test('T04 register with a password under 8 characters is rejected', () => {
  const { store } = setup();
  assert.throws(() => store.register({ name: 'A', email: 'a@test.com', password: 'short' }), /at least 8/);
});

test('T05 register with an email already in use is rejected', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.signOut();
  assert.throws(() => store.register({ name: 'B', email: 'A@test.com', password: 'password123' }), /already exists/);
});

test('T06 password is stored hashed, never as plain text', () => {
  const { store, storage } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  const saved = storage.getItem(STORAGE_KEY);
  assert.ok(!saved.includes('password123'));
});

test('T07 sign in with correct details works', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.signOut();
  assert.equal(store.signIn('a@test.com', 'password123').name, 'A');
});

test('T08 wrong password and unknown email give the same message', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.signOut();
  assert.throws(() => store.signIn('a@test.com', 'wrongpass1'), /Incorrect email or password/);
  assert.throws(() => store.signIn('nobody@test.com', 'password123'), /Incorrect email or password/);
});

test('T09 five wrong passwords lock the account for 15 minutes', () => {
  const { store, advance } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.signOut();
  for (let i = 0; i < 4; i++) assert.throws(() => store.signIn('a@test.com', 'wrong'), /Incorrect/);
  assert.throws(() => store.signIn('a@test.com', 'wrong'), /locked/);
  assert.throws(() => store.signIn('a@test.com', 'password123'), /locked/);
  advance(16 * 60 * 1000);
  assert.equal(store.signIn('a@test.com', 'password123').name, 'A');
});

test('T10 sign out ends the session', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.signOut();
  assert.equal(store.currentUser(), null);
  assert.throws(() => store.myListings(), /sign in/);
});

test('T11 update profile saves name, area and bio; empty name is rejected', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  const p = store.updateProfile({ name: 'Sayed', location: 'Manama', bio: 'Likes history' });
  assert.equal(p.location, 'Manama');
  assert.throws(() => store.updateProfile({ name: '' }), /cannot be empty/);
});

test('T12 profile photo must be JPG or PNG', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  assert.throws(() => store.setPhoto('data:image/gif;base64,AAAA'), /JPG or PNG/);
  assert.equal(store.setPhoto('data:image/png;base64,AAAA').photo, 'data:image/png;base64,AAAA');
});

test('T13 change password needs the current password and a new one of 8+ characters', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  assert.throws(() => store.changePassword('wrong', 'newpassword1'), /incorrect/);
  assert.throws(() => store.changePassword('password123', 'short'), /at least 8/);
  store.changePassword('password123', 'newpassword1');
  store.signOut();
  assert.equal(store.signIn('a@test.com', 'newpassword1').name, 'A');
});

test('T14 delete account removes the user, their books and cancels open swaps', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  assert.throws(() => store.deleteAccount('wrong'), /incorrect/);
  store.deleteAccount('password123');
  signInAs(store, 'alice@test.com');
  const mine = store.getMyExchanges().find((e) => e.id === x.id);
  assert.equal(mine.status, 'cancelled');
  assert.equal(store.browseListings().length, 0);
});

/* ---------- Book listings ---------- */

test('T15 list a book with all required fields', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  const b = store.createListing({ title: 'Dune', author: 'Frank Herbert', genre: 'Fiction', condition: 'Good', isbn: '978-0-441-17271-9' });
  assert.equal(b.status, 'available');
  assert.equal(store.myListings().length, 1);
});

test('T16 listing without title, author, genre or condition is rejected', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  const ok = { title: 'Dune', author: 'Frank Herbert', genre: 'Fiction', condition: 'Good' };
  assert.throws(() => store.createListing({ ...ok, title: '' }), /Title is required/);
  assert.throws(() => store.createListing({ ...ok, author: '' }), /Author is required/);
  assert.throws(() => store.createListing({ ...ok, genre: '' }), /genre/);
  assert.throws(() => store.createListing({ ...ok, condition: '' }), /condition/);
});

test('T17 ISBN must be 10 or 13 digits', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  assert.throws(() => store.createListing({ title: 'X', author: 'Y', genre: 'Other', condition: 'New', isbn: '12345' }), /10 or 13/);
});

test('T18 only the owner can delete a listing', () => {
  const { store, aliceBook } = twoUsers();
  assert.throws(() => store.deleteListing(aliceBook.id), /your own/);
  signInAs(store, 'alice@test.com');
  store.deleteListing(aliceBook.id);
  assert.equal(store.myListings().length, 0);
});

test('T19 a book in an accepted swap cannot be deleted', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  signInAs(store, 'alice@test.com');
  store.respondToExchange(x.id, true);
  assert.throws(() => store.deleteListing(aliceBook.id), /accepted swap/);
});

/* ---------- Search and filter ---------- */

test('T20 browse hides your own books and searches title, author and genre', () => {
  const { store } = twoUsers();
  assert.deepEqual(store.browseListings().map((l) => l.title), ['Dune']);
  assert.equal(store.browseListings({ query: 'herbert' }).length, 1);
  assert.equal(store.browseListings({ query: 'fiction' }).length, 1);
  assert.equal(store.browseListings({ query: 'no such book' }).length, 0);
});

test('T21 filter by genre and condition', () => {
  const { store } = twoUsers();
  assert.equal(store.browseListings({ genre: 'Fiction' }).length, 1);
  assert.equal(store.browseListings({ genre: 'History' }).length, 0);
  assert.equal(store.browseListings({ condition: 'Used' }).length, 0);
});

test('T22 sort by newest and by title', () => {
  const { store, advance } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.createListing({ title: 'Zebra', author: 'X', genre: 'Other', condition: 'New' });
  advance(1000);
  store.createListing({ title: 'Apple', author: 'X', genre: 'Other', condition: 'New' });
  store.signOut();
  assert.deepEqual(store.browseListings({ sort: 'newest' }).map((l) => l.title), ['Apple', 'Zebra']);
  assert.deepEqual(store.browseListings({ sort: 'title' }).map((l) => l.title), ['Apple', 'Zebra']);
});

/* ---------- Wishlist ---------- */

test('T23 add to wishlist; title is required', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.addToWishlist({ title: 'Dune', author: 'Frank Herbert', priority: 'high' });
  assert.equal(store.getWishlist().length, 1);
  assert.throws(() => store.addToWishlist({ title: '' }), /Title is required/);
});

test('T24 the same book cannot be added to the wishlist twice', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.addToWishlist({ title: 'Dune', author: 'Frank Herbert' });
  assert.throws(() => store.addToWishlist({ title: 'dune ', author: 'frank herbert' }), /already on your wishlist/);
});

test('T25 wishlist shows when someone lists a wanted book', () => {
  const { store } = twoUsers();
  store.addToWishlist({ title: 'Dune', author: 'Frank Herbert' });
  assert.ok(store.getWishlist()[0].availableListingId);
});

test('T26 change priority, mark as got and remove a wishlist item', () => {
  const { store } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  const low = store.addToWishlist({ title: 'B', priority: 'low' });
  store.addToWishlist({ title: 'A', priority: 'medium' });
  store.setWishPriority(low.id, 'high');
  assert.equal(store.getWishlist()[0].title, 'B');            // high priority first
  assert.throws(() => store.setWishPriority(low.id, 'urgent'), /Invalid priority/);
  store.toggleWishAcquired(low.id);
  assert.equal(store.getWishlist({ hideAcquired: true }).length, 1);
  store.removeFromWishlist(low.id);
  assert.equal(store.getWishlist().length, 1);
});

/* ---------- Direct exchange ---------- */

test('T27 request a swap with a future meeting', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  assert.equal(x.status, 'pending');
});

test('T28 swap request rules: own book, missing or past meeting, duplicate', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  assert.throws(() => store.requestExchange({ listingId: bobBook.id, offeredListingId: bobBook.id, date: FUTURE, time: '13:00', place: 'x' }), /your own book/);
  assert.throws(() => store.requestExchange({ listingId: aliceBook.id, offeredListingId: bobBook.id, date: '', time: '', place: '' }), /date, time and meeting place/);
  assert.throws(() => store.requestExchange({ listingId: aliceBook.id, offeredListingId: bobBook.id, date: PAST, time: '13:00', place: 'x' }), /in the future/);
  request(store, aliceBook, bobBook);
  assert.throws(() => request(store, aliceBook, bobBook), /already have a pending/);
});

test('T29 only the owner can accept; accepting reserves both books', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  assert.throws(() => store.respondToExchange(x.id, true), /Only the book owner/);
  signInAs(store, 'alice@test.com');
  assert.equal(store.respondToExchange(x.id, true).status, 'accepted');
  assert.equal(store.myListings()[0].status, 'reserved');
  assert.throws(() => store.respondToExchange(x.id, false), /already been answered/);
});

test('T30 declining or cancelling frees the books again', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  signInAs(store, 'alice@test.com');
  store.respondToExchange(x.id, true);
  store.cancelExchange(x.id);
  assert.equal(store.myListings()[0].status, 'available');
});

test('T31 change the meeting time and place', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  const y = store.updateMeeting(x.id, { date: FUTURE, time: '15:30', place: 'Seef Mall' });
  assert.equal(y.meeting.place, 'Seef Mall');
  assert.throws(() => store.updateMeeting(x.id, { date: FUTURE, time: '', place: '' }), /date, time and place/);
});

/* ---------- Completion confirmation ---------- */

test('T32 swap completes only when both users confirm handover and receipt', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  signInAs(store, 'alice@test.com');
  store.respondToExchange(x.id, true);
  store.toggleCompletion(x.id, 'handedOver');
  store.toggleCompletion(x.id, 'received');
  signInAs(store, 'bob@test.com');
  store.toggleCompletion(x.id, 'handedOver');
  assert.equal(store.getMyExchanges()[0].status, 'accepted');
  store.toggleCompletion(x.id, 'received');
  assert.equal(store.getMyExchanges()[0].status, 'completed');
  assert.equal(store.myListings()[0].status, 'swapped');
  // A problem reported after completion keeps both books swapped.
  assert.equal(store.reportProblem(x.id, 'Wrong book received').status, 'problem');
  assert.equal(store.myListings()[0].status, 'swapped');
});

test('T33 report a problem needs a reason', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  assert.throws(() => store.reportProblem(x.id, 'Wrong book received'), /accepted or completed/);
  signInAs(store, 'alice@test.com');
  store.respondToExchange(x.id, true);
  assert.throws(() => store.reportProblem(x.id, ''), /choose a reason/);
  assert.equal(store.reportProblem(x.id, 'Wrong book received', 'Different edition').status, 'problem');
  // B11: both books are free again after a problem on an accepted swap.
  assert.ok(store.myListings().every((l) => l.status === 'available'));
});

/* ---------- Feedback and rating ---------- */

function completedSwap() {
  const ctx = twoUsers();
  const { store } = ctx;
  const x = request(store, ctx.aliceBook, ctx.bobBook);
  signInAs(store, 'alice@test.com');
  store.respondToExchange(x.id, true);
  store.toggleCompletion(x.id, 'handedOver');
  store.toggleCompletion(x.id, 'received');
  signInAs(store, 'bob@test.com');
  store.toggleCompletion(x.id, 'handedOver');
  store.toggleCompletion(x.id, 'received');
  return Object.assign(ctx, { x });
}

test('T34 rate a completed swap 1 to 5 stars, once', () => {
  const { store, x } = completedSwap();
  assert.throws(() => store.addReview(x.id, 6, ''), /1 to 5/);
  store.addReview(x.id, 5, 'Great swap');
  assert.throws(() => store.addReview(x.id, 4, ''), /already reviewed/);
  const alice = store.getMyExchanges()[0].other;
  assert.equal(alice.rating, 5);
});

test('T35 a swap that is not completed cannot be rated', () => {
  const { store, aliceBook, bobBook } = twoUsers();
  const x = request(store, aliceBook, bobBook);
  assert.throws(() => store.addReview(x.id, 5, ''), /after it is completed/);
});

/* ---------- Messages ---------- */

test('T36 send a message; empty, too long or to yourself is rejected', () => {
  const { store, aliceBook } = twoUsers();
  const aliceId = aliceBook.ownerId;
  store.sendMessage(aliceId, 'Hi, is Dune still available?', aliceBook.id);
  assert.throws(() => store.sendMessage(aliceId, '   '), /Type a message/);
  assert.throws(() => store.sendMessage(aliceId, 'x'.repeat(1001)), /up to 1000/);
  assert.throws(() => store.sendMessage(store.currentUser().id, 'hi'), /yourself/);
});

test('T37 unread count drops after the thread is opened', () => {
  const { store, aliceBook } = twoUsers();
  const bobId = store.currentUser().id;
  store.sendMessage(aliceBook.ownerId, 'Hello');
  signInAs(store, 'alice@test.com');
  assert.equal(store.unreadMessageCount(), 1);
  store.openThread(bobId);
  assert.equal(store.unreadMessageCount(), 0);
});

/* ---------- Saving ---------- */

test('T38 data is still there after a reload (new store, same storage)', () => {
  const { store, storage } = setup();
  store.register({ name: 'A', email: 'a@test.com', password: 'password123' });
  store.createListing({ title: 'Dune', author: 'Frank Herbert', genre: 'Fiction', condition: 'Good' });
  // New store on the same storage = closing and reopening the browser.
  // "Remember me" is on by default, so the user is still signed in.
  const reopened = createStore(storage, undefined, memoryStorage());
  assert.equal(reopened.currentUser().name, 'A');
  assert.equal(reopened.myListings().length, 1);
});

test('T39 corrupted saved data does not crash the site', () => {
  const storage = memoryStorage();
  storage.setItem(STORAGE_KEY, '{not valid json');
  const store = createStore(storage, undefined, memoryStorage());
  assert.deepEqual(store.browseListings(), []);
});
