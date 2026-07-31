export function formatCregoId(value?: string | null) {
    return String(value || '').replace(/^((?:CRG|IRG|[CI][A-Z]{2}))-/i, '$1').toUpperCase();
}
