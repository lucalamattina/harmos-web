// Served from public/ instead of bundled: pdf.js needs more memory to build than Heroku allows.
const PDFJS_FOLDER = `${process.env.PUBLIC_URL}/pdfjs-4.10.38`;

/** Opens a PDF. `close` frees the memory and the worker. */
export const openPdf = async (url) => {
    const { GlobalWorkerOptions, getDocument } = await import(/* webpackIgnore: true */ `${PDFJS_FOLDER}/pdf.min.mjs`);
    GlobalWorkerOptions.workerSrc = `${PDFJS_FOLDER}/pdf.worker.min.mjs`;
    const task = getDocument({ url, isEvalSupported: false });
    const loadPages = async () => {
        const document = await task.promise;
        return Promise.all(Array.from({ length: document.numPages }, (_, index) => document.getPage(index + 1)));
    };
    return { loadPages, close: () => task.destroy() };
};
