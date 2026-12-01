import { useEffect, useState } from "react";
import { doc, collection, query, where, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

// Admin side. Students can't read other people's tickets, so the office document carries the
// public numbers they see. This hook keeps those numbers equal to what is really in the queue:
//   servingNumber  -> the ticket being served right now (null when nobody is)
//   waitingCount   -> how many tickets are still waiting
//   waitingNs      -> queue positions (n) of the waiting tickets, so each student's "people ahead" is exact
// It reacts to EVERY change (complete, skip, cancel by admin, cancel by the student, call next...)
// and only writes when something actually differs, so it can't loop.
export default function useSyncQueueStats(officeId) {
  const [office, setOffice] = useState(null);
  const [loaded, setLoaded] = useState(null); // { session, list } once the first server snapshot arrives
  const session = office?.session || 0;
  const exists = !!office;

  useEffect(() => {
    setOffice(null);
    setLoaded(null);
    if (!officeId) return;
    return onSnapshot(
      doc(db, "offices", officeId),
      (s) => setOffice(s.exists() ? { id: s.id, ...s.data() } : null),
      () => {}
    );
  }, [officeId]);

  useEffect(() => {
    setLoaded(null);
    if (!officeId || !exists) return;
    const q = query(collection(db, "offices", officeId, "tickets"), where("session", "==", session));
    return onSnapshot(
      q,
      (snap) => {
        if (snap.metadata.fromCache) return; // never reconcile against incomplete data
        setLoaded({ session, list: snap.docs.map((d) => d.data()) });
      },
      () => {}
    );
  }, [officeId, session, exists]);

  useEffect(() => {
    if (!office || !loaded || loaded.session !== session) return;
    const waiting = loaded.list.filter((t) => t.status === "waiting").sort((a, b) => a.n - b.n);
    const serving = loaded.list.find((t) => t.status === "serving") || null;

    const desired = {
      waitingNs: waiting.map((t) => t.n),
      waitingCount: waiting.length,
      servingNumber: serving ? serving.number : null,
    };
    if (serving) desired.servingN = serving.n;

    const changed = Object.keys(desired).some(
      (k) => JSON.stringify(desired[k]) !== JSON.stringify(office[k] ?? (k === "servingNumber" ? null : undefined))
    );
    if (changed) updateDoc(doc(db, "offices", office.id), desired).catch((e) => console.warn("Queue stats sync failed:", e));
  }, [office, loaded, session]);
}