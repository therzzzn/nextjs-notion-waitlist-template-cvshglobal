import { motion } from "framer-motion";
import TextBlur from "@/components/ui/text-blur";
import AnimatedShinyText from "@/components/ui/shimmer-text";
import { containerVariants, itemVariants } from "@/lib/animation-variants";

export default function CTA() {
  return (
    <motion.div
      className="flex w-full max-w-2xl flex-col gap-3"
      variants={containerVariants}
      initial="hidden"
      animate="visible">
      <motion.div variants={itemVariants} className="flex justify-center">
        <div className="flex w-fit items-center justify-center rounded-full border border-white/20 bg-white/5 text-center">
          <AnimatedShinyText className="px-4 py-1.5 font-mono text-xs uppercase tracking-[0.25em]">
            <span>Coming soon</span>
          </AnimatedShinyText>
        </div>
      </motion.div>

      <motion.img
        src="/cvsh-mag-mark.svg"
        alt="CVSH MAG"
        className="mx-auto mt-4 h-20 w-20 opacity-90"
        variants={itemVariants}
      />

      <motion.div variants={itemVariants}>
        <TextBlur
          className="text-center text-5xl font-bold uppercase tracking-tight text-white sm:text-7xl"
          text="CVSH MAG"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <p className="mx-auto max-w-xl text-center font-mono text-xs uppercase tracking-[0.2em] text-white/60 sm:text-sm">
          <span className="block">A curated lens of</span>
          <span className="block text-base sm:text-lg">
            Art, music, fashion, and culture.
          </span>
        </p>
      </motion.div>

      <motion.div variants={itemVariants}>
        <p className="mx-auto max-w-md text-center text-sm leading-relaxed text-white/50">
          The digital magazine is almost here. Join the list for first access
          and occasional dispatches.
        </p>
      </motion.div>
    </motion.div>
  );
}
