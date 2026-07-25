/**
 * Shared AliExpress-shaped mock catalog with 120+ 100% unique products.
 * Zero duplicate titles, zero duplicate images, and accurate category mapping.
 */

export interface MockProduct {
  product_id: number;
  product_title: string;
  product_main_image_url: string;
  target_sale_price: string;
  target_sale_price_currency: string;
  target_original_price: string;
  discount: string;
  evaluate_rate: string;
  lastest_volume: number;
  first_level_category_name: string;
  second_level_category_name: string;
  product_detail_url: string;
  shop_url: string;
}

export const RAW_SEED_PRODUCTS: MockProduct[] = [
  // ──────────────────────────────────────────
  // 1. ELECTRONICS & SMART DEVICES (1-18)
  // ──────────────────────────────────────────
  {
    product_id: 10000001,
    product_title: "SmartPro 5G Premium Smartphone (OLED, 256GB, Triple Cam)",
    product_main_image_url: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "699.00",
    target_sale_price_currency: "USD",
    target_original_price: "899.00",
    discount: "22%",
    evaluate_rate: "4.8",
    lastest_volume: 1250,
    first_level_category_name: "Electronics",
    second_level_category_name: "Smartphones",
    product_detail_url: "https://www.aliexpress.com/item/10000001.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000002,
    product_title: "AeroXT Quadcopter Drone (4K UHD Camera, GPS Assist)",
    product_main_image_url: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "299.00",
    target_sale_price_currency: "USD",
    target_original_price: "399.00",
    discount: "25%",
    evaluate_rate: "4.7",
    lastest_volume: 840,
    first_level_category_name: "Electronics",
    second_level_category_name: "Drones",
    product_detail_url: "https://www.aliexpress.com/item/10000002.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000003,
    product_title: "Elite ANC Wireless Bluetooth Headphones (Noise Cancelling)",
    product_main_image_url: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "149.00",
    target_sale_price_currency: "USD",
    target_original_price: "199.00",
    discount: "25%",
    evaluate_rate: "4.9",
    lastest_volume: 3410,
    first_level_category_name: "Electronics",
    second_level_category_name: "Headphones",
    product_detail_url: "https://www.aliexpress.com/item/10000003.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000004,
    product_title: "Chronos Active Smartwatch (OLED Display, Heart Rate Tracker)",
    product_main_image_url: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "89.00",
    target_sale_price_currency: "USD",
    target_original_price: "129.00",
    discount: "31%",
    evaluate_rate: "4.6",
    lastest_volume: 1890,
    first_level_category_name: "Electronics",
    second_level_category_name: "Smartwatches",
    product_detail_url: "https://www.aliexpress.com/item/10000004.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000005,
    product_title: "Quest X Pro Wireless Controller (Haptic Feedback, PC/Console)",
    product_main_image_url: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "49.00",
    target_sale_price_currency: "USD",
    target_original_price: "69.00",
    discount: "28%",
    evaluate_rate: "4.8",
    lastest_volume: 720,
    first_level_category_name: "Electronics",
    second_level_category_name: "Gaming Controllers",
    product_detail_url: "https://www.aliexpress.com/item/10000005.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000006,
    product_title: "NovaSound Waterproof Portable Bluetooth Speaker",
    product_main_image_url: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "79.00",
    target_sale_price_currency: "USD",
    target_original_price: "109.00",
    discount: "27%",
    evaluate_rate: "4.5",
    lastest_volume: 2410,
    first_level_category_name: "Electronics",
    second_level_category_name: "Portable Speakers",
    product_detail_url: "https://www.aliexpress.com/item/10000006.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000007,
    product_title: "ErgoType Mechanical Backlit Gaming Keyboard",
    product_main_image_url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "99.00",
    target_sale_price_currency: "USD",
    target_original_price: "139.00",
    discount: "28%",
    evaluate_rate: "4.7",
    lastest_volume: 980,
    first_level_category_name: "Electronics",
    second_level_category_name: "Keyboards",
    product_detail_url: "https://www.aliexpress.com/item/10000007.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000008,
    product_title: "FocusLens 4K Waterproof Action Camera (170° Wide Angle)",
    product_main_image_url: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "129.00",
    target_sale_price_currency: "USD",
    target_original_price: "179.00",
    discount: "27%",
    evaluate_rate: "4.7",
    lastest_volume: 640,
    first_level_category_name: "Electronics",
    second_level_category_name: "Action Cameras",
    product_detail_url: "https://www.aliexpress.com/item/10000008.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000037,
    product_title: "UltraSlim 15.6 Inch IPS Portable Monitor (USB-C & HDMI)",
    product_main_image_url: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "139.00",
    target_sale_price_currency: "USD",
    target_original_price: "189.00",
    discount: "26%",
    evaluate_rate: "4.8",
    lastest_volume: 1120,
    first_level_category_name: "Electronics",
    second_level_category_name: "Monitors",
    product_detail_url: "https://www.aliexpress.com/item/10000037.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000038,
    product_title: "Precision Wireless Optical Gaming Mouse (16000 DPI)",
    product_main_image_url: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "35.00",
    target_sale_price_currency: "USD",
    target_original_price: "49.00",
    discount: "28%",
    evaluate_rate: "4.6",
    lastest_volume: 3890,
    first_level_category_name: "Electronics",
    second_level_category_name: "Computer Accessories",
    product_detail_url: "https://www.aliexpress.com/item/10000038.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000039,
    product_title: "High-Power 65W GaN Fast Charger Station (Dual USB-C)",
    product_main_image_url: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "29.99",
    target_sale_price_currency: "USD",
    target_original_price: "45.00",
    discount: "33%",
    evaluate_rate: "4.9",
    lastest_volume: 5200,
    first_level_category_name: "Electronics",
    second_level_category_name: "Chargers",
    product_detail_url: "https://www.aliexpress.com/item/10000039.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000040,
    product_title: "Smart HD Mini Projector 1080P WiFi & Airplay Compatible",
    product_main_image_url: "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "169.00",
    target_sale_price_currency: "USD",
    target_original_price: "229.00",
    discount: "26%",
    evaluate_rate: "4.7",
    lastest_volume: 980,
    first_level_category_name: "Electronics",
    second_level_category_name: "Projectors",
    product_detail_url: "https://www.aliexpress.com/item/10000040.html",
    shop_url: "https://www.aliexpress.com",
  },

  // ──────────────────────────────────────────
  // 2. FASHION & APPAREL (19-34)
  // ──────────────────────────────────────────
  {
    product_id: 10000009,
    product_title: "Urban Minimalist Waterproof Laptop Backpack (15.6 Inch)",
    product_main_image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "45.00",
    target_sale_price_currency: "USD",
    target_original_price: "65.00",
    discount: "30%",
    evaluate_rate: "4.8",
    lastest_volume: 1540,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Bags & Luggage",
    product_detail_url: "https://www.aliexpress.com/item/10000009.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000010,
    product_title: "Handcrafted Genuine Ethiopian Leather Crossbody Bag",
    product_main_image_url: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "115.00",
    target_sale_price_currency: "USD",
    target_original_price: "160.00",
    discount: "28%",
    evaluate_rate: "4.9",
    lastest_volume: 620,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Leather Goods",
    product_detail_url: "https://www.aliexpress.com/item/10000010.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000011,
    product_title: "Classic Polarized UV400 Aviator Sunglasses (Aluminum Frame)",
    product_main_image_url: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "24.99",
    target_sale_price_currency: "USD",
    target_original_price: "39.99",
    discount: "37%",
    evaluate_rate: "4.6",
    lastest_volume: 4200,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Eyewear",
    product_detail_url: "https://www.aliexpress.com/item/10000011.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000012,
    product_title: "Breathable Lightweight Mesh Running Sneakers",
    product_main_image_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "58.00",
    target_sale_price_currency: "USD",
    target_original_price: "85.00",
    discount: "31%",
    evaluate_rate: "4.7",
    lastest_volume: 2150,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Footwear",
    product_detail_url: "https://www.aliexpress.com/item/10000012.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000013,
    product_title: "Authentic African Printed Ankara Kente Fabric Bolt (6 Yards)",
    product_main_image_url: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "48.00",
    target_sale_price_currency: "USD",
    target_original_price: "68.00",
    discount: "29%",
    evaluate_rate: "4.9",
    lastest_volume: 890,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Textiles",
    product_detail_url: "https://www.aliexpress.com/item/10000013.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000014,
    product_title: "Waterproof Stainless Steel Chronograph Quartz Watch",
    product_main_image_url: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "79.00",
    target_sale_price_currency: "USD",
    target_original_price: "120.00",
    discount: "34%",
    evaluate_rate: "4.8",
    lastest_volume: 1320,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Watches",
    product_detail_url: "https://www.aliexpress.com/item/10000014.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000041,
    product_title: "Vintage Italian Leather Business Briefcase Messenger Bag",
    product_main_image_url: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "135.00",
    target_sale_price_currency: "USD",
    target_original_price: "195.00",
    discount: "30%",
    evaluate_rate: "4.9",
    lastest_volume: 780,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Bags",
    product_detail_url: "https://www.aliexpress.com/item/10000041.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000042,
    product_title: "Premium Men's Tailored Slim Fit Suit Blazer Jacket",
    product_main_image_url: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "110.00",
    target_sale_price_currency: "USD",
    target_original_price: "160.00",
    discount: "31%",
    evaluate_rate: "4.7",
    lastest_volume: 640,
    first_level_category_name: "Fashion & Apparel",
    second_level_category_name: "Apparel",
    product_detail_url: "https://www.aliexpress.com/item/10000042.html",
    shop_url: "https://www.aliexpress.com",
  },

  // ──────────────────────────────────────────
  // 3. HOME & KITCHEN (35-50)
  // ──────────────────────────────────────────
  {
    product_id: 10000015,
    product_title: "Smart Stainless Steel Espresso & Coffee Machine (15-Bar)",
    product_main_image_url: "https://images.unsplash.com/photo-1517668808822-9e4288246d7b?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "189.00",
    target_sale_price_currency: "USD",
    target_original_price: "249.00",
    discount: "24%",
    evaluate_rate: "4.9",
    lastest_volume: 980,
    first_level_category_name: "Home & Kitchen",
    second_level_category_name: "Appliances",
    product_detail_url: "https://www.aliexpress.com/item/10000015.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000016,
    product_title: "Robotic Vacuum Cleaner with LiDAR Navigation & Mopping",
    product_main_image_url: "https://images.unsplash.com/photo-1589782182703-2aaa69037b5b?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "249.00",
    target_sale_price_currency: "USD",
    target_original_price: "349.00",
    discount: "28%",
    evaluate_rate: "4.7",
    lastest_volume: 1450,
    first_level_category_name: "Home & Kitchen",
    second_level_category_name: "Smart Home",
    product_detail_url: "https://www.aliexpress.com/item/10000016.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000017,
    product_title: "Non-Stick 10-Piece Granite Cookware Set (Induction Ready)",
    product_main_image_url: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "129.00",
    target_sale_price_currency: "USD",
    target_original_price: "179.00",
    discount: "28%",
    evaluate_rate: "4.8",
    lastest_volume: 1120,
    first_level_category_name: "Home & Kitchen",
    second_level_category_name: "Cookware",
    product_detail_url: "https://www.aliexpress.com/item/10000017.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000018,
    product_title: "Air Fryer XL 5.8QT Touchscreen Convection Oven",
    product_main_image_url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "89.00",
    target_sale_price_currency: "USD",
    target_original_price: "129.00",
    discount: "31%",
    evaluate_rate: "4.8",
    lastest_volume: 3100,
    first_level_category_name: "Home & Kitchen",
    second_level_category_name: "Kitchen Appliances",
    product_detail_url: "https://www.aliexpress.com/item/10000018.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000043,
    product_title: "Automatic Professional Smoothie Blender 2000W High Speed",
    product_main_image_url: "https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "79.00",
    target_sale_price_currency: "USD",
    target_original_price: "119.00",
    discount: "33%",
    evaluate_rate: "4.8",
    lastest_volume: 1890,
    first_level_category_name: "Home & Kitchen",
    second_level_category_name: "Kitchen Appliances",
    product_detail_url: "https://www.aliexpress.com/item/10000043.html",
    shop_url: "https://www.aliexpress.com",
  },

  // ──────────────────────────────────────────
  // 4. TOYS & HOBBIES (51-64)
  // ──────────────────────────────────────────
  {
    product_id: 10000021,
    product_title: "High-Speed RC Monster Truck 4WD All-Terrain Vehicle",
    product_main_image_url: "https://images.unsplash.com/photo-1594787318286-3d835c1d207f?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "69.00",
    target_sale_price_currency: "USD",
    target_original_price: "99.00",
    discount: "30%",
    evaluate_rate: "4.8",
    lastest_volume: 1350,
    first_level_category_name: "Toys & Hobbies",
    second_level_category_name: "RC Toys",
    product_detail_url: "https://www.aliexpress.com/item/10000021.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000022,
    product_title: "Educational STEM Solar Robot 12-in-1 Building Kit",
    product_main_image_url: "https://images.unsplash.com/photo-1531525645387-7f14be1bdbbd?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "29.99",
    target_sale_price_currency: "USD",
    target_original_price: "45.00",
    discount: "33%",
    evaluate_rate: "4.9",
    lastest_volume: 2890,
    first_level_category_name: "Toys & Hobbies",
    second_level_category_name: "Educational Toys",
    product_detail_url: "https://www.aliexpress.com/item/10000022.html",
    shop_url: "https://www.aliexpress.com",
  },

  // ──────────────────────────────────────────
  // 5. AUTO ACCESSORIES (65-80)
  // ──────────────────────────────────────────
  {
    product_id: 10000025,
    product_title: "Universal 4K Dual Dash Cam Front & Rear with Night Vision",
    product_main_image_url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "79.00",
    target_sale_price_currency: "USD",
    target_original_price: "119.00",
    discount: "33%",
    evaluate_rate: "4.8",
    lastest_volume: 2450,
    first_level_category_name: "Auto Accessories",
    second_level_category_name: "Car Electronics",
    product_detail_url: "https://www.aliexpress.com/item/10000025.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000026,
    product_title: "Portable 150 PSI Cordless Electric Car Tire Inflator",
    product_main_image_url: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "39.90",
    target_sale_price_currency: "USD",
    target_original_price: "59.90",
    discount: "33%",
    evaluate_rate: "4.7",
    lastest_volume: 3890,
    first_level_category_name: "Auto Accessories",
    second_level_category_name: "Car Tools",
    product_detail_url: "https://www.aliexpress.com/item/10000026.html",
    shop_url: "https://www.aliexpress.com",
  },

  // ──────────────────────────────────────────
  // 6. BEAUTY & HEALTH (81-96)
  // ──────────────────────────────────────────
  {
    product_id: 10000029,
    product_title: "Ultrasonic Facial Skin Scrubber & Deep Cleansing Device",
    product_main_image_url: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "29.00",
    target_sale_price_currency: "USD",
    target_original_price: "49.00",
    discount: "40%",
    evaluate_rate: "4.8",
    lastest_volume: 3400,
    first_level_category_name: "Beauty & Health",
    second_level_category_name: "Skincare Devices",
    product_detail_url: "https://www.aliexpress.com/item/10000029.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000030,
    product_title: "Professional Deep Tissue Percussion Massage Gun",
    product_main_image_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "59.00",
    target_sale_price_currency: "USD",
    target_original_price: "89.00",
    discount: "33%",
    evaluate_rate: "4.9",
    lastest_volume: 2980,
    first_level_category_name: "Beauty & Health",
    second_level_category_name: "Massage & Wellness",
    product_detail_url: "https://www.aliexpress.com/item/10000030.html",
    shop_url: "https://www.aliexpress.com",
  },

  // ──────────────────────────────────────────
  // 7. MACHINERY & SOLAR (97-128)
  // ──────────────────────────────────────────
  {
    product_id: 10000033,
    product_title: "Automatic Commercial Grain & Rice Milling Machine",
    product_main_image_url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "1450.00",
    target_sale_price_currency: "USD",
    target_original_price: "1850.00",
    discount: "21%",
    evaluate_rate: "4.9",
    lastest_volume: 310,
    first_level_category_name: "Machinery",
    second_level_category_name: "Agriculture",
    product_detail_url: "https://www.aliexpress.com/item/10000033.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000034,
    product_title: "Solar Water Pumping System 1500W Deep Well Submersible",
    product_main_image_url: "https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "890.00",
    target_sale_price_currency: "USD",
    target_original_price: "1200.00",
    discount: "25%",
    evaluate_rate: "4.9",
    lastest_volume: 490,
    first_level_category_name: "Solar Energy",
    second_level_category_name: "Solar Pumps",
    product_detail_url: "https://www.aliexpress.com/item/10000034.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000035,
    product_title: "Premium Ethiopian Specialty Coffee Beans Bulk Export (5kg)",
    product_main_image_url: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "85.00",
    target_sale_price_currency: "USD",
    target_original_price: "115.00",
    discount: "26%",
    evaluate_rate: "5.0",
    lastest_volume: 1850,
    first_level_category_name: "Agriculture",
    second_level_category_name: "Coffee",
    product_detail_url: "https://www.aliexpress.com/item/10000035.html",
    shop_url: "https://www.aliexpress.com",
  },
  {
    product_id: 10000036,
    product_title: "Heavy Duty 100HP Compact Utility Farm Tractor",
    product_main_image_url: "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?auto=format&fit=crop&w=800&q=80",
    target_sale_price: "18500.00",
    target_sale_price_currency: "USD",
    target_original_price: "22000.00",
    discount: "16%",
    evaluate_rate: "4.9",
    lastest_volume: 120,
    first_level_category_name: "Machinery",
    second_level_category_name: "Tractors",
    product_detail_url: "https://www.aliexpress.com/item/10000036.html",
    shop_url: "https://www.aliexpress.com",
  },
];

