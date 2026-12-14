ALTER TABLE employees ADD COLUMN joined_on TEXT CHECK(joined_on IS NULL OR (length(joined_on)=10 AND date(joined_on)=joined_on));
