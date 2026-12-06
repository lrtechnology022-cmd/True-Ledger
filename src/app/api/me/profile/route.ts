import { NextResponse } from "next/server";
import { getIndex, getUser, handle, HttpError, normMobile, pub, readJson, requireUser, saveIndex, saveUser, serial, str } from "@/lib/auth";

/** Name, mobile number and photo: shown on the user's profile and to the Super admin. */
export const PATCH = handle(async (req: Request) => {
  const me = await requireUser(req);
  const b = await readJson<{ name?: string; mobile?: string; photo?: string }>(req);
  const u = await serial(async () => {
    const x = (await getUser(me.id))!;
    if (b.name !== undefined) { const n = str(b.name, 80); if (n.length < 2) throw new HttpError(400, "Please enter your name."); x.name = n; }
    if (b.photo !== undefined) {
      if (b.photo && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.photo) || b.photo.length > 90000)) throw new HttpError(400, "Could not use that image.");
      x.photo = b.photo || undefined;
    }
    if (b.mobile !== undefined && str(b.mobile)) {
      const m = normMobile(b.mobile);
      if (!m) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number.");
      if (m !== x.mobile) {
        const idx = await getIndex();
        if (idx[m] && idx[m] !== x.id) throw new HttpError(409, "Another account uses this mobile number.");
        if (x.mobile && idx[x.mobile] === x.id) delete idx[x.mobile];
        idx[m] = x.id; x.mobile = m;
        await saveIndex(idx);
      }
    }
    await saveUser(x);
    return x;
  });
  return NextResponse.json({ user: pub(u) });
});
