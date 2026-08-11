-- Sample data matching the frontend's mock restaurants, for when the API is wired up.
-- Images use LoremFlickr keyword search so they show real, relevant food photos.

INSERT INTO restaurants (name, cuisine, rating, price_range, delivery_time_minutes, address, image_url, description) VALUES
('Bella Napoli', ARRAY['Italian', 'Pizza'], 4.6, 2, 30, '12 Vine Street, Downtown', 'https://loremflickr.com/600/360/pizza?lock=101', 'Wood-fired Neapolitan pizza and handmade pasta in a cozy trattoria setting.'),
('Spice Route', ARRAY['Indian', 'Curry'], 4.4, 2, 40, '88 Curry Lane, Midtown', 'https://loremflickr.com/600/360/indian-curry?lock=102', 'Authentic North & South Indian dishes made with freshly ground spices.'),
('Golden Dragon', ARRAY['Chinese', 'Asian'], 4.2, 2, 35, '45 Canton Ave, Chinatown', 'https://loremflickr.com/600/360/chinese-food?lock=103', 'Cantonese classics and Sichuan favorites, wok-fired to order.'),
('El Sombrero', ARRAY['Mexican'], 4.5, 1, 25, '9 Fiesta Blvd, Southside', 'https://loremflickr.com/600/360/tacos?lock=104', 'Street-style tacos, burritos, and fresh guacamole made tableside.'),
('Sakura Sushi', ARRAY['Japanese', 'Sushi'], 4.8, 3, 45, '200 Cherry Blossom Rd, Uptown', 'https://loremflickr.com/600/360/sushi?lock=105', 'Premium sushi and sashimi crafted by an award-winning chef.'),
('The Green Fork', ARRAY['Vegan', 'Healthy'], 4.3, 2, 20, '77 Kale St, Westside', 'https://loremflickr.com/600/360/healthy-salad?lock=106', '100% plant-based bowls, salads, and smoothies made from local produce.'),
('Burger Barn', ARRAY['American', 'Burgers'], 4.1, 1, 25, '5 Main St, Downtown', 'https://loremflickr.com/600/360/cheeseburger?lock=107', 'Classic smash burgers, crinkle fries, and hand-spun milkshakes.'),
('Aegean Table', ARRAY['Greek', 'Mediterranean'], 4.7, 2, 35, '31 Olive Grove Ave, Eastside', 'https://loremflickr.com/600/360/greek-food?lock=108', 'Fresh Mediterranean plates featuring olive oil, herbs, and grilled meats.');

INSERT INTO menu_items (restaurant_id, name, description, price, category, is_veg, image_url) VALUES
(1, 'Margherita Pizza', 'San Marzano tomato, fior di latte, basil', 13.50, 'Pizza', true, 'https://loremflickr.com/200/200/margherita-pizza?lock=201'),
(1, 'Diavola Pizza', 'Spicy salami, mozzarella, chili oil', 15.00, 'Pizza', false, 'https://loremflickr.com/200/200/pepperoni-pizza?lock=202'),
(1, 'Fettuccine Alfredo', 'Fresh pasta, parmesan cream sauce', 14.00, 'Pasta', true, 'https://loremflickr.com/200/200/fettuccine-alfredo?lock=203'),
(1, 'Spaghetti Bolognese', 'Slow-cooked beef ragu', 15.50, 'Pasta', false, 'https://loremflickr.com/200/200/spaghetti-bolognese?lock=204'),
(1, 'Tiramisu', 'Espresso-soaked ladyfingers, mascarpone', 7.00, 'Dessert', true, 'https://loremflickr.com/200/200/tiramisu?lock=205'),

(2, 'Butter Chicken', 'Creamy tomato curry with tandoori chicken', 16.00, 'Curry', false, 'https://loremflickr.com/200/200/butter-chicken?lock=206'),
(2, 'Paneer Tikka Masala', 'Grilled paneer in spiced curry', 14.50, 'Curry', true, 'https://loremflickr.com/200/200/paneer-tikka?lock=207'),
(2, 'Chana Masala', 'Chickpeas simmered in tomato-onion masala', 12.00, 'Curry', true, 'https://loremflickr.com/200/200/chana-masala?lock=208'),
(2, 'Garlic Naan', 'Tandoor-baked flatbread with garlic butter', 3.50, 'Bread', true, 'https://loremflickr.com/200/200/naan-bread?lock=209'),
(2, 'Vegetable Samosa (2 pc)', 'Crispy pastry, spiced potato filling', 5.50, 'Starter', true, 'https://loremflickr.com/200/200/samosa?lock=210'),

(3, 'Kung Pao Chicken', 'Peanuts, chili, Sichuan peppercorn', 14.00, 'Wok', false, 'https://loremflickr.com/200/200/kung-pao-chicken?lock=211'),
(3, 'Vegetable Fried Rice', 'Wok-tossed rice, egg, mixed vegetables', 11.00, 'Rice', true, 'https://loremflickr.com/200/200/fried-rice?lock=212'),
(3, 'Spring Rolls (4 pc)', 'Crispy vegetable rolls, sweet chili dip', 6.00, 'Starter', true, 'https://loremflickr.com/200/200/spring-rolls?lock=213'),
(3, 'Sweet & Sour Pork', 'Battered pork, pineapple, bell pepper', 15.00, 'Wok', false, 'https://loremflickr.com/200/200/sweet-and-sour-pork?lock=214'),
(3, 'Hot & Sour Soup', 'Tofu, mushroom, bamboo shoot', 5.50, 'Soup', true, 'https://loremflickr.com/200/200/hot-and-sour-soup?lock=215'),

