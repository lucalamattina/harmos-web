// Images and files can be objects or legacy URL strings.
const isUsable = (item, objectIsUsable) => {
    if (typeof item === 'string') return item.trim() !== '';
    if (typeof item === 'object' && item !== null) return Boolean(objectIsUsable(item));
    return false;
};

export const usableImages = (images) =>
    (Array.isArray(images) ? images : []).filter((image) => isUsable(image, ({ url }) => url));

export const usableFiles = (files) =>
    (Array.isArray(files) ? files : []).filter((file) => isUsable(file, ({ url, filename }) => url || filename));

export const imageUrl = (image) => (typeof image === 'string' ? image : image.url);

export const fileName = (file, index) =>
    (typeof file === 'object' ? file.filename : file.split('/').pop()) || `Archivo ${index + 1}`;

export const formatSpecialties = (specialties) => {
    if (!specialties || specialties.length === 0) return 'Todas las especialidades';
    return specialties.map((specialty) => (typeof specialty === 'object' ? specialty.name : specialty)).join(', ');
};

export const hideBrokenImage = (e) => {
    e.target.style.display = 'none';
};
