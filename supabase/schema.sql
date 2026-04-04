INSERT INTO geese (id, name, rarity, theme, image_url) VALUES
('11111111-1111-1111-1111-111111111111', 'The Barista Goose', 'Rare', 'Coffee', 'https://api.dicebear.com/7.x/bottts/svg?seed=barista'),
('22222222-2222-2222-2222-222222222222', 'The Tech Bro Goose', 'Common', 'Startup', 'https://api.dicebear.com/7.x/bottts/svg?seed=tech'),
('33333333-3333-3333-3333-333333333333', 'The Taco Goose', 'Epic', 'Food', 'https://api.dicebear.com/7.x/bottts/svg?seed=taco'),
('44444444-4444-4444-4444-444444444444', 'The Campus Goose', 'Common', 'University', 'https://api.dicebear.com/7.x/bottts/svg?seed=campus'),
('55555555-5555-5555-5555-555555555555', 'The Golden Goose', 'Legendary', 'Mystery', 'https://api.dicebear.com/7.x/bottts/svg?seed=gold');

INSERT INTO places (name, lat, lng, place_type, business_sponsored, goose_id) VALUES
('Mozarts Coffee Roasters', 30.2976, -97.7850, 'cafe', true, '11111111-1111-1111-1111-111111111111'),
('Capital Factory', 30.2682, -97.7405, 'business', true, '22222222-2222-2222-2222-222222222222'),
('Torchys Tacos South Congress', 30.2435, -97.7523, 'restaurant', true, '33333333-3333-3333-3333-333333333333'),
('UT Austin Tower', 30.2862, -97.7394, 'landmark', false, '44444444-4444-4444-4444-444444444444'),
('Texas State Capitol', 30.2747, -97.7404, 'landmark', false, '55555555-5555-5555-5555-555555555555');