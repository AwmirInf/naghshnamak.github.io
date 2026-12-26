import Reveal from './Reveal.jsx';

export default function SectionTitle({ eyebrow, title, subtitle, align = 'center' }) {
  return (
    <Reveal className={`section-head section-head-${align}`}>
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      <h2 className="section-title">{title}</h2>
      {subtitle ? <p className="section-subtitle">{subtitle}</p> : null}
    </Reveal>
  );
}
