import React from 'react';
import FileViewer from '../FileViewer/FileViewer';
import ImageModal from './ImageModal';

const AnnouncementViewers = ({ files }) => (
    <>
        <ImageModal {...files.imageModalProps} />
        <FileViewer {...files.fileViewerProps} />
    </>
);

export default AnnouncementViewers;
