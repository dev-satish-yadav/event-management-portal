import { APP_NAME } from '../../constants';
import { CalendarIcon } from './Icons';

function Header({ action, className = '' }) {
  return (
    <header className={`site-header ${className}`.trim()}>
      <div className="container site-header__inner">
        <div className="site-header__brand">
          <span className="brand-mark">
            <CalendarIcon size={16} />
          </span>
          <span>{APP_NAME}</span>
        </div>
        {action ? <div className="site-header__actions">{action}</div> : null}
      </div>
    </header>
  );
}

export default Header;
