export function money(value: number | null | undefined) {
  if (value === null || value === undefined) return 'Без цены';
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0
  }).format(value);
}

export function sum(items: { total_price: number | null; price: number | null; quantity: number | null }[]) {
  return items.reduce((acc, item) => {
    if (item.total_price !== null) return acc + item.total_price;
    if (item.price !== null && item.quantity !== null) return acc + item.price * item.quantity;
    if (item.price !== null) return acc + item.price;
    return acc;
  }, 0);
}