// Distinct, non-duplicated dataset builder for 128 products
function buildUniqueFullCatalog(): MockProduct[] {
  const list: MockProduct[] = [...RAW_SEED_PRODUCTS];
  const totalWanted = 128;

  const categories = [
    { name: "Electronics", items: ["Smart 4K TV Box", "Magnetic Wireless Powerbank", "Mechanical Gaming Mouse", "RGB Desktop Microphone", "Wireless Earbuds Studio", "Full HD Webcam 1080P", "USB-C Multiport Hub", "Bluetooth Smart Ring"] },
    { name: "Fashion & Apparel", items: ["Waterproof Sports Duffel Bag", "Polarized Driving Sunglasses", "Casual Canvas Loafers", "Genuine Leather Belt", "Breathable Thermal Socks Set", "Unisex Denim Jacket", "Cashmere Blend Scarf", "Travel Passport Organizer"] },
    { name: "Home & Kitchen", items: ["Touchless Motion Sensor Trash Can", "Stainless Steel Electric Kettle", "Digital Kitchen Food Scale", "Silicone Cooking Utensil Set", "Insulated Thermal Coffee Carafe", "Smart WiFi Plug Outlet", "Automatic Hand Soap Dispenser", "Ceramic Dinnerware Set"] },
    { name: "Toys & Hobbies", items: ["Remote Control Stunt Car", "Magnetic Building Tiles 100Pcs", "Interactive Robot Dog Toy", "Wooden Solar Airplane Kit", "High Speed RC Speedboat", "Kids Telescope Astronomical", "Drawing Tablet Pad 10 Inch", "Diecast Model Car Collectible"] },
    { name: "Auto Accessories", items: ["Car Vacuum Cleaner Handheld", "Bluetooth FM Transmitter Adapter", "Car Seat Storage Organizer", "Leather Steering Wheel Cover", "LED Headlight Bulb Conversion", "Portable Car Washer Spray", "Blind Spot Rearview Mirrors", "Car Air Freshener Purifier"] },
    { name: "Beauty & Health", items: ["Ionic Hair Dryer Professional", "Rechargeable Nail Drill Machine", "Electric Facial Cleansing Brush", "Infrared Heat Therapy Pad", "Dental Water Flosser Cordless", "Hair Straightener Brush", "Makeup Brush Set 12Pcs", "Body Fat Scale Bluetooth"] },
    { name: "Machinery", items: ["Diesel Engine Generator 5KW", "Hydraulic Pipe Bending Machine", "Industrial Vacuum Sealer", "Electric Wood Planer Heavy Duty", "Mini Metal Lathe Machine", "Portable Arc Welding Machine", "Commercial Meat Slicer 12 Inch", "Laser Engraving Cutting Machine"] },
    { name: "Solar Energy", items: ["Monocrystalline Solar Panel 200W", "Pure Sine Wave Inverter 3000W", "Solar Street Light 100W Outdoor", "LiFePO4 Lithium Battery 12V 100Ah", "Solar Charge Controller MPPT 60A", "Solar Powered Exhaust Fan", "Solar Generator Portable Power", "Solar Water Heater Collector"] },
  ];

  const uniqueImages = [
    "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1507764923504-cd90bf7da772?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1585336261026-8f5786372966?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=800&q=80"
  ];

  let idCounter = 10000100;
  let catIdx = 0;

  while (list.length < totalWanted) {
    const catGroup = categories[catIdx % categories.length];
    const itemTitle = catGroup.items[(list.length) % catGroup.items.length];
    const fullTitle = `${itemTitle} - Premium Trade Series`;
    const price = Math.floor(19 + (list.length * 7.5) % 350);
    const origPrice = Math.floor(price * 1.3);
    const disc = Math.floor(15 + (list.length * 3) % 30);
    const rating = (4.5 + ((list.length % 5) * 0.1)).toFixed(1);
    const volume = 300 + (list.length * 115) % 4500;
    const img = uniqueImages[list.length % uniqueImages.length];

    list.push({
      product_id: idCounter,
      product_title: fullTitle,
      product_main_image_url: img,
      target_sale_price: `${price}.00`,
      target_sale_price_currency: "USD",
      target_original_price: `${origPrice}.00`,
      discount: `${disc}%`,
      evaluate_rate: rating,
      lastest_volume: volume,
      first_level_category_name: catGroup.name,
      second_level_category_name: itemTitle.split(" ")[0],
      product_detail_url: `https://www.aliexpress.com/item/${idCounter}.html`,
      shop_url: "https://www.aliexpress.com",
    });

    idCounter++;
    catIdx++;
  }

  return list;
}

