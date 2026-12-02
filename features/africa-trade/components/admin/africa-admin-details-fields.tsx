"use client";

import { useId } from "react";
import { INCOTERMS } from "@/lib/validation/lead";
import { AFRICA_TRADE_CURRENCIES } from "../../lib/money";
import { parseTierLines, type AfricaAdminDetails } from "./africa-admin-details";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-[#f8fafc] px-3 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100";

/**
 * Africa Trade trade-terms section of the admin product form. Every field is
 * optional: an empty field is stored as "not stated" and hidden publicly.
 */
export function AfricaAdminDetailsFields({
  value,
  onChange,
}: {
  value: AfricaAdminDetails;
  onChange: (next: AfricaAdminDetails) => void;
}) {
  const id = useId();
  const set = (key: keyof AfricaAdminDetails) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      onChange({ ...value, [key]: event.target.value });
  const tierCheck = parseTierLines(value.priceTiers);

  const field = (key: keyof AfricaAdminDetails, label: string, input: React.ReactNode, hint?: string) => (
    <div className="space-y-1.5">
      <label htmlFor={`${id}-${key}`} className="text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </label>
      {input}
      {hint ? <p className="text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  );

  return (
    <fieldset className="space-y-3.5 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <legend className="px-1 text-xs font-bold text-slate-800 dark:text-slate-200">
        Africa Trade details <span className="font-normal text-slate-500">(optional — leave blank if not provided)</span>
      </legend>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {field(
          "currency",
          "Price currency",
          <select id={`${id}-currency`} value={value.currency} onChange={set("currency")} className={`${inputClass} h-11`}>
            <option value="">Not stated</option>
            {AFRICA_TRADE_CURRENCIES.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>,
        )}
        {field(
          "priceUnit",
          "Price unit",
          <input id={`${id}-priceUnit`} value={value.priceUnit} onChange={set("priceUnit")} placeholder="e.g. kg" className={`${inputClass} h-11`} maxLength={40} />,
        )}
        {field(
          "availability",
          "Availability",
          <select id={`${id}-availability`} value={value.availability} onChange={set("availability")} className={`${inputClass} h-11`}>
            <option value="">Not stated</option>
            <option value="IN_STOCK">In stock</option>
            <option value="MADE_TO_ORDER">Made to order</option>
            <option value="SEASONAL">Seasonal</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
          </select>,
        )}
      </div>

      {field(
        "priceTiers",
        "Volume price tiers (supplier-supplied)",
        <textarea id={`${id}-priceTiers`} value={value.priceTiers} onChange={set("priceTiers")} rows={3} placeholder={"500-1999: 2.45\n2000+: 2.10"} className={`${inputClass} py-2`} />,
        tierCheck.invalidLines.length
          ? `Line(s) ${tierCheck.invalidLines.join(", ")} can't be read and will be skipped. Use "min-max: price" or "min+: price".`
          : "One tier per line, in the currency above. Tiers are shown only when a currency is set.",
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {field(
          "leadTimeDays",
          "Lead time (days)",
          <input id={`${id}-leadTimeDays`} type="number" min={1} max={365} value={value.leadTimeDays} onChange={set("leadTimeDays")} className={`${inputClass} h-11`} />,
        )}
        {field(
          "supplyCapacity",
          "Supply capacity",
          <input id={`${id}-supplyCapacity`} value={value.supplyCapacity} onChange={set("supplyCapacity")} placeholder="e.g. 200 metric tons / month" className={`${inputClass} h-11`} maxLength={200} />,
        )}
        {field(
          "hsCode",
          "HS code",
          <input id={`${id}-hsCode`} value={value.hsCode} onChange={set("hsCode")} placeholder="e.g. 0901.11" className={`${inputClass} h-11`} maxLength={12} />,
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {field(
          "incoterms",
          "Incoterms offered",
          <input id={`${id}-incoterms`} value={value.incoterms} onChange={set("incoterms")} placeholder="e.g. FOB, CIF" className={`${inputClass} h-11`} />,
          `Accepted: ${INCOTERMS.join(", ")}`,
        )}
        {field(
          "loadingPort",
          "Port of loading",
          <input id={`${id}-loadingPort`} value={value.loadingPort} onChange={set("loadingPort")} placeholder="e.g. Mombasa" className={`${inputClass} h-11`} maxLength={120} />,
        )}
        {field(
          "samplesAvailable",
          "Samples",
          <select id={`${id}-samplesAvailable`} value={value.samplesAvailable} onChange={set("samplesAvailable")} className={`${inputClass} h-11`}>
            <option value="">Not stated</option>
            <option value="yes">Samples available</option>
            <option value="no">No samples</option>
          </select>,
        )}
      </div>

      {field(
        "packaging",
        "Packaging",
        <input id={`${id}-packaging`} value={value.packaging} onChange={set("packaging")} placeholder="e.g. 60 kg jute bags" className={`${inputClass} h-11`} maxLength={500} />,
      )}

      {field(
        "certifications",
        "Certifications",
        <textarea id={`${id}-certifications`} value={value.certifications} onChange={set("certifications")} rows={2} placeholder={"Organic (EU) | Ecocert\nHACCP | SGS | verified"} className={`${inputClass} py-2`} />,
        'One per line: "Name | Issuer". Add "| verified" only after you have checked the certificate yourself; otherwise it is shown as supplier-declared.',
      )}

      {field(
        "images",
        "Extra gallery images",
        <textarea id={`${id}-images`} value={value.images} onChange={set("images")} rows={2} placeholder="https://… (one URL per line)" className={`${inputClass} py-2`} />,
      )}
    </fieldset>
  );
}
