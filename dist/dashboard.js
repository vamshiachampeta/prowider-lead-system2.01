"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = require("./prisma");
const router = (0, express_1.Router)();
function getMonthKey() {
    return new Date().toISOString().slice(0, 7);
}
router.get("/providers/dashboard", async (req, res) => {
    try {
        const monthKey = getMonthKey();
        const providers = await prisma_1.prisma.provider.findMany({
            orderBy: {
                id: "asc",
            },
            include: {
                services: {
                    include: {
                        service: true,
                    },
                },
                quotas: {
                    where: {
                        monthKey,
                    },
                },
                assignments: {
                    orderBy: {
                        createdAt: "desc",
                    },
                    include: {
                        lead: {
                            include: {
                                service: true,
                            },
                        },
                    },
                },
            },
        });
        const result = providers.map((provider) => {
            const quota = provider.quotas[0];
            const assignedCount = quota?.assignedCount ?? 0;
            const monthlyQuota = quota?.quota ?? provider.monthlyQuota;
            return {
                id: provider.id,
                name: provider.name,
                isActive: provider.active,
                services: provider.services.map((item) => item.service.name),
                monthlyQuota,
                leadsReceived: assignedCount,
                remainingQuota: Math.max(0, monthlyQuota - assignedCount),
                leads: provider.assignments.map((assignment) => ({
                    id: assignment.lead.id,
                    customerName: assignment.lead.customerName,
                    mobile: assignment.lead.mobile,
                    city: assignment.lead.city,
                    service: assignment.lead.service.name,
                    description: assignment.lead.description,
                    receivedAt: assignment.createdAt,
                })),
            };
        });
        return res.json({
            success: true,
            providers: result,
        });
    }
    catch (error) {
        console.error("Dashboard error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to load provider dashboard.",
        });
    }
});
exports.default = router;
//# sourceMappingURL=dashboard.js.map