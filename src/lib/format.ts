export function formatPrice(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '—';
  const sign = cents < 0 ? '-' : '';
  const npr = Math.abs(cents) / 100;
  const formatted =
    cents % 100 === 0
      ? Math.round(npr).toLocaleString('en-NP')
      : npr.toLocaleString('en-NP', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  return `${sign}NPR ${formatted}`;
}

export function formatCondition(condition: string): string {
  switch (condition) {
    case 'new':
      return 'New Edition';
    case 'like_new':
      return 'Used · Like New';
    case 'good':
      return 'Used · Good';
    case 'acceptable':
      return 'Used · Acceptable';
    default:
      return condition;
  }
}

export function formatAcademicLevel(level: string): string {
  switch (level) {
    case 'plus_two':
      return '+2 / High School';
    case 'bachelors':
      return "Bachelor's Degree";
    case 'masters':
      return "Master's & Research";
    case 'entrance':
      return 'Entrance & Loksewa';
    case 'general':
      return 'General Reading';
    default:
      return level;
  }
}

export function formatSellingMethod(method: string): string {
  switch (method) {
    case 'instant_purchase':
      return 'Instant Purchase';
    case 'consignment':
      return 'Consignment';
    case 'exchange':
      return 'Smart Kitab Exchange';
    default:
      return method;
  }
}

export function formatSubmissionStatus(status: string): string {
  switch (status) {
    case 'pending_review':
      return 'Pending Review';
    case 'offer_sent':
      return 'Valuation Offer Sent';
    case 'accepted':
      return 'Accepted by Seller';
    case 'acquired':
      return 'Acquired / Listed';
    case 'declined':
      return 'Declined';
    default:
      return status;
  }
}

export function formatFulfillmentStatus(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pending Confirmation';
    case 'confirmed':
      return 'Confirmed for COD';
    case 'shipped':
      return 'Out for Delivery';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function formatCodStatus(status: string): string {
  switch (status) {
    case 'unpaid':
      return 'Cash on Delivery';
    case 'collected_by_seller':
      return 'Collected (Open Fee)';
    case 'settled':
      return 'Settled';
    default:
      return status;
  }
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
