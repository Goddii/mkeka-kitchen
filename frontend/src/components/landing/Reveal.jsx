import { motion } from "framer-motion";

const EASE = [0.43, 0.13, 0.23, 0.96];

/** Fade-and-rise once when scrolled into view. */
export default function Reveal({ children, delay = 0, className = "", as = "div" }) {
  const Tag = motion[as];
  return (
    <Tag
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: EASE, delay }}
      className={className}
    >
      {children}
    </Tag>
  );
}
