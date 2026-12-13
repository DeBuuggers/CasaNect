# Guest contacts, bookings, and receipts

The guest-contact editor and printable receipt layout are reserved for the frontend design. The existing session and CSRF checks apply.

`POST backend/api/guests.php` with `action=update_contact`, `guest_id`, `first_name`, `last_name`, `phone`, optional `email`, and `csrf` updates a guest's contact details. Staff, managers, owners, and super admins may use it. First and last names are required and limited to 100 characters; phone must contain exactly 11 digits. Email is optional for a walk-in guest and required for a registered guest. An archived guest cannot be edited. A registered guest's login and guest profile are updated together; flags and passwords are preserved.

`GET backend/api/bookings.php?action=mine` returns the signed-in guest's reservations, each with the database-provided `status_group` for grouping. Use the returned value rather than deriving a group from the displayed payment text.

`GET backend/api/bookings.php?action=receipt&reservation_id=...` returns receipt data for an authorized reservation. The database enforces access and whether a receipt is available. The frontend can use this response to build a print layout and print button once its design is ready.

Notifications are refreshed every 30 seconds while the page is visible. Opening a notification marks it read and opens its linked booking or payment when one exists.
