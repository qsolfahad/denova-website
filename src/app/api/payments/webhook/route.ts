import { FieldValue } from "firebase-admin/firestore";
import { NextResponse, type NextRequest } from "next/server";
import { db, isBackendConfigured } from "@/server/firebase-admin";
import { onlineProvider } from "@/server/payments";

/** Called by the payment gateway, not by browsers. Answers 501 until an adapter is registered. */
export async function POST(req: NextRequest) {
  const provider = onlineProvider();
  if (!provider || !isBackendConfigured()) return NextResponse.json({ error: "Not configured" }, { status: 501 });

  const event = await provider.verifyWebhook(await req.text(), req.headers);
  if (!event) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  const ref = db().collection("orders").doc(event.orderNumber);
  const accepted = await db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return false;
    if (event.status === "paid" && event.amount !== snap.data()!.total) return false;
    // A late "failed" message must not undo a completed payment.
    if (event.status === "failed" && snap.data()!.paymentStatus === "paid") return true;
    tx.update(ref, { paymentStatus: event.status, paymentReference: event.reference, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
  return NextResponse.json({ ok: accepted }, { status: accepted ? 200 : 422 });
}
