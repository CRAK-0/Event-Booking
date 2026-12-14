import type { Request, Response } from "express";
import { createBookingSchema } from "../schemas/bookingSchema.js";
import { insertBooking } from "../services/bookingService.js";
import { AppError } from "../errors/AppError.js";

export const createBooking = async (req: Request, res: Response) => {
  try {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ issues: parsed.error.issues });

    const booking = await insertBooking(req.user!.userId, parsed.data);
    return res.status(201).json({ data: booking });
  } catch (err) {
    if (err instanceof AppError) {
      if (err.code === "PENDING_EXISTS")
        return res.status(409).json({ message: "THE PENDING BOOKING EXISTS" });
      if (err.code === "INSUFFICIENT_TICKETS")
        return res.status(409).json({ message: "INSUFFICIENT TICKETS" });
    }
    console.error(err);
    return res
      .status(500)
      .json({ message: "Some Error happened during booking the ticket" });
  }
};
