import { APP_NAME } from '../constants';
import {
  CalendarIcon,
  ClockIcon,
  ImageIcon,
  LockIcon,
  ShieldIcon,
  SparklesIcon,
} from '../components/common';

const SHOWCASE_CONTENT = {
  user: {
    eyebrow: 'Event Discovery Portal',
    heading: 'Discover moments worth attending.',
    description:
      'Sign in to browse curated events, explore multi-photo galleries, and catch every published update in one clean space.',
    features: [
      {
        icon: SparklesIcon,
        title: 'Curated Categories',
        text: 'Filter effortlessly across conferences, workshops, concerts, festivals, and more.',
      },
      {
        icon: ImageIcon,
        title: 'Rich Photo Galleries',
        text: 'Swipe through high-resolution event highlights in a distraction-free viewer.',
      },
      {
        icon: ClockIcon,
        title: 'Scheduled Releases',
        text: 'Fresh events appear automatically the moment they go live.',
      },
    ],
    footerTags: ['6 Categories', 'HD Galleries', 'Live Updates'],
  },
  admin: {
    eyebrow: 'Administrator Console',
    heading: 'Total control over every event.',
    description:
      'Manage listings, organize multi-photo uploads, and schedule publish dates from a streamlined admin workspace.',
    features: [
      {
        icon: CalendarIcon,
        title: 'Event Scheduling',
        text: 'Publish now or schedule upcoming releases with future date & time controls.',
      },
      {
        icon: ImageIcon,
        title: 'Multi-Photo Uploads',
        text: 'Upload up to 10 photos per event with instant previews and easy editing.',
      },
      {
        icon: LockIcon,
        title: 'Role-Protected Access',
        text: 'Dedicated administrator authentication keeps management tools secure.',
      },
    ],
    footerTags: ['JWT Protected', 'Full CRUD', 'Media Manager'],
  },
};

function AuthLayout({ variant = 'user', headerAction, children }) {
  const isAdmin = variant === 'admin';
  const content = isAdmin ? SHOWCASE_CONTENT.admin : SHOWCASE_CONTENT.user;

  return (
    <div className={`auth-split ${isAdmin ? 'auth-split--admin' : ''}`}>
      <aside className="auth-showcase" aria-hidden="true">
        <div className="auth-showcase__glow auth-showcase__glow--one" />
        <div className="auth-showcase__glow auth-showcase__glow--two" />
        <div className="auth-showcase__grid" />

        <div className="auth-showcase__inner">
          <div className="auth-brand">
            <span className="auth-brand__mark">
              {isAdmin ? <ShieldIcon size={17} /> : <CalendarIcon size={17} />}
            </span>
            <span className="auth-brand__text">{APP_NAME}</span>
          </div>

          <div className="auth-showcase__hero">
            <span className="auth-showcase__eyebrow">{content.eyebrow}</span>
            <h2 className="auth-showcase__title">{content.heading}</h2>
            <p className="auth-showcase__desc">{content.description}</p>

            <div className="auth-features">
              {content.features.map(({ icon: Icon, title, text }) => (
                <div className="auth-feature" key={title}>
                  <span className="auth-feature__icon">
                    <Icon size={17} />
                  </span>
                  <div>
                    <div className="auth-feature__title">{title}</div>
                    <div className="auth-feature__text">{text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="auth-showcase__footer">
            {content.footerTags.map((tag) => (
              <span className="auth-meta-pill" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <div className="auth-panel">
        <header className="auth-panel__topbar">
          <div className="auth-panel__mobile-brand">
            <span className="brand-mark">
              {isAdmin ? <ShieldIcon size={15} /> : <CalendarIcon size={15} />}
            </span>
            <span>{APP_NAME}</span>
          </div>
          <div className="auth-panel__action">{headerAction}</div>
        </header>

        <main className="auth-panel__body">{children}</main>

        <footer className="auth-panel__footer">
          <span>{APP_NAME}</span>
        </footer>
      </div>
    </div>
  );
}

export default AuthLayout;
