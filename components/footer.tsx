import { motion } from "framer-motion";
import { containerVariants, itemVariants } from "@/lib/animation-variants";

export default function Footer() {
  return (
    <motion.footer
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="mt-auto flex w-full flex-col items-center justify-between gap-2 border-t border-white/20 bg-black px-5 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50 sm:flex-row sm:px-8">
      <motion.div variants={itemVariants}>© 2026 CVSH MAG</motion.div>
      <motion.div variants={itemVariants}>
        ©{" "}
        <a
          href="https://www.cvshglobal.com"
          target="_blank"
          rel="noopener noreferrer"
          className="transition-opacity duration-200 hover:opacity-80">
          CVSH GLOBAL
        </a>
      </motion.div>
    </motion.footer>
  );
}
