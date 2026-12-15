CREATE TABLE trades (
    id   smallint PRIMARY KEY,
    name text     NOT NULL UNIQUE,
    slug text     NOT NULL UNIQUE
);

INSERT INTO trades (id, name, slug) VALUES
    (1, 'General Contractor', 'general-contractor'),
    (2, 'Electrician',        'electrician'),
    (3, 'Plumber',            'plumber'),
    (4, 'HVAC Technician',    'hvac'),
    (5, 'Landscaper',         'landscaper'),
    (6, 'Painter',            'painter'),
    (7, 'Roofer',             'roofer'),
    (8, 'Carpenter',          'carpenter'),
    (9, 'Handyman',           'handyman');