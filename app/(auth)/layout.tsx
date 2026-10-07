export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      {children}
    </div>
  );
}