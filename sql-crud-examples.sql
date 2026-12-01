-- Example SQL statements for the movies table.
-- Run these against the database created by database.sql.

-- Select all movies
SELECT id, title, director, release_year AS year
FROM movies
ORDER BY id;

-- Select a movie by id
SELECT id, title, director, release_year AS year
FROM movies
WHERE id = 1;

-- Insert a movie (RETURNING * gives back the created row)
INSERT INTO movies (title, director, release_year)
VALUES ('Arrival', 'Denis Villeneuve', 2016)
RETURNING *;

-- Update a movie (RETURNING * gives back the updated row)
UPDATE movies
SET title = 'Arrival', director = 'Denis Villeneuve', release_year = 2016
WHERE id = 4
RETURNING *;

-- Delete a movie (RETURNING * gives back the deleted row)
DELETE FROM movies
WHERE id = 4
RETURNING *;
