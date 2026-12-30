import { useState } from 'react';
import { EyeIcon, EyeOffIcon } from './Icons';

function PasswordInput({ id, className = '', disabled = false, ...rest }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className={`form-input password-field__input ${className}`.trim()}
        disabled={disabled}
        {...rest}
      />
      <button
        type="button"
        className="password-field__toggle"
        onClick={() => setVisible((prev) => !prev)}
        disabled={disabled}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
      </button>
    </div>
  );
}

export default PasswordInput;
