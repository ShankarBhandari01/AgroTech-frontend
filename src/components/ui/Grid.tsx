export function Grid({ children, cols = "grid-cols-1 lg:grid-cols-3" }: any) {
  return (
    <div className={`grid gap-4 ${cols}`}>
      {children}
    </div>
  );
}