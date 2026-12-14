import { pool } from "../db.js";
import { AppError } from "../errors/AppError.js";

export const insertBooking = async (
  userId: string,
  data: {
    event_id: number;
    items: { ticket_category_id: number; quantity: number }[];
  },
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // TODO: idempotency check
    const result = await client.query(
      "SELECT id FROM bookings WHERE user_id = $1 AND event_id = $2 AND status = 'PENDING_PAYMENT' ",
      [userId, data.event_id],
    );
    if (result.rows.length > 0) {
      throw new AppError("PENDING_EXISTS", "PENDING_EXISTS");
    }
    // TODO: loop items → atomic UPDATE
    const resolvedItems = [];
    let totalAmountPaise = 0;
    for (const item of data.items) {
      const updateResult = await client.query(
        "UPDATE ticket_categories SET available_quantity = available_quantity - $1 WHERE id = $2 AND available_quantity >= $1 RETURNING price_paise, name, available_quantity",
        [item.quantity, item.ticket_category_id],
      );
      if (updateResult.rowCount === 0) {
        throw new AppError("INSUFFICIENT_TICKETS", "INSUFFICIENT_TICKETS");
      }

      const { price_paise, name } = updateResult.rows[0];
      resolvedItems.push({
        ticket_category_id: item.ticket_category_id,
        name: name,
        quantity: item.quantity,
        unit_price_paise: price_paise,
      });
      totalAmountPaise += price_paise * item.quantity;
    }
    // TODO: INSERT bookings
    const insertResult = await client.query(
      "INSERT INTO bookings (user_id, event_id, total_amount_paise, expires_at)VALUES ($1, $2, $3, now() + interval '10 minutes') RETURNING id, expires_at",
      [userId, data.event_id, totalAmountPaise],
    );
    const bookingRow = insertResult.rows[0];
    // TODO: INSERT booking_items
    for (const ri of resolvedItems) {
      await client.query(
        "INSERT INTO booking_items (booking_id, ticket_category_id, quantity, unit_price_paise) VALUES ($1, $2, $3, $4)",
        [
          bookingRow.id,
          ri.ticket_category_id,
          ri.quantity,
          ri.unit_price_paise,
        ],
      );
    }

    await client.query("COMMIT");
    return {
      /* booking summary */

      booking_id: bookingRow.id,
      status: "PENDING_PAYMENT",
      expires_at: bookingRow.expires_at,
      total_amount_paise: totalAmountPaise,
      items: resolvedItems.map((ri) => ({
        ticket_category_id: ri.ticket_category_id,
        quantity: ri.quantity,
        unit_price_paise: ri.unit_price_paise,
        name: ri.name,
      })),
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};