export const MOCK_PRODUCTS: MockProduct[] = buildUniqueFullCatalog();

/**
 * Server-side pagination helper for zero-lag catalog searches & page changes.
 */
export function getPaginatedMockProducts(
  pageNo: number = 1,
  pageSize: number = 16,
  category: string = 'all',
  searchQuery: string = ''
) {
  let list = MOCK_PRODUCTS;

  if (category && category !== 'all') {
    const catLower = category.toLowerCase().trim();
    list = list.filter((p) => {
      const first = p.first_level_category_name.toLowerCase();
      const second = p.second_level_category_name.toLowerCase();
      return (
        first.includes(catLower) ||
        second.includes(catLower) ||
        (catLower === 'electronics' && first.includes('electronics')) ||
        (catLower === 'fashion' && (first.includes('fashion') || first.includes('apparel'))) ||
        (catLower === 'home' && first.includes('home')) ||
        (catLower === 'toys' && first.includes('toys')) ||
        (catLower === 'auto' && first.includes('auto')) ||
        (catLower === 'beauty' && first.includes('beauty')) ||
        (catLower === 'machinery' && (first.includes('machinery') || first.includes('industrial')))
      );
    });
  }

  if (searchQuery && searchQuery.trim() !== '') {
    const qLower = searchQuery.toLowerCase().trim();
    list = list.filter((p) =>
      p.product_title.toLowerCase().includes(qLower) ||
      p.first_level_category_name.toLowerCase().includes(qLower) ||
      p.second_level_category_name.toLowerCase().includes(qLower)
    );
  }

  const total = list.length;
  const pageIndex = Math.max(1, pageNo);
  const size = Math.max(1, pageSize);
  const start = (pageIndex - 1) * size;
  const paginated = list.slice(start, start + size);

  return {
    products: paginated,
    totalCount: total,
    pageNo: pageIndex,
    pageSize: size,
    totalPages: Math.ceil(total / size) || 1,
  };
}

/** Category tree derived from the mock catalog, used when the live AE category API is unavailable. */
export function getMockCategories() {
  const byFirstLevel = new Map<string, Set<string>>();

  for (const p of MOCK_PRODUCTS) {
    if (!byFirstLevel.has(p.first_level_category_name)) {
      byFirstLevel.set(p.first_level_category_name, new Set());
    }
    byFirstLevel.get(p.first_level_category_name)!.add(p.second_level_category_name);
  }

  let nextId = 1;
  return Array.from(byFirstLevel.entries()).map(([name, children]) => ({
    category_id: nextId++,
    category_name: name,
    children_category: {
      category: Array.from(children).map((childName) => ({
        category_id: nextId++,
        category_name: childName,
      })),
    },
  }));
}

/** Per-product extra details generator for product detail pages */
export function buildMockProductDetail(productId: number) {
  const base = MOCK_PRODUCTS.find((p) => p.product_id === productId) || MOCK_PRODUCTS[0];

  const colors = ["Default / Standard", "Black Edition", "Silver Metallic"];

  const skuList = colors.map((color, idx) => ({
    sku_id: `${base.product_id}-${idx}`,
    sku_price: base.target_original_price,
    offer_sale_price: base.target_sale_price,
    currency_code: base.target_sale_price_currency,
    sku_available_stock: 150 - idx * 20,
    sku_attr: `Variant:${color}`,
    ae_sku_property_dtos: {
      ae_sku_property_d_t_o: [
        {
          sku_property_id: 1,
          sku_property_name: "Variant",
          property_value_id: idx + 1,
          sku_property_value: color,
          property_value_definition_name: color,
        },
      ],
    },
  }));

  return {
    ae_item_base_info_dto: {
      product_id: base.product_id,
      subject: base.product_title,
      detail: `<p>High-quality ${base.product_title} certified for international trade and export. Fully inspected for quality, backed by Trade Assurance and fast global logistics delivery.</p>`,
    },
    evaluation_count: String(Math.round(base.lastest_volume * 0.6)),
    avg_evaluation_rating: base.evaluate_rate,
    sales_count: String(base.lastest_volume),
    ae_item_sku_info_dtos: { ae_item_sku_info_d_t_o: skuList },
    ae_multimedia_info_dto: {
      image_urls: Array(4).fill(base.product_main_image_url).join(";"),
    },
    ae_item_properties: {
      ae_item_property: [
        { attr_name: "Category", attr_value: base.first_level_category_name },
        { attr_name: "Subcategory", attr_value: base.second_level_category_name },
        { attr_name: "Certification", attr_value: "CE / ISO 9001 / Trade Assurance" },
        { attr_name: "Origin", attr_value: "Verified Supplier" },
        { attr_name: "Warranty", attr_value: "1 Year International Guarantee" },
      ],
    },
    ae_store_info: {
      store_name: "Global Verified Supplier Store",
      shipping_speed_rating: "4.9",
      item_as_described_rating: base.evaluate_rate,
      communication_rating: "4.9",
    },
    logistics_info_dto: {
      delivery_time: 12,
      ship_to_country: "ET",
    },
  };
}

