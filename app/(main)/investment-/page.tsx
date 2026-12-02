import { permanentRedirect } from "next/navigation";

/** Old Tower address, already shared before the page moved to /investment. */
export default function OldInvestmentAddress() {
  permanentRedirect("/investment");
}
