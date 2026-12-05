export type Locale = 'en' | 'ne';

export const copy = {
  en: {
    brand: 'SMART KITAB',
    slogan: 'READ MORE, PAY LESS.',
    nav: {
      home: 'Home',
      buy: 'Buy Books',
      sell: 'Sell Books',
      categories: 'Categories',
      about: 'About',
      orders: 'My Orders',
      admin: 'Admin',
    },
    hero: {
      headline: 'Second-hand and academic books across Nepal, vetted for condition.',
      subcopy:
        'Find the books you need without paying full price, or turn unused books into useful money through direct sale, consignment, or exchange.',
      buyTitle: 'Buy Books',
      buyDesc: 'Find affordable second-hand & academic editions with Cash on Delivery.',
      sellTitle: 'Sell Books',
      sellDesc: 'Submit your used books and receive a purchase offer or list on consignment.',
    },
  },
  ne: {
    brand: 'SMART KITAB',
    slogan: 'READ MORE, PAY LESS.',
    nav: {
      home: 'गृहपृष्ठ',
      buy: 'किताब किन्नुहोस्',
      sell: 'किताब बेच्नुहोस्',
      categories: 'वर्गहरू',
      about: 'हाम्रो बारेमा',
      orders: 'मेरा अर्डरहरू',
      admin: 'प्रशासन',
    },
    hero: {
      headline: 'नेपालभरका विद्यार्थी र पाठकका लागि प्रमाणित पुराना तथा शैक्षिक किताबहरू।',
      subcopy: 'कम मूल्यमा गुणस्तरीय किताब किन्नुहोस् वा नपढिएका किताब बेचेर आम्दानी गर्नुहोस्।',
      buyTitle: 'किताब किन्नुहोस्',
      buyDesc: 'सुपथ मूल्यमा पुराना र शैक्षिक किताबहरू छान्नुहोस्।',
      sellTitle: 'किताब बेच्नुहोस्',
      sellDesc: 'आफ्ना पुराना किताबको विवरण पठाएर मूल्य प्रस्ताव प्राप्त गर्नुहोस्।',
    },
  },
} as const;
