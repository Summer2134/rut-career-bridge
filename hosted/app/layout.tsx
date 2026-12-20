export const metadata = {
  title: "Кадровый мост — РУТ МИИТ",
  description: "Работа, практика и стажировки для студентов РУТ МИИТ",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
