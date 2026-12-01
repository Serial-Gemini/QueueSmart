import { useEffect, useRef } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { regenerateQr } from "../services/queueService";

// Admin side: whenever a student joins (office.lastNumber goes up), swap in a fresh QR token
// so the code that was just scanned stops working. Mounted once for the whole admin area,
// so it works from any admin tab as long as the admin app is open.
export default function useAutoRotateQr(officeId) {
  const lastSeen = useRef(null);

  useEffect(() => {
    lastSeen.current = null;
    if (!officeId) return;
    return onSnapshot(doc(db, "offices", officeId), (snap) => {
      if (!snap.exists()) return;
      const office = snap.data();
      const n = office.lastNumber || 0;
      const prev = lastSeen.current;
      lastSeen.current = n;
      // prev === null is the first snapshot: never rotate just for opening the app.
      // A drop (queue reset) is ignored too; only a real increase means someone joined.
      if (prev !== null && n > prev && office.qrActive) {
        regenerateQr(officeId).catch((e) => console.warn("QR auto-refresh failed:", e));
      }
    });
  }, [officeId]);
}