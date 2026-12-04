import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Load the repository-level .env first, then the current working directory.
dotenv.config({
  path: path.resolve(
    fileURLToPath(new URL('../../../.env', import.meta.url)),
  ),
});
dotenv.config();

const prisma = new PrismaClient();

function nextPickupWindow(startHour: number, endHour: number, dayOffset = 0) {
  const start = new Date();
  start.setDate(start.getDate() + dayOffset);
  start.setHours(startHour, 0, 0, 0);

  if (dayOffset === 0 && start.getTime() <= Date.now()) {
    start.setDate(start.getDate() + 1);
  }

  const end = new Date(start);
  end.setHours(endHour, 0, 0, 0);

  return { pickupStart: start, pickupEnd: end };
}

function windowFrom(start: Date, hours: number) {
  return { pickupStart: start, pickupEnd: new Date(start.getTime() + hours * 3600_000) };
}

async function main() {
  // Clear existing data (children first to respect foreign keys).
  await prisma.auditLog.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.review.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.commission.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.businessStaff.deleteMany();
  await prisma.business.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();
  await prisma.city.deleteMany();

  const cities = await Promise.all(
    ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Fès', 'Agadir'].map((name) =>
      prisma.city.create({ data: { name } }),
    ),
  );
  const [casa, rabat, marrakech, tanger, fes, agadir] = cities;

  const categories = await Promise.all(
    ['Boulangerie', 'Restaurant', 'Supermarché', 'Pâtisserie', 'Hôtel', 'Traiteur'].map(
      (name) => prisma.category.create({ data: { name } }),
    ),
  );
  const [boulangerie, restaurant, supermarche, patisserie, hotel, traiteur] = categories;

  const hashedPassword = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@baraka.ma',
      password: hashedPassword,
      role: 'ADMIN',
      firstName: 'Sara',
      lastName: 'Benali',
      phone: '+212661000000',
      isVerified: true,
    },
  });

  const paul = await prisma.user.create({
    data: {
      email: 'paul.anfa@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Paul',
      lastName: 'Anfa',
      phone: '+212522000000',
      isVerified: true,
      business: {
        create: {
          name: 'Paul Anfa',
          description: 'Boulangerie artisanale française au cœur de Casablanca.',
          address: "Boulevard d'Anfa, Casablanca",
          cityId: casa.id,
          isApproved: true,
          status: 'APPROVED',
          latitude: 33.5883,
          longitude: -7.6325,
        },
      },
    },
    include: { business: true },
  });

  const relais = await prisma.user.create({
    data: {
      email: 'relais@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Amine',
      lastName: 'Tazi',
      phone: '+212537000000',
      isVerified: true,
      business: {
        create: {
          name: 'Le Relais Belge',
          description: 'Cuisine de brasserie et plats du jour à Rabat.',
          address: 'Avenue Mohammed V, Rabat',
          cityId: rabat.id,
          isApproved: true,
          status: 'APPROVED',
          latitude: 34.0209,
          longitude: -6.8416,
        },
      },
    },
    include: { business: true },
  });

  const atlas = await prisma.user.create({
    data: {
      email: 'atlas@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Karim',
      lastName: 'Atlas',
      phone: '+212529000000',
      isVerified: true,
      business: {
        create: {
          name: 'Atlas Patisserie',
          description: 'Pâtisserie orientale à Marrakech.',
          address: 'Route de la Corniche, Marrakech',
          cityId: marrakech.id,
          isApproved: true,
          status: 'APPROVED',
          latitude: 31.63,
          longitude: -8.0,
        },
      },
    },
    include: { business: true },
  });

  const hotelTanger = await prisma.user.create({
    data: {
      email: 'hotel@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Lina',
      lastName: 'Bennani',
      phone: '+212539000000',
      isVerified: true,
      business: {
        create: {
          name: 'Riad Tanger',
          description: 'Riad et cuisine traditionnelle à Tanger.',
          address: 'Medina, Tanger',
          cityId: tanger.id,
          isApproved: true,
          status: 'APPROVED',
          latitude: 35.7595,
          longitude: -5.834,
        },
      },
    },
    include: { business: true },
  });

  const green = await prisma.user.create({
    data: {
      email: 'green@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Nadia',
      lastName: 'El Amrani',
      phone: '+212524000000',
      business: {
        create: {
          name: 'Green Grocery',
          description: 'Épicerie bio et produits frais à Marrakech.',
          address: 'Rue de la Kasbah, Marrakech',
          cityId: marrakech.id,
          isApproved: false,
          status: 'PENDING',
          latitude: 31.6295,
          longitude: -7.9999,
        },
      },
    },
    include: { business: true },
  });

  const rejected = await prisma.user.create({
    data: {
      email: 'rejected@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Reda',
      lastName: 'Idrissi',
      phone: '+212535000000',
      business: {
        create: {
          name: 'Refus Commerce',
          description: 'Établissement refusé (scénario admin).',
          address: 'Fès',
          cityId: fes.id,
          isApproved: false,
          status: 'REJECTED',
          latitude: 34.0331,
          longitude: -5.0003,
        },
      },
    },
    include: { business: true },
  });

  // Personnel access without owning a business.
  const member = await prisma.user.create({
    data: {
      email: 'member@example.com',
      password: hashedPassword,
      role: 'BUSINESS',
      firstName: 'Youssef',
      lastName: 'Alami',
      phone: '+212662000000',
      isVerified: true,
    },
  });

  const yassine = await prisma.user.create({
    data: {
      email: 'yassine@example.com',
      password: hashedPassword,
      role: 'CUSTOMER',
      firstName: 'Yassine',
      lastName: 'B.',
      phone: '+212600000000',
      isVerified: true,
      customer: { create: {} },
    },
    include: { customer: true },
  });

  const salma = await prisma.user.create({
    data: {
      email: 'salma@example.com',
      password: hashedPassword,
      role: 'CUSTOMER',
      firstName: 'Salma',
      lastName: 'K.',
      phone: '+212611000000',
      isVerified: true,
      customer: { create: {} },
    },
    include: { customer: true },
  });

  const omar = await prisma.user.create({
    data: {
      email: 'omar@example.com',
      password: hashedPassword,
      role: 'CUSTOMER',
      firstName: 'Omar',
      lastName: 'Fassi',
      phone: '+212663000000',
      isVerified: false,
      customer: { create: {} },
    },
    include: { customer: true },
  });

  await prisma.user.create({
    data: {
      email: 'suspended@example.com',
      password: hashedPassword,
      role: 'CUSTOMER',
      firstName: 'Suspendu',
      lastName: 'Client',
      phone: '+212664000000',
      isVerified: true,
      customer: { create: {} },
    },
  });

  await prisma.user.create({
    data: {
      email: 'new@example.com',
      password: hashedPassword,
      role: 'CUSTOMER',
      firstName: 'Nouveau',
      lastName: 'Client',
      phone: '+212665000000',
      isVerified: false,
      customer: { create: {} },
    },
  });

  await prisma.businessStaff.create({
    data: { userId: member.id, businessId: paul.business!.id },
  });
  await prisma.businessStaff.create({
    data: { userId: salma.id, businessId: relais.business!.id },
  });

  const now = new Date();
  const breakfastWindow = nextPickupWindow(18, 20);
  const lunchWindow = nextPickupWindow(14, 16);
  const pastryWindow = nextPickupWindow(17, 19);
  const groceryWindow = nextPickupWindow(10, 12);
  const expiredWindow = windowFrom(new Date(now.getTime() - 5 * 3600_000), 2); // ended 3h ago
  const startedWindow = windowFrom(new Date(now.getTime() - 1800_000), 3); // started 30m ago, still open
  const futureWindow = nextPickupWindow(9, 11, 2);
  const unsplash = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80';

  const offers = await Promise.all([
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: boulangerie.id,
        title: 'Panier Surprise Viennoiserie',
        description: 'Un assortiment de nos meilleures viennoiseries et pains du jour.',
        originalPrice: 90,
        discountedPrice: 30,
        quantity: 10,
        pickupStart: breakfastWindow.pickupStart,
        pickupEnd: breakfastWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: relais.business!.id,
        categoryId: restaurant.id,
        title: 'Repas Traiteur Midi',
        description: 'Un plat chaud du jour accompagné d’un dessert, à emporter.',
        originalPrice: 100,
        discountedPrice: 35,
        quantity: 8,
        pickupStart: lunchWindow.pickupStart,
        pickupEnd: lunchWindow.pickupEnd,
        imageUrls: ['https://images.unsplash.com/photo-1547573854-74d2a71d0826?w=1200&q=80'],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: patisserie.id,
        title: 'Assortiment de Pâtisseries',
        description: 'Une sélection de pâtisseries marocaines et françaises du jour.',
        originalPrice: 120,
        discountedPrice: 45,
        quantity: 6,
        pickupStart: pastryWindow.pickupStart,
        pickupEnd: pastryWindow.pickupEnd,
        imageUrls: ['https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1200&q=80'],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: green.business!.id,
        categoryId: supermarche.id,
        title: 'Panier de Fruits & Légumes',
        description: 'Un panier de fruits et légumes frais en fin de marché.',
        originalPrice: 80,
        discountedPrice: 25,
        quantity: 12,
        pickupStart: groceryWindow.pickupStart,
        pickupEnd: groceryWindow.pickupEnd,
        imageUrls: ['https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80'],
        isActive: false,
      },
    }),
    prisma.offer.create({
      data: {
        businessId: atlas.business!.id,
        categoryId: patisserie.id,
        title: 'Mille-feuilles & Pâtisseries Orientales',
        description: 'Pâtisseries maison à Marrakech.',
        originalPrice: 110,
        discountedPrice: 40,
        quantity: 5,
        pickupStart: pastryWindow.pickupStart,
        pickupEnd: pastryWindow.pickupEnd,
        imageUrls: ['https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80'],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: hotelTanger.business!.id,
        categoryId: hotel.id,
        title: 'Panier Traiteur Riad',
        description: 'Cuisine traditionnelle à emporter du riad.',
        originalPrice: 150,
        discountedPrice: 55,
        quantity: 4,
        pickupStart: lunchWindow.pickupStart,
        pickupEnd: lunchWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: relais.business!.id,
        categoryId: traiteur.id,
        title: 'Plat Traiteur du Soir',
        description: 'Plat chaud et salade, à emporter.',
        originalPrice: 95,
        discountedPrice: 38,
        quantity: 0, // sold out
        pickupStart: lunchWindow.pickupStart,
        pickupEnd: lunchWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: boulangerie.id,
        title: 'Panier Viennoiserie (épuisé)',
        description: 'Stock épuisé scénario.',
        originalPrice: 90,
        discountedPrice: 30,
        quantity: 0,
        pickupStart: breakfastWindow.pickupStart,
        pickupEnd: breakfastWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: boulangerie.id,
        title: 'Panier Expiré',
        description: 'Période de collecte terminée.',
        originalPrice: 90,
        discountedPrice: 30,
        quantity: 10,
        pickupStart: new Date(expiredWindow.pickupStart),
        pickupEnd: expiredWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: boulangerie.id,
        title: 'Panier en cours de collecte',
        description: 'Collecte déjà commencée, encore ouverte.',
        originalPrice: 80,
        discountedPrice: 28,
        quantity: 3,
        pickupStart: startedWindow.pickupStart,
        pickupEnd: startedWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: boulangerie.id,
        title: 'Panier Désactivé',
        description: 'Retiré de la vente (modération).',
        originalPrice: 80,
        discountedPrice: 28,
        quantity: 10,
        pickupStart: breakfastWindow.pickupStart,
        pickupEnd: breakfastWindow.pickupEnd,
        imageUrls: [unsplash],
        isActive: false,
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: boulangerie.id,
        title: 'Panier à venir',
        description: 'Collecte dans deux jours.',
        originalPrice: 80,
        discountedPrice: 28,
        quantity: 10,
        pickupStart: futureWindow.pickupStart,
        pickupEnd: futureWindow.pickupEnd,
        imageUrls: [unsplash],
      },
    }),
    prisma.offer.create({
      data: {
        businessId: rejected.business!.id,
        categoryId: supermarche.id,
        title: 'Offre Commerce Refusé',
        description: 'Ne doit pas être réservable (commerce REJECTED).',
        originalPrice: 50,
        discountedPrice: 15,
        quantity: 10,
        pickupStart: groceryWindow.pickupStart,
        pickupEnd: groceryWindow.pickupEnd,
        imageUrls: [unsplash],
        isActive: true,
      },
    }),
    prisma.offer.create({
      data: {
        businessId: green.business!.id,
        categoryId: supermarche.id,
        title: 'Offre Commerce en attente',
        description: 'Ne doit pas être réservable (commerce PENDING).',
        originalPrice: 50,
        discountedPrice: 15,
        quantity: 10,
        pickupStart: groceryWindow.pickupStart,
        pickupEnd: groceryWindow.pickupEnd,
        imageUrls: [unsplash],
        isActive: true,
      },
    }),
    prisma.offer.create({
      data: {
        businessId: paul.business!.id,
        categoryId: restaurant.id,
        title: 'Panier sans image',
        description: 'Scénario sans image.',
        originalPrice: 60,
        discountedPrice: 22,
        quantity: 5,
        pickupStart: lunchWindow.pickupStart,
        pickupEnd: lunchWindow.pickupEnd,
        imageUrls: [],
      },
    }),
  ]);

  // Reservations across every status.
  const reservationOne = await prisma.reservation.create({
    data: {
      customerId: yassine.customer!.id,
      offerId: offers[1].id,
      quantity: 1,
      totalPrice: offers[1].discountedPrice,
      qrCode: 'BARAKA-DEMO0001',
      status: 'COLLECTED',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26),
    },
  });
  const orderOne = await prisma.order.create({
    data: {
      reservationId: reservationOne.id,
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'PAID',
      collectedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
  });
  await prisma.payment.create({
    data: {
      orderId: orderOne.id,
      amount: offers[1].discountedPrice,
      provider: 'CASH',
      transactionId: 'CASH-DEMO-0001',
      status: 'PAID',
    },
  });

  const reservationTwo = await prisma.reservation.create({
    data: {
      customerId: salma.customer!.id,
      offerId: offers[0].id,
      quantity: 2,
      totalPrice: offers[0].discountedPrice * 2,
      qrCode: 'BARAKA-DEMO0002',
      status: 'PENDING',
    },
  });
  await prisma.order.create({
    data: {
      reservationId: reservationTwo.id,
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'PENDING',
    },
  });
  await prisma.offer.update({ where: { id: offers[0].id }, data: { quantity: { decrement: 2 } } });

  const reservationThree = await prisma.reservation.create({
    data: {
      customerId: omar.customer!.id,
      offerId: offers[4].id,
      quantity: 1,
      totalPrice: offers[4].discountedPrice,
      qrCode: 'BARAKA-DEMO0003',
      status: 'CONFIRMED',
    },
  });
  const orderThree = await prisma.order.create({
    data: {
      reservationId: reservationThree.id,
      paymentMethod: 'ONLINE',
      paymentStatus: 'PAID',
    },
  });
  await prisma.payment.create({
    data: {
      orderId: orderThree.id,
      amount: offers[4].discountedPrice,
      provider: 'CMI',
      transactionId: 'CMI-DEMO-0003',
      status: 'PAID',
    },
  });
  await prisma.offer.update({ where: { id: offers[4].id }, data: { quantity: { decrement: 1 } } });

  const reservationCancelled = await prisma.reservation.create({
    data: {
      customerId: salma.customer!.id,
      offerId: offers[5].id,
      quantity: 1,
      totalPrice: offers[5].discountedPrice,
      qrCode: 'BARAKA-DEMO0004',
      status: 'CANCELLED',
    },
  });
  await prisma.order.create({
    data: {
      reservationId: reservationCancelled.id,
      paymentMethod: 'CASH_ON_PICKUP',
      paymentStatus: 'REFUNDED',
    },
  });

  const reservationRefunded = await prisma.reservation.create({
    data: {
      customerId: yassine.customer!.id,
      offerId: offers[4].id,
      quantity: 1,
      totalPrice: offers[4].discountedPrice,
      qrCode: 'BARAKA-DEMO0005',
      status: 'REFUNDED',
    },
  });
  await prisma.order.create({
    data: {
      reservationId: reservationRefunded.id,
      paymentMethod: 'ONLINE',
      paymentStatus: 'REFUNDED',
    },
  });

  // Favorites, notifications, reviews.
  await prisma.favorite.create({ data: { customerId: yassine.customer!.id, offerId: offers[0].id } });
  await prisma.favorite.create({ data: { customerId: salma.customer!.id, offerId: offers[1].id } });
  await prisma.notification.create({
    data: { customerId: yassine.customer!.id, title: 'Réservation confirmée', message: 'Votre panier est réservé.', isRead: false },
  });
  await prisma.notification.create({
    data: { customerId: salma.customer!.id, title: 'Collecte', message: 'Votre panier est prêt.', isRead: true },
  });

  await prisma.review.create({
    data: { customerId: yassine.customer!.id, businessId: relais.business!.id, rating: 5, comment: 'Excellent repas, très bon accueil et super prix !' },
  });
  await prisma.review.create({
    data: { customerId: salma.customer!.id, businessId: paul.business!.id, rating: 4, comment: 'Les viennoiseries étaient délicieuses.' },
  });
  await prisma.review.create({
    data: { customerId: omar.customer!.id, businessId: paul.business!.id, rating: 5, comment: 'Pâtisseries délicieuses.' },
  });
  await prisma.review.create({
    data: { customerId: yassine.customer!.id, businessId: atlas.business!.id, rating: 3, comment: 'Bon mais peu de choix.' },
  });

  // Finance + audit scenarios.
  await prisma.commission.create({ data: { businessId: paul.business!.id, rate: 0.1 } });
  await prisma.commission.create({ data: { businessId: relais.business!.id, rate: 0.12 } });
  await prisma.payout.create({ data: { businessId: paul.business!.id, amount: 100, status: 'PAID', processedAt: new Date() } });
  await prisma.payout.create({ data: { businessId: paul.business!.id, amount: 50, status: 'PENDING' } });
  await prisma.auditLog.create({
    data: { userId: admin.id, action: 'SEED', entity: 'Database', entityId: 'seed', details: { seeded: true } },
  });

  // Reference other cities so city filters have data.
  await prisma.city.update({ where: { id: agadir.id }, data: { name: 'Agadir' } });

  console.log('Seed completed successfully');
  console.log('Admin:    admin@baraka.ma / password123');
  console.log('Business: paul.anfa@example.com / password123');
  console.log('Staff:    member@example.com / password123 (BusinessStaff, no owned business)');
  console.log('Customer: yassine@example.com / password123');
  console.log('Customer: salma@example.com / password123');
  console.log(`Seeded: ${cities.length} cities, ${categories.length} categories, ${offers.length} offers + scenarios`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
