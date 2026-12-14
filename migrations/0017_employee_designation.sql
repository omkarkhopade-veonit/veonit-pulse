ALTER TABLE employees ADD COLUMN designation TEXT NOT NULL DEFAULT '' CHECK(length(designation)<=100);
