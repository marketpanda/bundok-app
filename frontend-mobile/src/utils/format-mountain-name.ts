export function formatMountainName(
    value: string | null | undefined
): string {
    if (!value) return "Unknown mountain"
    const trimmed = value.trim()

    // Preserve existing human-readable names
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed)) {
        return trimmed
    }

    const isMountain = trimmed.startsWith("mount-")

    const name = trimmed
        .replace(/^mount-/, "")
        .split("-")
        .map((word) =>
            word.charAt(0).toUpperCase() + word.slice(1)
        )
        .join(" ")

    return isMountain ? `Mt. ${name}` : name
}

export function formatDisplayMountainName(name: string):string {
    return name.replace(/^Mounta\s+/i, "mt. ")
}