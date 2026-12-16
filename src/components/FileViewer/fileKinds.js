const KINDS = {
    pdf: ['pdf'],
    office: ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'],
    image: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'],
    text: ['txt', 'md'],
};

const TOUCH_QUERY = '(hover: none) and (pointer: coarse)';

export const fileKind = (filename = '') => {
    const extension = filename.split('.').pop().toLowerCase();
    return Object.keys(KINDS).find((kind) => KINDS[kind].includes(extension)) || 'unsupported';
};

// Phones and tablets show only the first page of an embedded PDF, or nothing at all.
export const canEmbedPdf = () =>
    navigator.pdfViewerEnabled !== false && !window.matchMedia?.(TOUCH_QUERY)?.matches;

// Text files saved by older Windows programs are not UTF-8.
export const decodeText = (buffer) => {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch {
        return new TextDecoder('windows-1252').decode(buffer);
    }
};
