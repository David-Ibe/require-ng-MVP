import Header from "@/components/layout/Header";
import HeroSection from "@/components/sections/HeroSection";
import ServicesSection from "@/components/sections/ServicesSection"; 
import Footer from "@/components/layout/Footer";
import { useScrollToTop } from "@/hooks";

const Index = () => {
  // Scroll to top when component mounts
  useScrollToTop();

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main>
        <HeroSection />
        <ServicesSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
