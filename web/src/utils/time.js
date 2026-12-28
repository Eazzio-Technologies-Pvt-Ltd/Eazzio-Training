export function formatIstAndLocal(utcIsoString) {
  if (!utcIsoString) return { ist: 'TBD', local: 'TBD', showLocal: false };
  const date = new Date(utcIsoString);
  if (Number.isNaN(date.getTime())) return { ist: 'TBD', local: 'TBD', showLocal: false };

  const ist = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(date);

  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const local = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: localTz,
  }).format(date);

  return {
    ist: `${ist} IST`,
    local: `${local} (${localTz})`,
    showLocal: localTz !== 'Asia/Kolkata' && localTz !== 'Asia/Calcutta',
  };
}

export function formatInr(pricePaise) {
  if (typeof pricePaise !== 'number') return '—';
  const rupees = pricePaise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}
