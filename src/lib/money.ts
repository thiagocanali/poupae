export const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)
export function cents(value: string) { const n = Number(value.trim().replace(/[.]/g, '').replace(',', '.')); if (!Number.isFinite(n) || n <= 0) throw new Error('Informe um valor maior que zero.'); return Math.round(n * 100) }
