import ContactSection from "./ContactSection";
import FaqSection from "./FaqSection";
import GallerySection from "./GallerySection";
import HowItWorks from "./HowItWorks";
import PackagesSection from "./PackagesSection";
import ServicesSection from "./ServicesSection";
import SiteFooter from "./SiteFooter";
import TestimonialsSection from "./TestimonialsSection";
import TrustBar from "./TrustBar";

/** Everything below the hero stage. Solid background so the kitchen photo stays in the hero. */
export default function LandingSections() {
  return (
    <div className="relative z-10 bg-ivory">
      <TrustBar />
      <ServicesSection />
      <HowItWorks />
      <PackagesSection />
      <GallerySection />
      <TestimonialsSection />
      <FaqSection />
      <ContactSection />
      <SiteFooter />
    </div>
  );
}
