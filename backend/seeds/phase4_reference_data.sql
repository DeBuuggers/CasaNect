

BEGIN;
SET LOCAL search_path = casanect, pg_temp;

INSERT INTO roles (role_name, description) VALUES
 ('guest', 'Guest account'), ('staff', 'Front desk staff'),
 ('manager', 'Hotel manager'), ('owner', 'Hotel owner'),
 ('super_admin', 'System administrator')
ON CONFLICT (role_name) DO NOTHING;



DO $$
DECLARE
    v_email text := nullif(btrim(current_setting('casanect.seed_admin_email', true)), '');
    v_phone text := nullif(btrim(current_setting('casanect.seed_admin_phone', true)), '');
    v_password text := nullif(current_setting('casanect.seed_admin_password', true), '');
    v_name text := nullif(btrim(current_setting('casanect.seed_admin_name', true)), '');
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users u JOIN roles r USING(role_id) WHERE r.role_name='super_admin' AND u.is_active) THEN
        IF v_name IS NULL OR v_email IS NULL OR v_phone IS NULL OR v_password IS NULL THEN
            RAISE EXCEPTION 'Set casanect.seed_admin_name, seed_admin_email, seed_admin_phone and seed_admin_password before initial bootstrap';
        END IF;
        IF length(v_password) < 8 OR v_phone !~ '^09[0-9]{9}$' OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
            RAISE EXCEPTION 'Provide a valid admin email, 11-digit mobile number, and password of at least 8 characters';
        END IF;
        INSERT INTO users (role_id, first_name, last_name, email, phone, password)
        SELECT role_id, v_name, 'Administrator', lower(v_email), v_phone, v_password
        FROM roles WHERE role_name='super_admin';
    END IF;
END $$;

INSERT INTO stay_packages (package_code, package_name, check_in_time, check_out_time, checkout_next_day, rate_basis, max_nights) VALUES
 ('OVERNIGHT','Overnight','14:00','12:00',true,'nightly',60),
 ('DAY_10HR','10-Hour Day Promo','07:00','17:00',false,'flat_promo',1),
 ('NIGHT_10HR','10-Hour Night Promo','19:00','05:00',true,'flat_promo',1)
ON CONFLICT (package_code) DO NOTHING;

INSERT INTO room_types (type_name, description, base_occupancy, max_occupancy, rate_1_2_nights, rate_3plus_nights, rate_10hr_promo, amenities) VALUES
 ('Standard Room','Comfortable room with shared comfort room access.',2,3,1450,1350,899,ARRAY['Air Conditioning','Free Wi-Fi','Shared Comfort Room']),
 ('Standard Deluxe','Family-friendly room with shared comfort room access.',2,5,1850,1750,999,ARRAY['Air Conditioning','Free Wi-Fi','Shared Comfort Room']),
 ('Garden Suite','Garden-view suite with shared comfort room access.',2,3,1950,1850,1200,ARRAY['Air Conditioning','Free Wi-Fi','Shared Comfort Room','Garden View'])
ON CONFLICT (type_name) DO NOTHING;

INSERT INTO rooms (room_number, room_type_id, is_featured)
SELECT seed.room_number, t.room_type_id, seed.featured
FROM (VALUES ('101','Standard Deluxe',true),('102','Standard Room',false),
 ('103','Standard Deluxe',true),('104','Standard Room',false),
 ('108','Garden Suite',true),('201','Standard Room',false),
 ('202','Standard Room',false),('203','Standard Room',false)) AS seed(room_number,type_name,featured)
JOIN room_types t ON t.type_name=seed.type_name
ON CONFLICT (room_number) DO NOTHING;

INSERT INTO inventory_items (item_code,item_name,category,unit,current_stock,reorder_level,complimentary_qty_per_guest,unit_cost) VALUES
 ('INV-BED','Foldable Extra Bed','amenity','piece',10,2,0,1500),
 ('INV-TBUSH','Toothbrush & Toothpaste Kit','toiletry','set',80,15,0,12),
 ('INV-SLIP','Disposable Bedroom Slippers','amenity','pair',80,15,0,15),
 ('INV-TOWEL','Bath Towel','linen','piece',60,12,1,180),
 ('INV-SHAMP','Shampoo Sachet','toiletry','pack',100,20,1,6),
 ('INV-BWASH','Body Wash Sachet','toiletry','pack',100,20,1,6)
ON CONFLICT (item_code) DO NOTHING;

INSERT INTO add_ons (add_on_code,add_on_name,kind,amount,amount_type,linked_inventory_item_id,is_system)
SELECT s.code,s.name,s.kind,s.amount,s.amount_type,i.item_id,s.is_system
FROM (VALUES
 ('ADD_EXTRA_BED','Extra Bed','add_on',350::numeric,'fixed','INV-BED',false),
 ('ADD_TOOTHBRUSH','Toothbrush & Toothpaste Set','add_on',20::numeric,'fixed','INV-TBUSH',false),
 ('ADD_SLIPPERS','Bedroom Slippers','add_on',20::numeric,'fixed','INV-SLIP',false),
 ('ADD_EXTRA_TOWEL','Additional Bath Towel','add_on',0::numeric,'fixed','INV-TOWEL',false),
 ('EXTRA_GUEST','Extra Guest Surcharge','fee',350::numeric,'fixed',NULL,true),
 ('LOST_KEY','Lost Room Key Penalty','fee',500::numeric,'fixed',NULL,true),
 ('PHYSICAL_RECEIPT_FEE','Printed Official Receipt Fee','fee',3.5::numeric,'percent',NULL,true),
 ('ADD_EXTENSION','Stay Time Extension','add_on',150::numeric,'fixed',NULL,true)
) AS s(code,name,kind,amount,amount_type,item_code,is_system)
LEFT JOIN inventory_items i ON i.item_code=s.item_code
ON CONFLICT (add_on_code) DO NOTHING;

INSERT INTO discount_types (discount_code,discount_name,discount_percent,discount_fixed) VALUES
 ('SC_PWD_20','Senior Citizen / PWD Discount',20,0),
 ('PROMO_100','Promo Voucher (PHP 100 Off)',0,100)
ON CONFLICT (discount_code) DO NOTHING;
COMMIT;
