import AnchorSmoothScroll from '@/components/common/anchor-smooth-scroll';
import Footer from '@/components/Header/Footer';
import Header from '@/components/Header/Header';
import { getFooterColumns } from '@/lib/footer-columns';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // Fetched here rather than inside Footer: an async component cannot be used as JSX under
  // React 18's types, and this layout is already a server component.
  const footerColumns = await getFooterColumns();

  return (
    <>
      <AnchorSmoothScroll />
      <Header />
      {children}
      <Footer columns={footerColumns} />
    </>
  );
}
