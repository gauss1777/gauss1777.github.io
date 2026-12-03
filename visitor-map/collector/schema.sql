CREATE TABLE page_totals (
  page TEXT NOT NULL CHECK (page IN ('home', 'poster')),
  country TEXT NOT NULL CHECK (length(country) = 2),
  views INTEGER NOT NULL CHECK (views >= 1),
  PRIMARY KEY (page, country)
);
