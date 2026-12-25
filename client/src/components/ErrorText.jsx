/** An error message that screen readers announce. Shows nothing when there is no message. */
export function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p className="error" role="alert">
      {children}
    </p>
  );
}
