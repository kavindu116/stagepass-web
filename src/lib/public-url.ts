/**
 * URLs the BROWSER opens directly (img src, download links). They go through our /bff proxy, so the
 * HttpOnly session cookie is sent and only the ticket's owner gets the QR / PDF.
 */
const PUBLIC_API = "/bff";

/** PNG of the ticket's signed QR code */
export const ticketQrUrl = (code: string) => `${PUBLIC_API}/api/tickets/${encodeURIComponent(code)}/qr.png`;

/** All tickets of an order as one PDF (sent as a download) */
export const ticketsPdfUrl = (orderRef: string) => `${PUBLIC_API}/api/orders/${encodeURIComponent(orderRef)}/tickets.pdf`;
