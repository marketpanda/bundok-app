export function formatClimbDate(
    value: string | null | undefined
): string {
    if (!value) return "Not specified"

    // Handle date-only values without timezone shifts
    const datePart = value.slice(0, 10)

    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart)

    if (!match) return value
    const [, year, month, day] = match

    const date = new Date(
        Date.UTC(Number(year), Number(month) - 1, Number(day))
    )

    if (Number.isNaN(date.getTime())) return value

    return new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC"
    }).format(date)
}