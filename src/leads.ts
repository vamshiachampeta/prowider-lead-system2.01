
import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { allocateLead } from "./allocation";

const router = Router();

const leadSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  mobile: z.string().trim().regex(/^[0-9]{10}$/),
  city: z.string().trim().min(2).max(100),
  serviceId: z.enum([
    "service-1",
    "service-2",
    "service-3",
  ]),
  description: z.string().trim().min(5).max(2000),
});

router.post("/", async (req, res) => {
  const validation = leadSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Please provide valid enquiry details.",
      errors: validation.error.flatten(),
    });
  }

  const data = validation.data;

  try {
    // Save the enquiry first.
    const lead = await prisma.lead.create({
      data: {
        customerName: data.customerName,
        mobile: data.mobile,
        city: data.city,
        serviceId: data.serviceId,
        description: data.description,
        status: "PENDING_ALLOCATION",
      },
    });

    try {
      // Automatically allocate the lead.
      const allocation = await allocateLead(
        lead.id,
        lead.serviceId
      );

      // Notify connected dashboards.
      if (allocation.success) {
        req.app.locals.io.emit("lead:allocated", {
          leadId: lead.id,
          serviceId: lead.serviceId,
          assignedProviders:
            allocation.assignedProviders,
        });
      } else {
        req.app.locals.io.emit("lead:pending", {
          leadId: lead.id,
          reason: allocation.reason,
        });
      }

      return res.status(201).json({
        success: true,
        message: allocation.success
          ? "Enquiry submitted and distributed successfully."
          : "Enquiry saved but allocation is pending.",
        leadId: lead.id,
        allocation,
      });
    } catch (allocationError) {
      console.error(
        "Lead allocation error:",
        allocationError
      );

      const reason =
        "Allocation temporarily failed. Please retry.";

      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          status: "PENDING_ALLOCATION",
          pendingReason: reason,
        },
      });

      return res.status(202).json({
        success: true,
        message: "Enquiry saved. Allocation is pending.",
        leadId: lead.id,
        allocation: {
          success: false,
          status: "PENDING_ALLOCATION",
          reason,
          assignedProviders: [],
        },
      });
    }
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message:
          "This mobile number has already submitted an enquiry for this service.",
      });
    }

    console.error("Lead submission error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit enquiry. Please try again.",
    });
  }
});

export default router;