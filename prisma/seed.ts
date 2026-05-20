import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, PublicationStatus, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function seedAdmin(): Promise<{ id: string }> {
  const name = process.env.ADMIN_SEED_NAME ?? "Site Admin";
  const email = process.env.ADMIN_SEED_EMAIL ?? "admin@shilohholiness.org";
  const password = process.env.ADMIN_SEED_PASSWORD ?? "ChangeMeNow123!";
  const passwordHash = await bcrypt.hash(password, 12);

  return prisma.user.upsert({
    where: { email },
    update: {
      name,
      role: UserRole.SUPER_ADMIN,
      isActive: true
    },
    create: {
      name,
      email,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true
    },
    select: {
      id: true
    }
  });
}

async function seedSettings(adminId: string): Promise<void> {
  const settings = [
    {
      key: "site.identity",
      value: {
        name: "Shiloh Holiness Global Ministry",
        tagline: "Walking in Holiness, Reaching the Nations",
        establishedYear: "2007"
      },
      description: "Global church identity and footer metadata."
    },
    {
      key: "site.hero",
      value: {
        eyebrow: "Welcome to",
        headline: "Shiloh Holiness Global Ministry",
        highlight: "Holiness",
        subtitle:
          "A community rooted in faith, love, and the Word of God where every soul finds belonging, every life finds purpose, and every heart finds peace.",
        primaryButtonText: "Join a Service",
        secondaryButtonText: "Learn More"
      },
      description: "Homepage hero content."
    },
    {
      key: "site.about",
      value: {
        heading: "A Place of Holiness, Hope & Healing",
        paragraph1:
          "Shiloh Holiness Global Ministry is a Christ-centered church dedicated to worshipping God in spirit and in truth.",
        paragraph2:
          "We believe that every person is uniquely created by God with a purpose.",
        verse: "I can do all things through Christ who strengthens me.",
        verseReference: "Philippians 4:13"
      },
      description: "About section and scripture card."
    },
    {
      key: "site.contact",
      value: {
        address: "123 Faith Avenue, Nairobi, Kenya",
        phone: "+254 700 000 000",
        email: "info@shilohholiness.org",
        mapUrl: "https://maps.google.com/?q=Nairobi+Kenya",
        weekdayHours: "Mon - Fri: 9:00 AM - 5:00 PM",
        weekendHours: "Saturday: 10:00 AM - 2:00 PM"
      },
      description: "Public contact information."
    },
    {
      key: "site.feature_flags",
      value: {
        websiteLive: true,
        sermonArchivePublic: true,
        prayerRequestFormEnabled: true,
        eventRegistrationEnabled: true,
        maintenanceMode: false
      },
      description: "Operational site feature flags."
    },
    {
      key: "site.giving",
      value: {
        mpesaPaybill: "000000",
        mpesaAccount: "SHILOH",
        tagline:
          "Your generosity fuels missions, community outreach, and the work of God in our city and beyond."
      },
      description: "Giving and M-Pesa public configuration."
    },
    {
      key: "site.social",
      value: {
        facebookUrl: "https://facebook.com/shilohholiness",
        youtubeUrl: "https://youtube.com/shilohholiness",
        instagramUrl: "https://instagram.com/shilohholiness",
        whatsappUrl: ""
      },
      description: "Public social media links."
    },
    {
      key: "site.seo",
      value: {
        title: "Shiloh Holiness Global Ministry",
        description:
          "A Christ-centered church in Nairobi, Kenya, reaching the nations through prayer, worship, and the Word of God."
      },
      description: "SEO metadata."
    }
  ];

  for (const setting of settings) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {
        value: setting.value,
        description: setting.description,
        updatedById: adminId
      },
      create: {
        key: setting.key,
        value: setting.value,
        description: setting.description,
        createdById: adminId,
        updatedById: adminId
      }
    });
  }
}

async function seedServices(adminId: string): Promise<void> {
  const count = await prisma.service.count();
  if (count > 0) {
    return;
  }

  await prisma.service.createMany({
    data: [
      {
        day: "Sunday",
        name: "Morning Worship",
        time: "9:00 AM",
        description: "Intimate worship and the Word, perfect for families and first-time visitors.",
        sortOrder: 1,
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      },
      {
        day: "Sunday",
        name: "Main Worship Service",
        time: "11:00 AM",
        description: "Our flagship Sunday celebration with vibrant praise and powerful preaching.",
        sortOrder: 2,
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      },
      {
        day: "Wednesday",
        name: "Prayer & Fasting",
        time: "6:30 PM",
        description: "A midweek gathering devoted to intercession and seeking the face of God.",
        sortOrder: 3,
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      },
      {
        day: "Friday",
        name: "Bible Study",
        time: "7:00 PM",
        description: "In-depth, verse-by-verse teaching that equips believers for everyday life in Christ.",
        sortOrder: 4,
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      }
    ]
  });
}

