-- Category names in title case, as the API now saves them: each word starts
-- with a capital, the rest as typed ("lace wigs" becomes "Lace Wigs",
-- "HD lace" stays "HD Lace"). Slugs are lower case already and do not change.
UPDATE "Category"
SET "name" = (
    SELECT string_agg(upper(left(word, 1)) || substring(word FROM 2), ' ' ORDER BY position)
    FROM unnest(regexp_split_to_array(trim("name"), '\s+')) WITH ORDINALITY AS words(word, position)
);
