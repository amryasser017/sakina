import { cookies } from "next/headers";
import { COOKIE, validPass } from "@/lib/auth";
import Companion from "./companion";
import Gate from "./gate";

export default async function Page() {
  return validPass((await cookies()).get(COOKIE)?.value) ? <Companion /> : <Gate />;
}
