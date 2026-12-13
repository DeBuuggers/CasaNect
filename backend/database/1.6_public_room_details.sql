BEGIN;

WITH ui_details(type_name, extra_description) AS (
    VALUES
        ('Standard Room', 'A cozy room with one queen-size bed for a comfortable stay.'),
        ('Standard Deluxe', 'A comfortable room with two queen-size beds, ideal for staying together.'),
        ('Garden Suite', 'A suite with one queen-size bed and separate living, dining, and kitchen areas.')
)
UPDATE casanect.room_types t
SET description = concat_ws(' ', NULLIF(btrim(t.description), ''), d.extra_description)
FROM ui_details d
WHERE t.type_name = d.type_name
  AND position(lower(d.extra_description) IN lower(COALESCE(t.description, ''))) = 0;

WITH normalized AS (
    SELECT t.room_type_id,
           ARRAY(
               SELECT entry FROM (
                   SELECT entry, min(position) AS first_position
                   FROM (
                       SELECT CASE
                                  WHEN lower(btrim(amenity)) IN ('private comfort room', 'shared comfort room', 'shared male & female comfort rooms')
                                  THEN 'Shared Male & Female Comfort Rooms'
                                  ELSE amenity
                              END AS entry, position
                       FROM unnest(t.amenities) WITH ORDINALITY AS source(amenity, position)
                   ) entries
                   GROUP BY entry
               ) distinct_entries
               ORDER BY first_position
           ) AS amenities
    FROM casanect.room_types t
), completed AS (
    SELECT room_type_id,
           CASE WHEN 'Shared Male & Female Comfort Rooms' = ANY(amenities) THEN amenities
                ELSE array_append(amenities, 'Shared Male & Female Comfort Rooms') END AS amenities
    FROM normalized
)
UPDATE casanect.room_types t SET amenities = c.amenities
FROM completed c
WHERE t.room_type_id = c.room_type_id AND t.amenities IS DISTINCT FROM c.amenities;

WITH ui_amenities(detail, position) AS (
    VALUES
        ('LED TV with Cable Channels', 1),
        ('Toiletries (Shower Gel, Shampoo with Conditioner, Liquid Soap, Tissue, Bath Towels)', 2),
        ('Digital Safety Box', 3)
)
UPDATE casanect.room_types t
SET amenities = t.amenities || ARRAY(
    SELECT d.detail FROM ui_amenities d
    WHERE NOT EXISTS (SELECT 1 FROM unnest(t.amenities) existing WHERE lower(existing) = lower(d.detail))
    ORDER BY d.position
)
WHERE t.type_name IN ('Standard Room', 'Standard Deluxe', 'Garden Suite')
  AND EXISTS (
      SELECT 1 FROM ui_amenities d
      WHERE NOT EXISTS (SELECT 1 FROM unnest(t.amenities) existing WHERE lower(existing) = lower(d.detail))
  );

COMMIT;
