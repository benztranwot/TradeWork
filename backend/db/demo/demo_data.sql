INSERT INTO users (id, email, password_hash, role, display_name, is_demo) VALUES
    ('019b0000-0000-7000-8000-000000000001', 'demo.client@example.com', @PasswordHash, 'Client', 'Dana Miller', true),
    ('019b0000-0000-7000-8000-000000000002', 'demo.pro@example.com',    @PasswordHash, 'Pro',    'Chris Walker', true),
    ('019b0000-0000-7000-8000-000000000003', 'demo.pro2@example.com',   @PasswordHash, 'Pro',    'Alex Rivera', true),
    ('019b0000-0000-7000-8000-000000000004', 'demo.pro3@example.com',   @PasswordHash, 'Pro',    'Sam Patel', true)
ON CONFLICT (id) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_demo = true;

INSERT INTO jobs (id, client_id, trade_id, title, description, budget_min, budget_max, zip, status, created_at) VALUES
    ('019b0000-0000-7000-8000-000000000101', '019b0000-0000-7000-8000-000000000001', 3, 'Replace a leaking kitchen faucet',
     'The kitchen faucet drips constantly and the handle is loose. I already bought a new faucet and need someone to fit it.',
     120, 250, '02134', 'Open', now() - interval '2 hours'),
    ('019b0000-0000-7000-8000-000000000102', '019b0000-0000-7000-8000-000000000001', 6, 'Repaint a two-bedroom apartment',
     'My tenant moved out and the walls need a fresh coat before the next one arrives. About 850 square feet, ceilings not included.',
     900, 1600, '02139', 'Open', now() - interval '1 day'),
    ('019b0000-0000-7000-8000-000000000103', '019b0000-0000-7000-8000-000000000001', 2, 'Install four ceiling lights',
     'Four recessed lights in the living room, on one dimmer switch. There is attic access above the room.',
     400, 800, '02144', 'Open', now() - interval '2 days'),
    ('019b0000-0000-7000-8000-000000000104', '019b0000-0000-7000-8000-000000000001', 5, 'Clear an overgrown back yard',
     'Remove weeds and two small shrubs, then lay new mulch. The yard is roughly 30 by 20 feet with side gate access.',
     300, 600, '02476', 'Open', now() - interval '3 days'),
    ('019b0000-0000-7000-8000-000000000105', '019b0000-0000-7000-8000-000000000001', 4, 'Service a gas furnace before winter',
     'Yearly check and filter change for a 10-year-old gas furnace in the basement of a rental house.',
     100, 220, '02155', 'Awarded', now() - interval '9 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO bids (id, job_id, pro_id, amount, estimated_days, message, status, created_at) VALUES
    ('019b0000-0000-7000-8000-000000000201', '019b0000-0000-7000-8000-000000000101', '019b0000-0000-7000-8000-000000000003',
     160, 1, 'I can fit it tomorrow morning. The price includes new supply lines.', 'Pending', now() - interval '90 minutes'),
    ('019b0000-0000-7000-8000-000000000202', '019b0000-0000-7000-8000-000000000102', '019b0000-0000-7000-8000-000000000002',
     1350, 4, 'Two coats throughout, paint included. I can start on Monday.', 'Pending', now() - interval '20 hours'),
    ('019b0000-0000-7000-8000-000000000203', '019b0000-0000-7000-8000-000000000102', '019b0000-0000-7000-8000-000000000003',
     1100, 5, 'Labor only, you choose and supply the paint.', 'Pending', now() - interval '18 hours'),
    ('019b0000-0000-7000-8000-000000000204', '019b0000-0000-7000-8000-000000000102', '019b0000-0000-7000-8000-000000000004',
     1500, 3, 'Includes filling holes, sanding and premium washable paint.', 'Pending', now() - interval '12 hours'),
    ('019b0000-0000-7000-8000-000000000205', '019b0000-0000-7000-8000-000000000105', '019b0000-0000-7000-8000-000000000002',
     180, 1, 'Full inspection with a written report and a new filter.', 'Accepted', now() - interval '8 days'),
    ('019b0000-0000-7000-8000-000000000206', '019b0000-0000-7000-8000-000000000105', '019b0000-0000-7000-8000-000000000004',
     210, 1, 'Available any weekday after 3 pm.', 'Declined', now() - interval '8 days')
ON CONFLICT DO NOTHING;
