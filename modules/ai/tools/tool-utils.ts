export function getRequiredStringArgument(
    args: Record<string, unknown>,
    name: string,
): string {
    const value = args[name];

    if (typeof value !== "string" || value.trim().length === 0) {
        throw new Error(`Tool argument "${name}" must be a non-empty string`);
    }

    return value;
}
