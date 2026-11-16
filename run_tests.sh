#!/usr/bin/env bash
# Runs every Week 2 request in order and logs real output.
BASE="http://localhost:3000"
LOG="test_output.txt"
: > "$LOG"

req() {
  local title="$1"; shift
  echo "===== $title =====" >> "$LOG"
  echo "\$ $*" >> "$LOG"
  curl -s -w "\nHTTP %{http_code}\n" "$@" >> "$LOG" 2>&1
  echo "" >> "$LOG"
}

req "Get all movies" "$BASE/movies"
req "Get one movie" "$BASE/movies/1"
req "Get a missing movie" "$BASE/movies/999"
req "Create a valid movie" -X POST "$BASE/movies" -H "Content-Type: application/json" \
  -d '{"title":"Arrival","year":2016,"genre":"Sci-Fi"}'
req "Create an invalid movie" -X POST "$BASE/movies" -H "Content-Type: application/json" \
  -d '{"title":"","year":"not a number"}'
req "Get all movies after create" "$BASE/movies"
req "PUT replace movie 1" -X PUT "$BASE/movies/1" -H "Content-Type: application/json" \
  -d '{"title":"Inception","year":2010,"genre":"Sci-Fi"}'
req "Invalid incomplete PUT" -X PUT "$BASE/movies/1" -H "Content-Type: application/json" \
  -d '{"title":"The Matrix"}'
req "PATCH movie 1" -X PATCH "$BASE/movies/1" -H "Content-Type: application/json" \
  -d '{"year":2000}'
req "PATCH with invalid value" -X PATCH "$BASE/movies/1" -H "Content-Type: application/json" \
  -d '{"year":"not a number"}'
req "PATCH on missing movie" -X PATCH "$BASE/movies/999" -H "Content-Type: application/json" \
  -d '{"year":2001}'
req "Filter by genre" "$BASE/movies?genre=Thriller"
req "Filter by minYear" "$BASE/movies?minYear=2010"
req "Filter by genre and minYear" "$BASE/movies?genre=Sci-Fi&minYear=2000"
req "Filter with no matches" "$BASE/movies?genre=Western"
req "Filter + sort by year" "$BASE/movies?genre=Sci-Fi&minYear=2000&sort=year"
req "Sort by title" "$BASE/movies?sort=title"
req "Invalid minYear" "$BASE/movies?minYear=invalid"
req "Invalid sort" "$BASE/movies?sort=banana"
req "GET /movies after sorted requests (original order kept)" "$BASE/movies"
req "Delete movie 1" -X DELETE "$BASE/movies/1"
req "Delete the same movie again" -X DELETE "$BASE/movies/1"
req "Unknown route" "$BASE/does-not-exist"

echo "DONE" >> "$LOG"
