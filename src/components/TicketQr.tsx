import { ticketQrUrl } from "@/lib/public-url";

/** The real, signed ticket QR — rendered by the backend so it matches the email and the PDF exactly. */
export function TicketQr({ code, seat, used }: { code: string; seat: string; used?: boolean }) {
  return (
    <div className="relative h-[132px] w-[132px] shrink-0 rounded-xl bg-white p-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- dynamic PNG from the API, no optimisation needed */}
      <img
        src={ticketQrUrl(code)}
        alt={`QR code for seat ${seat}`}
        width={116}
        height={116}
        className={`h-full w-full [image-rendering:pixelated] ${used ? "opacity-25" : ""}`}
      />
      {used && (
        <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold text-red-600">USED</span>
      )}
    </div>
  );
}
