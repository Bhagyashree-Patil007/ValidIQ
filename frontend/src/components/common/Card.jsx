export default function Card({ children, className = '', hover = false }) {
  return (
    <div
      className={`ui-card rounded-2xl ${
        hover
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
