"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.allocateLead = allocateLead;
const client_1 = require("@prisma/client");
const prisma_1 = require("./prisma");
const allocationRules = {
    "service-1": {
        mandatory: ["provider-1"],
        rotation: ["provider-2", "provider-3", "provider-4"],
        rotatingCount: 2,
    },
    "service-2": {
        mandatory: ["provider-5"],
        rotation: ["provider-6", "provider-7", "provider-8"],
        rotatingCount: 2,
    },
    "service-3": {
        mandatory: ["provider-1", "provider-4"],
        rotation: [
            "provider-2",
            "provider-3",
            "provider-5",
            "provider-6",
            "provider-7",
            "provider-8",
        ],
        rotatingCount: 1,
    },
};
function getMonthKey() {
    return new Date().toISOString().slice(0, 7);
}
async function allocateInsideTransaction(tx, leadId, serviceId) {
    const rule = allocationRules[serviceId];
    if (!rule) {
        throw new Error("Invalid service.");
    }
    const monthKey = getMonthKey();
    // Ensure that this service has a rotation state.
    await tx.allocationState.upsert({
        where: { serviceId },
        create: {
            serviceId,
            rotationIndex: 0,
        },
        update: {},
    });
    // Lock the rotation state so simultaneous requests
    // for this service do not use the same rotation position.
    await tx.$queryRaw `
    SELECT "serviceId"
    FROM "AllocationState"
    WHERE "serviceId" = ${serviceId}
    FOR UPDATE
  `;
    const state = await tx.allocationState.findUniqueOrThrow({
        where: { serviceId },
    });
    // Find active providers eligible for this service.
    const providerIds = [
        ...rule.mandatory,
        ...rule.rotation,
    ];
    const providers = await tx.provider.findMany({
        where: {
            id: { in: providerIds },
            active: true,
            services: {
                some: { serviceId },
            },
        },
    });
    const providerMap = new Map(providers.map((provider) => [provider.id, provider]));
    // Mandatory providers must be available.
    for (const providerId of rule.mandatory) {
        if (!providerMap.has(providerId)) {
            const reason = `Mandatory provider ${providerId} is inactive or not eligible for this service.`;
            await tx.lead.update({
                where: { id: leadId },
                data: {
                    status: "PENDING_ALLOCATION",
                    pendingReason: reason,
                },
            });
            return {
                success: false,
                status: "PENDING_ALLOCATION",
                reason,
                assignedProviders: [],
            };
        }
    }
    // Create this month's quota records if they do not exist.
    const quotaMap = new Map();
    for (const provider of providers) {
        const quota = await tx.providerMonthlyQuota.upsert({
            where: {
                providerId_monthKey: {
                    providerId: provider.id,
                    monthKey,
                },
            },
            create: {
                providerId: provider.id,
                monthKey,
                quota: provider.monthlyQuota,
                assignedCount: 0,
            },
            update: {},
        });
        quotaMap.set(provider.id, {
            quota: quota.quota,
            assignedCount: quota.assignedCount,
        });
    }
    // Check mandatory providers' monthly quotas.
    for (const providerId of rule.mandatory) {
        const quota = quotaMap.get(providerId);
        if (!quota || quota.assignedCount >= quota.quota) {
            const reason = `Mandatory provider ${providerId} has exhausted their monthly quota.`;
            await tx.lead.update({
                where: { id: leadId },
                data: {
                    status: "PENDING_ALLOCATION",
                    pendingReason: reason,
                },
            });
            return {
                success: false,
                status: "PENDING_ALLOCATION",
                reason,
                assignedProviders: [],
            };
        }
    }
    // Select rotating providers fairly.
    const selected = [];
    let lastSelectedIndex = -1;
    for (let i = 0; i < rule.rotation.length; i++) {
        const index = (state.rotationIndex + i) % rule.rotation.length;
        const providerId = rule.rotation[index];
        const quota = quotaMap.get(providerId);
        if (!quota || quota.assignedCount >= quota.quota) {
            continue;
        }
        selected.push(providerId);
        lastSelectedIndex = index;
        if (selected.length === rule.rotatingCount) {
            break;
        }
    }
    // Do not assign fewer than the required three providers.
    if (selected.length !== rule.rotatingCount) {
        const reason = "Not enough eligible providers with available monthly quota.";
        await tx.lead.update({
            where: { id: leadId },
            data: {
                status: "PENDING_ALLOCATION",
                pendingReason: reason,
            },
        });
        return {
            success: false,
            status: "PENDING_ALLOCATION",
            reason,
            assignedProviders: [],
        };
    }
    const allProviders = [
        ...rule.mandatory,
        ...selected,
    ];
    // Reserve quota for every selected provider.
    for (const providerId of allProviders) {
        const quota = quotaMap.get(providerId);
        if (!quota) {
            throw new Error(`Quota record missing: ${providerId}`);
        }
        const updated = await tx.providerMonthlyQuota.updateMany({
            where: {
                providerId,
                monthKey,
                assignedCount: {
                    lt: quota.quota,
                },
            },
            data: {
                assignedCount: {
                    increment: 1,
                },
            },
        });
        if (updated.count !== 1) {
            throw new Error(`Quota reservation failed for ${providerId}.`);
        }
    }
    // Create one assignment and notification per provider.
    for (const providerId of allProviders) {
        const assignment = await tx.leadAssignment.create({
            data: {
                leadId,
                providerId,
                monthKey,
            },
        });
        await tx.notification.create({
            data: {
                assignmentId: assignment.id,
                status: "PENDING",
            },
        });
    }
    // Move the rotation position forward.
    await tx.allocationState.update({
        where: { serviceId },
        data: {
            rotationIndex: (lastSelectedIndex + 1) % rule.rotation.length,
        },
    });
    // Mark the enquiry as successfully allocated.
    await tx.lead.update({
        where: { id: leadId },
        data: {
            status: "ALLOCATED",
            pendingReason: null,
        },
    });
    return {
        success: true,
        status: "ALLOCATED",
        assignedProviders: allProviders,
    };
}
async function allocateLead(leadId, serviceId) {
    for (let attempt = 1; attempt <= 5; attempt++) {
        try {
            return await prisma_1.prisma.$transaction(async (tx) => {
                return allocateInsideTransaction(tx, leadId, serviceId);
            }, {
                isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable,
                maxWait: 10000,
                timeout: 20000,
            });
        }
        catch (error) {
            const retryable = error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
                error.code === "P2034";
            if (retryable && attempt < 5) {
                await new Promise((resolve) => setTimeout(resolve, attempt * 200));
                continue;
            }
            throw error;
        }
    }
    throw new Error("Allocation failed after five attempts.");
}
//# sourceMappingURL=allocation.js.map