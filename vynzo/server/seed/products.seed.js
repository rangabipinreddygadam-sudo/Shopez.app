const catalogue = [
  ['Mobiles & Electronics', 'Smartphones', ['Samsung', 'Apple', 'Xiaomi', 'OnePlus', 'Realme'], 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9'],
  ['Laptops & Computers', 'Laptops', ['HP', 'Dell', 'Lenovo', 'ASUS', 'Acer'], 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853'],
  ['Fashion - Men', 'Menswear', ['Allen Solly', 'Van Heusen', 'Levis', 'Puma', 'HRX'], 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab'],
  ['Fashion - Women', 'Womenswear', ['Libas', 'Biba', 'Forever New', 'Zara', 'FabIndia'], 'https://images.unsplash.com/photo-1483985988355-763728e1935b'],
  ['Footwear', 'Shoes', ['Nike', 'Adidas', 'Puma', 'Skechers', 'Campus'], 'https://images.unsplash.com/photo-1542291026-7eec264c27ff'],
  ['Home & Kitchen', 'Kitchen', ['Prestige', 'Philips', 'Hawkins', 'Pigeon', 'Borosil'], 'https://images.unsplash.com/photo-1556911220-bff31c812dba'],
  ['Furniture', 'Furniture', ['Wakefit', 'Urban Ladder', 'HomeTown', 'Pepperfry', 'Godrej'], 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc'],
  ['Beauty & Personal Care', 'Beauty', ['Lakme', 'Maybelline', 'Mamaearth', 'L Oreal', 'Nivea'], 'https://images.unsplash.com/photo-1596462502278-27bfdc403348'],
  ['Grocery', 'Essentials', ['Tata Sampann', 'Aashirvaad', 'Fortune', 'Amul', 'Catch'], 'https://images.unsplash.com/photo-1542838132-92c53300491e'],
  ['Sports & Fitness', 'Fitness', ['Decathlon', 'Boldfit', 'Strauss', 'Cosco', 'Yonex'], 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438'],
  ['Books & Stationery', 'Books', ['Penguin', 'Classmate', 'Camlin', 'Scholastic', 'Oxford'], 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d'],
  ['Toys & Baby Products', 'Toys', ['Funskool', 'LEGO', 'Hape', 'Fisher-Price', 'Mee Mee'], 'https://images.unsplash.com/photo-1558060370-d644479cb6f7'],
  ['Automotive Accessories', 'Accessories', ['Bosch', 'Michelin', '3M', 'Philips Auto', 'Motul'], 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc'],
];

const products = [];
catalogue.forEach(([category, subcategory, brands, imageBase], categoryIndex) => {
  for (let index = 1; index <= 10; index += 1) {
    const brand = brands[(index - 1) % brands.length];
    const price = Math.round((299 + categoryIndex * 1300 + index * 137 + ((index * 317) % 9500)) / 10) * 10;
    const discount = [10, 20, 25, 30, 35, 40, 50][(index + categoryIndex) % 7];
    const originalPrice = Math.round((price * 100) / (100 - discount) / 10) * 10;
    const isNew = (index + categoryIndex) % 4 === 0;
    const isBestSeller = (index + categoryIndex) % 5 === 0;
    const isTrending = (index + categoryIndex) % 3 === 0;
    const isLimitedOffer = discount >= 40 && index % 2 === 0;
    const badges = [
      isBestSeller ? 'Best Seller' : null,
      isTrending ? 'Trending' : null,
      isNew ? 'New Arrival' : null,
      isLimitedOffer ? 'Limited Offer' : null,
    ].filter(Boolean);
    const automotiveSubcategories = ['Two Wheelers', 'Helmets', 'Dashcams', 'Engine Oils', 'Cleaners', 'Vehicle Covers', 'Vehicle Lights', 'Tyre Pumps', 'Media Players', 'Batteries', 'Car Accessories', 'Bike Accessories'];
    const seededSubcategory = category === 'Automotive Accessories'
      ? (index === 1 ? 'Bike Accessories' : index === 2 ? 'Car Accessories' : automotiveSubcategories[(index - 1) % automotiveSubcategories.length])
      : subcategory;
    products.push({
      title: `${brand} ${subcategory} ${index}`,
      brand,
      category,
      subcategory: seededSubcategory,
      price,
      originalPrice,
      discount,
      rating: Number((3.2 + ((index * 7 + categoryIndex) % 18) / 10).toFixed(1)),
      reviews: 80 + ((index * 349 + categoryIndex * 113) % 4200),
      delivery: index % 4 === 0 ? 'Free delivery by Tomorrow' : `Delivery in ${1 + (index % 4)} days`,
      image: `${imageBase}?auto=format&fit=crop&w=700&q=88`,
      images: [`${imageBase}?auto=format&fit=crop&w=1000&q=88`],
      inStock: (index + categoryIndex) % 11 !== 0,
      stockQuantity: (index + categoryIndex) % 11 === 0 ? 0 : 8 + ((index * 13) % 95),
      sellerName: `${brand} Official Store`,
      description: `Authentic ${brand} ${subcategory.toLowerCase()} in a practical everyday range.`,
      specifications: { Brand: brand, Category: subcategory, Warranty: 'Seller warranty applicable' },
      colors: ['Classic', 'Premium'],
      sizes: subcategory === 'Shoes' || subcategory === 'Menswear' || subcategory === 'Womenswear' ? ['S', 'M', 'L', 'XL'] : ['Standard'],
      badges,
      isNew,
      isBestSeller,
      isTrending,
      isLimitedOffer,
      fastDelivery: index % 4 === 0,
      freeDelivery: index % 3 !== 0,
    });
  }
});

module.exports = products;
