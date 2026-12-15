import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import ImageModal from './ImageModal';

test.each([
    ['open', true, 1],
    ['closed', false, 0],
])('%s: the keyboard reaches the viewer only while it is open', (_, show, calls) => {
    const onPrevious = jest.fn();
    const onNext = jest.fn();
    render(
        <ImageModal
            show={show} onHide={() => {}} image="https://img/a.png" imageIndex={0} totalImages={2}
            onPrevious={onPrevious} onNext={onNext}
        />
    );
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onPrevious).toHaveBeenCalledTimes(calls);
    expect(onNext).toHaveBeenCalledTimes(calls);
});
