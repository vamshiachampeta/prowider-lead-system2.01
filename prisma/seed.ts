
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const services = [
    { id: "service-1", name: "Service 1" },
    { id: "service-2", name: "Service 2" },
    { id: "service-3", name: "Service 3" },
  ];

  for (const service of services) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: { name: service.name },
      create: service,
    });

    await prisma.allocationState.upsert({
      where: { serviceId: service.id },
      update: {},
      create: {
        serviceId: service.id,
        rotationIndex: 0,
      },
    });
  }

  const providerServices: Record<number, string[]> = {
    1: ["service-1", "service-3"],
    2: ["service-1", "service-3"],
    3: ["service-1", "service-3"],
    4: ["service-1", "service-3"],
    5: ["service-2", "service-3"],
    6: ["service-2", "service-3"],
    7: ["service-2", "service-3"],
    8: ["service-2", "service-3"],
  };

  for (let i = 1; i <= 8; i++) {
    const providerId = `provider-${i}`;

    await prisma.provider.upsert({
      where: { id: providerId },
      update: {
        name: `Provider ${i}`,
        monthlyQuota: 10,
      },
      create: {
        id: providerId,
        name: `Provider ${i}`,
        monthlyQuota: 10,
      },
    });

    await prisma.subscription.upsert({
      where: { providerId },
      update: {},
      create: {
        providerId,
        status: "INACTIVE",
      },
    });

    for (const serviceId of providerServices[i]) {
      await prisma.providerService.upsert({
        where: {
          providerId_serviceId: {
            providerId,
            serviceId,
          },
        },
        update: {},
        create: {
          providerId,
          serviceId,
        },
      });
    }
  }

  console.log("Successfully created 3 services and 8 providers!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });