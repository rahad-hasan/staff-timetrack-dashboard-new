type TimeZoneOption = { label: string; value: string };

const toTimeZoneOption = (tz: string, now: Date): TimeZoneOption => {
  const offsetString =
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    })
      .formatToParts(now)
      .find((part) => part.type === "timeZoneName")?.value || "GMT+0";

  const offsetMatch = offsetString.match(/GMT([+-]\d+)(?::(\d+))?/);

  let offset = "+0";

  if (offsetMatch) {
    const hours = offsetMatch[1];
    const minutes = offsetMatch[2];
    offset = minutes && minutes !== "00" ? `${hours}:${minutes}` : hours;
  }

  const city = tz.split("/").pop()?.replace(/_/g, " ") || tz;

  return {
    label: `${offset} ${city}`,
    value: tz,
  };
};

const generateTimeZones = () => {
  const now = new Date();

  return Intl.supportedValuesOf("timeZone")
    .map((tz) => toTimeZoneOption(tz, now))
    .sort((a, b) => a.label.localeCompare(b.label));
};

export const popularTimeZoneList = generateTimeZones();

/**
 * The list option for a stored zone. The API stores the current IANA name
 * ("Asia/Kolkata"), which PostgreSQL always knows, while this list holds the
 * browser's ids, and those can be the old name of the same zone
 * ("Asia/Calcutta"). Match the exact id, then the browser's id for that zone,
 * then build an option from the stored name, so the label is never blank.
 */
export const findTimeZoneOption = (value: string): TimeZoneOption | undefined => {
  const exact = popularTimeZoneList.find((tz) => tz.value === value);
  if (exact) return exact;

  try {
    const browserId = new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
    return popularTimeZoneList.find((tz) => tz.value === browserId) ?? toTimeZoneOption(value, new Date());
  } catch {
    return undefined;
  }
};
