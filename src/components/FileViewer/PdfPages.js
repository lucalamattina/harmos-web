import React, { useEffect, useRef, useState } from 'react';
import { Loading, Message } from './ViewerStatus';
import { openPdf } from './openPdf';

// Phones have a low limit of canvas memory, so only the pages near the screen are drawn.
const DRAW_MARGIN = '100% 0px';
const MAX_PIXEL_RATIO = 3;

const useNearScreen = (ref) => {
    const [near, setNear] = useState(false);
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => setNear(entries[entries.length - 1].isIntersecting),
            { root: ref.current.closest('.file-viewer-body'), rootMargin: DRAW_MARGIN }
        );
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref]);
    return near;
};

const useWidth = (ref) => {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref]);
    return width;
};

const PdfPage = ({ page, width, label, onError }) => {
    const frame = useRef(null);
    const canvas = useRef(null);
    const near = useNearScreen(frame);
    const size = page.getViewport({ scale: 1 });
    const visible = near && width > 0;

    useEffect(() => {
        if (!visible) return undefined;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
        const viewport = page.getViewport({ scale: (width * pixelRatio) / page.getViewport({ scale: 1 }).width });
        const element = canvas.current;
        element.width = Math.floor(viewport.width);
        element.height = Math.floor(viewport.height);
        const drawing = page.render({ canvasContext: element.getContext('2d'), viewport });
        drawing.promise.catch((error) => {
            if (error?.name !== 'RenderingCancelledException') onError(error);
        });
        return () => {
            drawing.cancel();
            element.width = 0;
            element.height = 0;
        };
    }, [page, visible, width, onError]);

    return (
        <div ref={frame} className="file-viewer-pdf-page" style={{ aspectRatio: `${size.width} / ${size.height}` }}>
            {visible && <canvas key={width} ref={canvas} role="img" aria-label={label} />}
        </div>
    );
};

/** Every page of a PDF, one below the other, for browsers that cannot embed it. */
const PdfPages = ({ url }) => {
    const container = useRef(null);
    const width = useWidth(container);
    const [pages, setPages] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let active = true;
        let pdf = null;
        const load = async () => {
            try {
                pdf = await openPdf(url);
                if (!active) {
                    pdf.close();
                    return;
                }
                const loaded = await pdf.loadPages();
                if (active) setPages(loaded);
            } catch (loadError) {
                if (active) setError(loadError);
            }
        };
        load();
        return () => {
            active = false;
            pdf?.close();
        };
    }, [url]);

    useEffect(() => {
        if (error) console.error('Error al mostrar el PDF:', error);
    }, [error]);

    if (error) {
        return (
            <Message icon="bi-file-earmark-pdf" title="No se pudo mostrar el PDF">
                <p>Probá descargarlo para abrirlo en tu dispositivo.</p>
            </Message>
        );
    }
    return (
        <>
            {!pages && <Loading>Cargando documento...</Loading>}
            <div ref={container} className="file-viewer-pdf">
                {pages?.map((page, index) => (
                    <PdfPage
                        key={page.pageNumber}
                        page={page}
                        width={width}
                        label={`Página ${index + 1} de ${pages.length}`}
                        onError={setError}
                    />
                ))}
            </div>
        </>
    );
};

export default PdfPages;
