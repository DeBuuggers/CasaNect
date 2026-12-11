# CasaNect

Casa Eskenita customer website and future administration portal. The existing pages are static previews and do not connect to a database or process reservations, authentication, or payments.

## Local setup

1. Place the project in your local web server document root, such as XAMPP `htdocs/CasaNect`.
2. Start Apache with PHP enabled.
3. Open `http://localhost/CasaNect/`.

The customer pages are in `frontend/pages/client`, the admin login is in `frontend/pages/admin`, and shared interface components are in `frontend/includes` and `frontend/modals`. Styles, scripts, images, and fonts are in `frontend/assets`. The `backend`, `config`, and `database` folders are reserved for future implementation. Bootstrap is loaded from a CDN.