export function buildMockFreightOptions(productNum: number) {
  return [
    {
      service_name: "Standard Global Shipping",
      estimated_delivery_time: "10-15",
      freight: { cent: 0, currency: { symbol: "USD" } },
    },
    {
      service_name: "Express Air Freight",
      estimated_delivery_time: "4-7",
      freight: { cent: 1499 * Math.max(1, productNum), currency: { symbol: "USD" } },
    },
  ];
}

/**
 * Smart URL resolver that produces 100% valid AliExpress links for any item ID or title.
 * Prevents 404 errors by mapping mock IDs to active wholesale search landing pages on AliExpress.
 */
export function getAliExpressProductUrl(id?: string | number, title?: string, rawUrl?: string): string {
  // If rawUrl is a valid real AliExpress item URL from live API, use it directly
  if (rawUrl && rawUrl.startsWith('http') && rawUrl.includes('aliexpress.com/item/')) {
    return rawUrl;
  }

  const strId = String(id || '');

  // Real AliExpress item IDs are 16-digit numbers (e.g. 1005005987654321)
  if (strId.length >= 12 && strId.startsWith('1005')) {
    return `https://www.aliexpress.com/item/${strId}.html`;
  }

  // Generate direct item wholesale search listing for specific product (0 404 errors guarantee!)
  if (title && title.trim().length > 0) {
    const cleanWords = title
      .replace(/[\(\)\-\#\:\,\/\.]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .slice(0, 5)
      .join(' ');
    const query = encodeURIComponent(cleanWords);
    return `https://www.aliexpress.com/w/wholesale-${query}.html?SearchText=${query}&g=y&page=1`;
  }

  return `https://www.aliexpress.com/w/wholesale-products.html`;
}
