-- SQL
SELECT key, name, size
FROM objects
WHERE content_type LIKE 'image/%'
ORDER BY size DESC
LIMIT 10;