(4, 'Carne Asada Tacos (3)', 'Grilled steak, onion, cilantro, lime', 10.50, 'Tacos', false, 'https://loremflickr.com/200/200/carne-asada-tacos?lock=216'),
(4, 'Veggie Burrito', 'Black beans, rice, peppers, guac', 9.50, 'Burrito', true, 'https://loremflickr.com/200/200/burrito?lock=217'),
(4, 'Chicken Quesadilla', 'Melted cheese, grilled chicken, salsa', 9.00, 'Quesadilla', false, 'https://loremflickr.com/200/200/quesadilla?lock=218'),
(4, 'Guacamole & Chips', 'Fresh avocado, lime, tortilla chips', 6.50, 'Starter', true, 'https://loremflickr.com/200/200/guacamole?lock=219'),
(4, 'Churros', 'Cinnamon sugar, chocolate dip', 5.00, 'Dessert', true, 'https://loremflickr.com/200/200/churros?lock=220'),

(5, 'Salmon Nigiri (4 pc)', 'Fresh Atlantic salmon over seasoned rice', 12.00, 'Nigiri', false, 'https://loremflickr.com/200/200/salmon-nigiri?lock=221'),
(5, 'California Roll', 'Crab, avocado, cucumber', 9.00, 'Roll', false, 'https://loremflickr.com/200/200/california-roll?lock=222'),
(5, 'Vegetable Roll', 'Cucumber, avocado, pickled radish', 7.50, 'Roll', true, 'https://loremflickr.com/200/200/sushi-roll?lock=223'),
(5, 'Miso Soup', 'Tofu, seaweed, scallion', 4.00, 'Soup', true, 'https://loremflickr.com/200/200/miso-soup?lock=224'),
(5, 'Chicken Katsu Bento', 'Crispy chicken cutlet, rice, salad', 16.50, 'Bento', false, 'https://loremflickr.com/200/200/chicken-katsu?lock=225'),

(6, 'Buddha Bowl', 'Quinoa, roasted veg, tahini dressing', 12.50, 'Bowl', true, 'https://loremflickr.com/200/200/buddha-bowl?lock=226'),
(6, 'Avocado Toast', 'Sourdough, smashed avocado, chili flakes', 9.00, 'Toast', true, 'https://loremflickr.com/200/200/avocado-toast?lock=227'),
(6, 'Green Goddess Smoothie', 'Spinach, mango, banana, oat milk', 6.50, 'Drink', true, 'https://loremflickr.com/200/200/green-smoothie?lock=228'),
(6, 'Falafel Wrap', 'Crispy falafel, hummus, pickled veg', 10.00, 'Wrap', true, 'https://loremflickr.com/200/200/falafel-wrap?lock=229'),
(6, 'Vegan Brownie', 'Rich cocoa, walnuts', 4.50, 'Dessert', true, 'https://loremflickr.com/200/200/brownie?lock=230'),

(7, 'Classic Cheeseburger', 'Beef patty, cheddar, lettuce, special sauce', 9.50, 'Burger', false, 'https://loremflickr.com/200/200/cheeseburger?lock=231'),
(7, 'Bacon BBQ Burger', 'Beef patty, bacon, BBQ sauce, onion rings', 11.50, 'Burger', false, 'https://loremflickr.com/200/200/bacon-burger?lock=232'),
(7, 'Veggie Burger', 'Black bean patty, avocado, chipotle mayo', 9.00, 'Burger', true, 'https://loremflickr.com/200/200/veggie-burger?lock=233'),
(7, 'Crinkle Fries', 'Crispy golden fries, sea salt', 4.00, 'Side', true, 'https://loremflickr.com/200/200/french-fries?lock=234'),
(7, 'Chocolate Milkshake', 'Hand-spun with real cocoa', 5.50, 'Drink', true, 'https://loremflickr.com/200/200/milkshake?lock=235'),

(8, 'Chicken Souvlaki Plate', 'Grilled chicken skewers, rice, tzatziki', 14.00, 'Plate', false, 'https://loremflickr.com/200/200/souvlaki?lock=236'),
(8, 'Greek Salad', 'Feta, olives, cucumber, tomato, oregano', 9.50, 'Salad', true, 'https://loremflickr.com/200/200/greek-salad?lock=237'),
(8, 'Falafel Pita', 'Crispy falafel, hummus, pickled veg', 8.50, 'Pita', true, 'https://loremflickr.com/200/200/pita-bread?lock=238'),
(8, 'Spanakopita', 'Spinach and feta in crispy phyllo', 6.00, 'Starter', true, 'https://loremflickr.com/200/200/spanakopita?lock=239'),
(8, 'Baklava', 'Honey-soaked phyllo, walnuts', 5.00, 'Dessert', true, 'https://loremflickr.com/200/200/baklava?lock=240');
