import Link from "next/link";
import { motion } from "framer-motion";
import { containerVariants, itemVariants } from "@/lib/animation-variants";

export default function Header() {
  return (
    <motion.header
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-4 sm:px-8">
      <motion.div variants={itemVariants}>
        <Link
          href="/"
          aria-label="CVSH MAG"
          className="font-mono text-sm font-medium uppercase tracking-[0.3em] text-white transition-opacity duration-300 hover:opacity-70">
          CVSH MAG
        </Link>
      </motion.div>
      <motion.div
        variants={itemVariants}
        className="hidden font-mono text-[10px] uppercase tracking-[0.3em] text-white/50 sm:block">
        A curated lens
      </motion.div>
    </motion.header>
  );
}
