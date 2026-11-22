const pad = number => String(number).padStart(2, "0");

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value) {
  const [year, month, day] = String(value).split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

// The model takes a month and a weekday. The 2015 DOT dataset numbers weekdays
// 1 (Monday) to 7 (Sunday). Check this against your Python code if results look off.
export function modelFieldsFromDate(value) {
  const date = parseISODate(value);
  if (!date) return {};
  const day = date.getDay();
  return { MONTH: date.getMonth() + 1, DAY_OF_WEEK: day === 0 ? 7 : day };
}

export function describeDate(value) {
  const date = parseISODate(value);
  if (!date) return { day: "—", monthYear: "", weekday: "Select a date" };

  return {
    day: String(date.getDate()),
    monthYear: `${date.toLocaleDateString("en-GB", { month: "short" })}’${String(
      date.getFullYear()
    ).slice(2)}`,
    weekday: date.toLocaleDateString("en-GB", { weekday: "long" })
  };
}