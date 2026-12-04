const whole = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ₱2,800 for whole amounts, ₱6,399.50 when there are centavos.
export const formatPeso = (n: number) => (Math.round(n * 100) % 100 === 0 ? whole : cents).format(n);

export const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