async function seedEvents(adminId: string): Promise<void> {
  const count = await prisma.event.count();
  if (count > 0) {
    return;
  }

  await prisma.event.createMany({
    data: [
      {
        title: "Prayer & Revival Night",
        startsAt: new Date("2026-06-04T19:00:00+03:00"),
        location: "Main Sanctuary",
        description: "An evening of extended worship and powerful intercession for our nation and the nations.",
        badge: "Special",
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      },
      {
        title: "Youth Sunday Service",
        startsAt: new Date("2026-06-14T09:00:00+03:00"),
        location: "Sanctuary",
        description: "Young people lead the service and call the next generation into purpose.",
        badge: "Monthly",
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      }
    ]
  });
}

async function seedSermons(adminId: string): Promise<void> {
  const recent = await prisma.sermonCategory.upsert({
    where: { slug: "recent" },
    update: { name: "Recent", sortOrder: 1 },
    create: { name: "Recent", slug: "recent", sortOrder: 1 }
  });

  await prisma.sermonCategory.upsert({
    where: { slug: "series" },
    update: { name: "Series", sortOrder: 2 },
    create: { name: "Series", slug: "series", sortOrder: 2 }
  });

  await prisma.sermonCategory.upsert({
    where: { slug: "topical" },
    update: { name: "Topical", sortOrder: 3 },
    create: { name: "Topical", slug: "topical", sortOrder: 3 }
  });

  const count = await prisma.sermon.count();
  if (count > 0) {
    return;
  }

  await prisma.sermon.createMany({
    data: [
      {
        title: "Walking in the Spirit Daily",
        speaker: "Senior Pastor",
        preachedAt: new Date("2026-05-03T11:00:00+03:00"),
        durationSeconds: 2520,
        categoryId: recent.id,
        description: "What it means to be led by the Holy Spirit in every area of life.",
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      },
      {
        title: "The Power of Surrendered Prayer",
        speaker: "Senior Pastor",
        preachedAt: new Date("2026-04-26T11:00:00+03:00"),
        durationSeconds: 2280,
        categoryId: recent.id,
        description: "How surrender unlocks heaven's response to our deepest needs.",
        publicationStatus: PublicationStatus.PUBLISHED,
        createdById: adminId,
        updatedById: adminId
      }
    ]
  });
}

async function seedTestimonials(adminId: string): Promise<void> {
  const count = await prisma.testimonial.count();
  if (count > 0) {
    return;
  }

  await prisma.testimonial.createMany({
    data: [
      {
        authorName: "Grace M.",
        memberSince: "2019",
        text:
          "I walked into Shiloh broken and lost. Through the prayers of this family, God restored my marriage, my health, and my hope.",
        publicationStatus: PublicationStatus.PUBLISHED,
        approvedById: adminId,
        createdById: adminId,
        updatedById: adminId
      },
      {
        authorName: "David K.",
        memberSince: "2022",
        text:
          "The Bible teaching here transformed how I read Scripture. God's Word is alive.",
        publicationStatus: PublicationStatus.PUBLISHED,
        approvedById: adminId,
        createdById: adminId,
        updatedById: adminId
      }
    ]
  });
}

async function seedLeaders(adminId: string): Promise<void> {
  const count = await prisma.leader.count();
  if (count > 0) {
    return;
  }

  await prisma.leader.create({
    data: {
      name: "Bishop Paul Oyare",
      title: "Senior Pastor",
      bio:
        "Our Senior Pastor leads Shiloh with a heart burning for God's presence and a deep passion for souls.",
      ministryArea: "Preaching & Vision",
      sortOrder: 1,
      publicationStatus: PublicationStatus.PUBLISHED,
      createdById: adminId,
      updatedById: adminId
    }
  });
}

async function main(): Promise<void> {
  const admin = await seedAdmin();
  await seedSettings(admin.id);
  await seedServices(admin.id);
  await seedEvents(admin.id);
  await seedSermons(admin.id);
  await seedTestimonials(admin.id);
  await seedLeaders(admin.id);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown seed error";
    process.stderr.write(`Seed failed: ${message}\n`);
    await prisma.$disconnect();
    process.exit(1);
  });
