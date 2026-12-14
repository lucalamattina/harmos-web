// Which buttons the pagination shows. Pages are 0-based.
// Always shows the first, the last and the neighbors of the current page;
// skipped ranges are marked with 'gap'. Example: pageItems(5, 12) → [0, 'gap', 4, 5, 6, 'gap', 11]
export const pageItems = (page, totalPages, siblings = 1) => {
    if (totalPages <= 0) return [];
    const pages = new Set([0, totalPages - 1]);
    for (let p = page - siblings; p <= page + siblings; p++) {
        if (p >= 0 && p < totalPages) pages.add(p);
    }
    const sorted = [...pages].sort((a, b) => a - b);
    const items = [];
    sorted.forEach((p, i) => {
        if (i > 0) {
            const gap = p - sorted[i - 1];
            if (gap === 2) items.push(p - 1); // a single skipped number is shown instead of "…"
            else if (gap > 2) items.push('gap');
        }
        items.push(p);
    });
    return items;
};
