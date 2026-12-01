# Movie API

Express 5 REST API for movies (ES Modules), backed by PostgreSQL (`pg`) with Joi request validation.

## Database setup

1. Create the database and tables (adjust user/host/port as needed):

   ```sh
   createdb backend_course
   psql -d backend_course -f database.sql
   ```

   `database.sql` drops and recreates the `movies` table and seeds it with three rows.
   Example CRUD statements are in `sql-crud-examples.sql`.

2. Copy `.env.example` to `.env` and fill in your own credentials:

   ```sh
   cp .env.example .env
   ```

   ```env
   PORT=3001
   PGHOST=localhost
   PGPORT=5432
   PGDATABASE=backend_course
   PGUSER=postgres
   PGPASSWORD=your_password_here
   ```

## Run

```sh
npm install
node app.js
```

The API listens on `PORT` (default 3001) and exposes:

- `GET /health/database` — checks the Postgres connection
- `GET /movies` — optional `?director=`, `?year=`, `?sortBy=id|year|title`
- `GET /movies/:id`
- `POST /movies` — body `{ title, director, year }`
- `PUT /movies/:id` — full replacement
- `PATCH /movies/:id` — partial update of `title`, `director`, `year`
- `DELETE /movies/:id`

Example requests for VS Code REST Client are in `requests.http`.

## Architecture

```
Client -> Router (routes/movies.js)
       -> validateMovieId        (middleware: :id must be a positive integer -> res.locals.movieId)
       -> validateMovie(Joi)     (middleware: body checked against movieCreateSchema / movieUpdateSchema)
       -> Controller             (controllers/movieController.js: reads req/res, sets status + JSON)
       -> Model                  (models/movieModel.js: all SQL, parameterized, returns plain data)
       -> PostgreSQL             (config/db.js: shared pg Pool)
```

`notFoundHandler` (404 for unknown routes) and `errorHandler` (400 for malformed JSON, 500 otherwise) are registered last in `app.js`. Joi schemas live in `validation/movieValidation.js`; the `year` upper bound is computed at validation time.

## Neon (serverless Postgres) variant

To use Neon instead of local Postgres, change `db.js` to use a connection string:

```js
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
```

Then set `DATABASE_URL` in `.env` instead of the `PG*` variables. This variant is not enabled by default.
