// Calcula qué botones mostrar en el paginado. Las páginas van en base 0.
// Siempre muestra la primera, la última y las vecinas de la actual;
// los saltos se marcan con 'gap'. Ejemplo: pageItems(5, 12) → [0, 'gap', 4, 5, 6, 'gap', 11]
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
            if (gap === 2) items.push(p - 1); // un solo número salteado: se muestra en vez de "…"
            else if (gap > 2) items.push('gap');
        }
        items.push(p);
    });
    return items;
};
