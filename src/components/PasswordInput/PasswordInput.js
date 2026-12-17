import React, { useState } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

/** Password field with an eye button. `toggleName` is what the button says it shows or hides. */
const PasswordInput = ({ toggleName = 'contraseña', ...control }) => {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? FaEyeSlash : FaEye;
    return (
        <InputGroup>
            <Form.Control {...control} type={visible ? 'text' : 'password'} spellCheck={false} />
            <Button
                variant="outline-secondary"
                onClick={() => setVisible(!visible)}
                aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${toggleName}`}
                style={{ minWidth: 44, minHeight: 44 }}
            >
                <Icon aria-hidden="true" />
            </Button>
        </InputGroup>
    );
};

export default PasswordInput;
