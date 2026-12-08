export const statuses = ['pending', 'resolved', 'ignored'] as const;
export type ReviewStatus = typeof statuses[number];
export const statusLabels = { pending: 'Pendiente', resolved: 'Resuelto', ignored: 'Ignorado' };

